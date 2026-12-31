import { schnorr } from "@noble/curves/secp256k1";
import { blake2b } from "@noble/hashes/blake2b";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils";
import { bech32 } from "@scure/base";

export const NETWORK = "kaspatest";
export const NETWORK_LABEL = "Kaspa Testnet 10";
export const SCOPE = "chess.play";
export const CHALLENGE_TTL_MS = 90 * 1000;
export const SESSION_TTL_MS = 10 * 60 * 1000;
export const SIGNING_KEY = "PersonalMessageSigningHash";

const HEX32 = /^[0-9a-f]{64}$/i;
const HEX64 = /^[0-9a-f]{128}$/i;

export const randomHex = (bytes) => bytesToHex(crypto.getRandomValues(new Uint8Array(bytes)));

/**
 * Kaspa version-0 (Schnorr P2PK) address: CashAddr encoding of [0x00, ...32-byte x-only key].
 * Testnet-10 prefix is `kaspatest`, rendered as `kaspatest:<data>`.
 */
export function deriveAddress(publicKeyHex) {
  if (!HEX32.test(publicKeyHex)) throw new Error("Public key must be 32 bytes of hex.");
  const payload = new Uint8Array(33);
  payload[0] = 0;
  payload.set(hexToBytes(publicKeyHex), 1);
  // Kaspa uses 5-bit words and the 40-bit CashAddr checksum (rusty-kaspa crypto/addresses).
  const words = bech32.toWords(payload);
  const generators = [0x98f2bc8e61n,0x79b76d99e2n,0xf33e5fb3c4n,0xae2eabe2a8n,0x1e4f43e470n];
  let c = 1n;
  for (const word of [...Array.from(NETWORK, ch => ch.charCodeAt(0) & 31), 0, ...words, ...Array(8).fill(0)]) {
    const top = Number(c >> 35n);
    c = ((c & 0x07ffffffffn) << 5n) ^ BigInt(word);
    for (let i=0; i<5; i++) if (top & (1 << i)) c ^= generators[i];
  }
  c ^= 1n;
  for (let i=7; i>=0; i--) words.push(Number((c >> BigInt(i*5)) & 31n));
  return NETWORK + ":" + words.map(x => "qpzry9x8gf2tvdw0s3jn54khce6mua7l"[x]).join("");
}

export function messageDigest(message) {
  return blake2b(utf8ToBytes(message), { dkLen: 32, key: utf8ToBytes(SIGNING_KEY) });
}

export function verifySignature({ message, signature, publicKey }) {
  if (!HEX64.test(String(signature ?? ""))) return false;
  if (!HEX32.test(String(publicKey ?? ""))) return false;
  try {
    return schnorr.verify(hexToBytes(signature), messageDigest(message), hexToBytes(publicKey));
  } catch {
    return false;
  }
}

export function signMessage(message, privateKeyHex) {
  return bytesToHex(schnorr.sign(messageDigest(message), hexToBytes(privateKeyHex)));
}

export function newKeypair() {
  const privateKey = schnorr.utils.randomPrivateKey();
  const publicKey = bytesToHex(schnorr.getPublicKey(privateKey));
  return {
    privateKey: bytesToHex(privateKey),
    publicKey,
    address: deriveAddress(publicKey),
  };
}

export const hashToken = (token) => bytesToHex(sha256(utf8ToBytes(token)));

export function buildChallengeMessage({
  origin,
  address,
  publicKey,
  scope,
  expiresAt,
  nonce,
  challengeId,
}) {
  return [
    "Veyra sign-in",
    `Origin: ${origin}`,
    `Network: ${NETWORK_LABEL} (${NETWORK})`,
    `Address: ${address}`,
    `Public key: ${publicKey}`,
    `Scope: ${scope}`,
    `Expires: ${expiresAt}`,
    `Nonce: ${nonce}`,
    `Challenge: ${challengeId}`,
  ].join("\n");
}

/** Resolve a raw session token to its record, enforcing revocation and expiry. */
export async function resolveSession(client, token) {
  if (!token || typeof token !== "string") return { ok: false, error: "No session token." };
  const db = client.asServiceRole;
  const found = await db.entities.VeyraSession.filter({ token_hash: hashToken(token) });
  const session = Array.isArray(found) ? found[0] : found?.items?.[0];
  if (!session) return { ok: false, error: "That session does not exist." };
  if (session.scope !== SCOPE) return {ok:false,error:"Invalid session scope."};
  if (session.revoked_at) return { ok: false, error: "This session was revoked.", session };
  if (new Date(session.expires_at).getTime() <= Date.now())
    return { ok: false, error: "This session expired.", session };
  await db.entities.VeyraSession.update(session.id, { last_seen_at: new Date().toISOString() });
  return { ok: true, session, db };
}

/** A stored challenge is only usable inside its window and only once. */
export function challengeState(challenge, now = Date.now()) {
  if (challenge.consumed_at) return "consumed";
  if (new Date(challenge.expires_at).getTime() <= now) return "expired";
  return "open";
}