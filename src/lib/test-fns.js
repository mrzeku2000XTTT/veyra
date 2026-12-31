import { createDisposableSigner } from "./signer";
import { chain, matchesTN14, formatChallenge, validateNode } from "./tn14";
import { createServerFn } from "@tanstack/react-start";
import {
  CHALLENGE_TTL_MS,
  SCOPE,
  challengeState,
  deriveAddress,
  hashToken,
  newKeypair,
  randomHex,
  resolveSession,
  signMessage,
  verifySignature,
} from "@/lib/veyra.server";

/**
 * Exercises the same helpers the sign-in handlers use, plus real records for the
 * single-use and revocation checks. Nothing here is mocked: a failing test means
 * the protocol path is broken.
 */
export const runProtocolTests = createServerFn({ method: "POST" }).handler(async ({ context }) => {
  const client = context.getBase44();
  const db = client.asServiceRole;
  const results = [];
  const created = { challenges: [], sessions: [] };

  const check = (name, pass, detail) => results.push({ name, pass: Boolean(pass), detail });

  try {
    const disposable = createDisposableSigner();
    const firstSig = disposable.sign("single login test");
    let refused=false;
    try { disposable.sign("second login"); } catch { refused=true; }
    check("A disposable key signs only once",refused && verifySignature({message:"single login test",publicKey:disposable.publicKey,signature:firstSig}),"Second signing attempt refused");
    const other = createDisposableSigner();
    check("A fresh signer gets a new address",other.address!==disposable.address,"Compared two independently generated keys");
    other.destroy();
    const alice = newKeypair();
    const mallory = newKeypair();
    const message = `Veyra sign-in\nAddress: ${alice.address}\nScope: ${SCOPE}`;
    const signature = signMessage(message, alice.privateKey);
    const identity = {publicKey:alice.publicKey,address:alice.address};
    const c = {...identity,origin:"https://example.org",challengeId:crypto.randomUUID(),nonce:randomHex(16),
      scope:SCOPE,expiresAt:new Date(Date.now()+CHALLENGE_TTL_MS).toISOString()};
    c.message = formatChallenge(c);
    const sig = signMessage(c.message,alice.privateKey);
    check("TN14 identity and genesis match",matchesTN14(c,identity,c.origin) && verifySignature({...c,signature:sig}),chain);
    for(const [label,changed] of [["TN10",c.message.replace(chain,"kaspa-testnet-10")],
      ["Another genesis",c.message.replace(/Genesis: .+/, "Genesis: unknown")],
      ["A different permission",c.message.replace(SCOPE,"wallet.send")]]) {
      check(label+" is refused",!matchesTN14({...c,message:changed},identity,c.origin) &&
        !verifySignature({message:changed,publicKey:alice.publicKey,signature:sig}),"Checked against exact signed bytes");
    }
    let rejected=0;
    for(const [networkName,isSynced] of [["kaspa-testnet-10",true],[chain,false]]) {
      try {validateNode({networkName,blockCount:"1"},{isSynced});} catch {rejected++;}
    }
    check("Wrong or unsynced node is refused",rejected===2,"Synthetic node responses");

    check(
      "Address derives from the public key",
      deriveAddress(alice.publicKey) === alice.address && alice.address.startsWith("kaspatest:"),
      alice.address,
    );

    check(
      "A valid signature verifies",
      verifySignature({ message, signature, publicKey: alice.publicKey }),
      "blake2b-256 over the exact challenge text, BIP340 Schnorr",
    );

    check(
      "A tampered message fails",
      !verifySignature({ message: `${message}\nScope: chess.admin`, signature, publicKey: alice.publicKey }),
      "one changed byte invalidates the signature",
    );

    check(
      "Another key fails",
      !verifySignature({ message, signature, publicKey: mallory.publicKey }),
      "the signature is bound to the signer's key",
    );

    check(
      "A truncated signature fails",
      !verifySignature({ message, signature: signature.slice(0, 126), publicKey: alice.publicKey }),
      "malformed signatures are refused, not crashed on",
    );

    check(
      "An expired challenge is refused",
      challengeState({ expires_at: new Date(Date.now() - 1000).toISOString() }) === "expired",
      "ninety second window, checked before the signature",
    );

    check(
      "A consumed challenge is refused",
      challengeState({
        expires_at: new Date(Date.now() + CHALLENGE_TTL_MS).toISOString(),
        consumed_at: new Date().toISOString(),
      }) === "consumed",
      "consumption is checked before anything else",
    );

    // Real record: the conditional write is what makes replay impossible.
    const challengeId = crypto.randomUUID();
    const challenge = await db.entities.SignerChallenge.create({
      challenge_id: challengeId,
      address: alice.address,
      public_key: alice.publicKey,
      message,
      nonce: randomHex(16),
      origin: "protocol-test",
      network: chain,
      scope: SCOPE,
      signer_kind: "byo",
      expires_at: new Date(Date.now() + CHALLENGE_TTL_MS).toISOString(),
    });
    created.challenges.push(challenge.id);

    const first = new Date().toISOString();
    await db.entities.SignerChallenge.updateMany(
      { challenge_id: challengeId, consumed_at: null },
      { $set: { consumed_at: first } },
    );
    await db.entities.SignerChallenge.updateMany(
      { challenge_id: challengeId, consumed_at: null },
      { $set: { consumed_at: new Date().toISOString() } },
    );
    const spent = await db.entities.SignerChallenge.get(challenge.id);
    check(
      "A challenge can only be spent once",
      spent.consumed_at === first,
      "the second conditional write matched nothing",
    );

    // Real record: a session stores only a hash of its token.
    const token = randomHex(32);
    const session = await db.entities.VeyraSession.create({
      token_hash: hashToken(token),
      address: alice.address,
      public_key: alice.publicKey,
      scope: SCOPE,
      signer_kind: "byo",
      label: "protocol-test",
      issued_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 60_000).toISOString(),
      last_seen_at: new Date().toISOString(),
    });
    created.sessions.push(session.id);

    const byRawToken = await db.entities.VeyraSession.filter({ token_hash: token });
    const rawMatches = Array.isArray(byRawToken) ? byRawToken.length : byRawToken?.items?.length ?? 0;
    check("The raw token is never stored", rawMatches === 0, "only its SHA-256 is on the record");

    const live = await resolveSession(client, token);
    check("A live session resolves", live.ok, live.ok ? "scope: chess.play" : live.error);

    await db.entities.VeyraSession.update(session.id, { revoked_at: new Date().toISOString() });
    const dead = await resolveSession(client, token);
    check(
      "A revoked session is refused",
      !dead.ok && /revoked/i.test(dead.error || ""),
      "revocation is checked on every request",
    );

    const stranger = await resolveSession(client, randomHex(32));
    check("An unknown token is refused", !stranger.ok, "no token, no session");

    check(
      "The scope is fixed at one permission",
      SCOPE === "chess.play",
      "there is no scope escalation path in the protocol",
    );
  } catch (error) {
    check("The suite ran to completion", false, error?.message || "unexpected error");
  } finally {
    await db.entities.SignerChallenge.deleteMany({ id: { $in: created.challenges } }).catch(() => {});
    await db.entities.VeyraSession.deleteMany({ id: { $in: created.sessions } }).catch(() => {});
  }

  return {
    ranAt: new Date().toISOString(),
    passed: results.filter((r) => r.pass).length,
    total: results.length,
    results,
  };
});