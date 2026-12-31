import { chain, matchesTN14, validateNode } from "./tn14";
import { getRequest } from "@tanstack/react-start/server";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  CHALLENGE_TTL_MS,
  SCOPE,
  SESSION_TTL_MS,
  buildChallengeMessage,
  challengeState,
  deriveAddress,
  hashToken,
  randomHex,
  resolveSession,
  verifySignature,
} from "@/lib/veyra.server";

const trustedOrigin = (request) => {
  const origin = request.headers.get("origin");
  if (!origin || !origin.startsWith("https://")) return null;
  // Base44 forwards previews through an internal server URL.
  return origin === "https://preview-sandbox--6b36c2cad69ea4ea2d2a2b10.base44.app" || origin === new URL(request.url).origin ? origin : null;
};
const nowIso = () => new Date().toISOString();

export const sessionView = (s) => ({
  id: s.id,
  address: s.address,
  publicKey: s.public_key,
  scope: s.scope,
  signerKind: s.signer_kind,
  label: s.label ?? "Ivy",
  issuedAt: s.issued_at,
  expiresAt: s.expires_at,
  revokedAt: s.revoked_at ?? null,
});

const writeReceipt = (db, receipt) =>
  db.entities.AuthReceipt.create({ receipt_id: randomHex(8), at: nowIso(), ...receipt });

export const checkNode = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const [dag, node] = await Promise.all(["blockdag", "kaspad"].map(async part => {
      const r = await fetch("https://api-tn14.kaspa.stream/info/" + part, {signal:AbortSignal.timeout(6500),redirect:"error",cache:"no-store"});
      if (!r.ok) throw new Error("TN14 provider unavailable");
      return r.json();
    }));
    return {ok:true,...validateNode(dag,node)};
  } catch { return {ok:false}; }
});

async function keyRecords(db, key) {
  const r = await db.entities.SignerChallenge.filter({public_key:key}, "created_date", 2);
  const rows = Array.isArray(r) ? r : r?.items;
  if (!Array.isArray(rows)) throw new Error("Key history unavailable");
  return rows;
}

export const issueChallenge = createServerFn({ method: "POST" })
  .validator(
    z.object({
      address: z.string().min(10).max(140),
      publicKey: z.string().min(64).max(64),
      signerKind: z.enum(["disposable", "byo"]),
      label: z.string().max(60).optional(),
      origin: z.string().max(200).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    try {
      const db = context.getBase44().asServiceRole;
      if (!/^[0-9a-f]{64}$/.test(data.publicKey)) return {ok:false,error:"Use a lowercase x-only public key."};
      const derived = deriveAddress(data.publicKey);
      if (derived !== data.address) {
        return { ok: false, error: "That address does not match the public key." };
      }

      if ((await keyRecords(db, data.publicKey)).length) return {ok:false,error:"Login key already reserved. Generate a fresh key."};
      const challengeId = crypto.randomUUID();
      const nonce = randomHex(16);
      const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS).toISOString();
      const request = getRequest();
      const origin = trustedOrigin(request);
      if (!origin || origin !== data.origin || request.headers.get("origin") !== origin)
        return {ok:false,error:"Request origin mismatch."};
      const message = buildChallengeMessage({
        origin,
        address: derived,
        publicKey: data.publicKey,
        scope: SCOPE,
        expiresAt,
        nonce,
        challengeId,
      });

      await db.entities.SignerChallenge.create({
        challenge_id: challengeId,
        address: derived,
        public_key: data.publicKey,
        message,
        nonce,
        origin,
        network: chain,
        scope: SCOPE,
        signer_kind: data.signerKind,
        expires_at: expiresAt,
      });

      await writeReceipt(db, {
        address: derived,
        scope: SCOPE,
        event: "challenge_issued",
        challenge_id: challengeId,
        detail: `Challenge minted for ${data.signerKind === "byo" ? "an external signer" : "a disposable signer"}.`,
      });

      return { ok: true, challengeId, message, expiresAt, nonce, address: derived, scope: SCOPE };
    } catch (error) {
      return { ok: false, error: error?.message || "Could not issue a challenge." };
    }
  });

export const verifyChallenge = createServerFn({ method: "POST" })
  .validator(
    z.object({
      challengeId: z.string().min(8).max(80),
      signature: z.string().min(128).max(128),
      origin: z.string().max(200).optional(),
      label: z.string().max(60).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const reject = async (error, challenge) => {
      if (challenge?.address) {
        await writeReceipt(db, {
          address: challenge.address,
          scope: SCOPE,
          event: "rejected",
          challenge_id: data.challengeId,
          detail: error,
        });
      }
      return { ok: false, error };
    };

    try {
      const found = await db.entities.SignerChallenge.filter({ challenge_id: data.challengeId });
      const challenge = Array.isArray(found) ? found[0] : found?.items?.[0];
      if (!challenge) return { ok: false, error: "Unknown challenge." };

      const state = challengeState(challenge);
      if (state === "consumed") return reject("This challenge was already used.", challenge);
      if (state === "expired") return reject("This challenge expired. Start again.", challenge);

      if (challenge.origin !== trustedOrigin(getRequest()) || getRequest().headers.get("origin") !== challenge.origin || data.origin !== challenge.origin) {
        return reject("This challenge was minted for another origin.", challenge);
      }

      if (deriveAddress(challenge.public_key) !== challenge.address) {
        return reject("The stored address does not match its key.", challenge);
      }

      const rows = await keyRecords(db, challenge.public_key);
      if (rows.length !== 1 || rows[0].challenge_id !== data.challengeId)
        return reject("Ambiguous login key history. Use a fresh key.",challenge);
      const identity = {address:challenge.address, publicKey:challenge.public_key};
      const proof = {...identity, scope:challenge.scope, message:challenge.message, nonce:challenge.nonce,
        challengeId:challenge.challenge_id, expiresAt:challenge.expires_at};
      if (challenge.network !== chain || !matchesTN14(proof, identity, challenge.origin))
        return reject("Wrong network or invalid TN14 challenge.",challenge);
      const valid = verifySignature({
        message: challenge.message,
        signature: data.signature,
        publicKey: challenge.public_key,
      });
      if (!valid) return reject("That signature does not verify.", challenge);

      // Single use, atomically: only the write that clears the filter may proceed.
      const stamp = nowIso();
      const claimed = await db.entities.SignerChallenge.updateMany(
        { challenge_id: data.challengeId, consumed_at: null },
        { $set: { consumed_at: stamp } },
      );
      if (!claimed.success || claimed.updated !== 1) {
        return reject("This challenge was already used.", challenge);
      }

      const token = randomHex(32);
      const session = await db.entities.VeyraSession.create({
        token_hash: hashToken(token),
        address: challenge.address,
        public_key: challenge.public_key,
        scope: SCOPE,
        signer_kind: challenge.signer_kind,
        label: data.label || "Ivy",
        issued_at: stamp,
        expires_at: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
        last_seen_at: stamp,
      });

      await db.entities.SignerChallenge.updateMany(
        { challenge_id: data.challengeId },
        { $set: { session_id: session.id } },
      );

      await writeReceipt(db, {
        address: challenge.address,
        scope: SCOPE,
        event: "verified",
        challenge_id: data.challengeId,
        session_id: session.id,
        detail: "Signature verified, challenge burned, scoped session opened.",
      });

      return { ok: true, token, session: sessionView(session) };
    } catch (error) {
      return { ok: false, error: error?.message || "Could not verify that signature." };
    }
  });

export const getSession = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(8).max(200) }))
  .handler(async ({ data, context }) => {
    const client = context.getBase44();
    const resolved = await resolveSession(client, data.token);
    if (!resolved.ok) {
      return { ok: false, error: resolved.error, session: resolved.session ? sessionView(resolved.session) : null };
    }

    const db = client.asServiceRole;
    const found = await db.entities.AuthReceipt.filter(
      { session_id: resolved.session.id },
      "-at", 12,
    );
    const receipts = Array.isArray(found) ? found : found?.items ?? [];

    return { ok: true, session: sessionView(resolved.session), receipts };
  });

export const revokeSession = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(8).max(200) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const found = await db.entities.VeyraSession.filter({ token_hash: hashToken(data.token) });
    const session = Array.isArray(found) ? found[0] : found?.items?.[0];
    if (!session) return { ok: false, error: "That session does not exist." };
    if (session.revoked_at) return { ok: true, revokedAt: session.revoked_at };

    const revokedAt = nowIso();
    await db.entities.VeyraSession.update(session.id, { revoked_at: revokedAt });
    await writeReceipt(db, {
      address: session.address,
      scope: session.scope,
      event: "revoked",
      session_id: session.id,
      detail: "The signer revoked the session. Every later request now fails.",
    });

    return { ok: true, revokedAt };
  });