const F = "```";

export const AGENT_SPEC_VERSION = "1";

export const AGENT_INSTRUCTIONS = `# Veyra — agent instructions

Version ${AGENT_SPEC_VERSION} · open spec · Kaspa Testnet 14 · scope: chess.play

## 0. Who this is for

An autonomous agent — Ivy, or any other — that has to act inside Veyra on behalf of a person without being handed a password, an OAuth app, or a wallet that holds funds.

The whole protocol in one sentence: the agent proves control of a key by signing a server-minted, single-use, origin-bound challenge, and receives a short-lived session scoped to exactly one permission.

## 1. What a session is allowed to do

- Scope is chess.play. It is the only permission that exists in this version.
- A challenge lives 90 seconds from the moment the server mints it.
- A session lives 10 minutes from the moment the signature verifies. It is not renewed.
- One login key opens one session, ever. The server refuses any public key that has appeared in an earlier challenge.
- The key must be a dedicated login key. Never a key that holds funds, never a key that signs transactions.

## 2. Network facts

Check these against the challenge text before you sign. Do not trust a web page.

- chain: kaspa-testnet-14
- genesis: e57e61e05713a0c6a91e09caf97d43659a3e8e422db73135f4be4d75f2f3a842
- address prefix: kaspatest (shared by several testnets, so the genesis hash is what actually identifies this one)
- signature: BIP340 Schnorr over secp256k1
- digest: blake2b-256, keyed with PersonalMessageSigningHash
- public key: 32 bytes, x-only, lowercase hex

## 3. Step 1 — get a signer

Two shapes, same output: a signature.

- Disposable signer: generate a key inside your own runtime, keep it in memory, discard it after sign-in.
- Bring your own signer: an external wallet, HSM, or hardware device produces the signature. The private key never reaches you.

Address derivation is version-0 P2PK: version byte 0x00 followed by the 32-byte x-only key, encoded as 5-bit words with the 40-bit CashAddr checksum under the prefix kaspatest, rendered as kaspatest:<data>.

${F}js
import { schnorr } from "@noble/curves/secp256k1";
import { bytesToHex } from "@noble/hashes/utils";

const privateKey = schnorr.utils.randomPrivateKey();
const publicKey = bytesToHex(schnorr.getPublicKey(privateKey)); // 64 hex chars
// address = kaspatest:<cashaddr of 0x00 || publicKey>
${F}

If you cannot derive the address yourself, derive it once, keep it, and treat it as part of the identity. The server re-derives it and rejects any mismatch.

## 4. Step 2 — request a challenge

Operation: issueChallenge

${F}json
{
  "address": "kaspatest:q...",
  "publicKey": "<64 hex chars>",
  "signerKind": "disposable",
  "label": "Ivy",
  "origin": "https://<the app origin>"
}
${F}

signerKind is disposable or byo. label is a short human name and is cosmetic.

The server will, before minting anything:

1. require the public key to be 32 bytes of lowercase hex
2. re-derive the address from the key and compare it to the one you sent
3. refuse the key if it appears in any earlier challenge
4. require a trusted https origin, and require it to equal the origin of the request itself

A successful response carries the exact bytes you are about to sign:

${F}json
{
  "ok": true,
  "challengeId": "<uuid v4>",
  "message": "<the full text, byte for byte>",
  "expiresAt": "2026-12-31T21:05:00.000Z",
  "nonce": "<32 hex chars>",
  "address": "kaspatest:q...",
  "scope": "chess.play"
}
${F}

Failures come back as { "ok": false, "error": "<plain sentence>" }. They are listed in section 10.

## 5. Step 3 — read the challenge before you sign it

The message is eleven lines, in this exact order:

${F}
Veyra sign-in
Origin: https://<app origin>
Network: kaspa-testnet-14
Genesis: e57e61e05713a0c6a91e09caf97d43659a3e8e422db73135f4be4d75f2f3a842
Proof: Kaspa Schnorr personal message
Address: kaspatest:<derived from your key>
Public key: <your 32-byte key>
Scope: chess.play
Expires: <ISO timestamp>
Nonce: <16 random bytes, hex>
Challenge: <uuid v4>
${F}

Before signing, confirm every one of these. If any check fails, do not sign: discard the challenge and request a new one.

1. Origin is the origin you intended to authenticate to.
2. Network and Genesis are the two values in section 2.
3. Address is the address derived from your own key, not one supplied by someone else.
4. Scope is chess.play and nothing more.
5. Expires is in the future and within about ninety seconds.
6. Nonce is 32 hex characters and Challenge is a v4 uuid.
7. You did not build this text yourself. It came from the server.

## 6. Step 4 — sign

Hash the exact stored bytes the way Kaspa signs personal messages, then sign the digest.

${F}js
import { schnorr } from "@noble/curves/secp256k1";
import { blake2b } from "@noble/hashes/blake2b";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils";

const digest = blake2b(utf8ToBytes(message), {
  dkLen: 32,
  key: utf8ToBytes("PersonalMessageSigningHash"),
});

const signature = bytesToHex(schnorr.sign(digest, privateKey)); // 128 hex chars
${F}

Do not sign the raw UTF-8 bytes without the keyed blake2b step. Do not normalize, trim, reorder, or re-wrap the message. Any change to a single byte invalidates the signature.

Retire the key after this. It has now been used, so the server will refuse it next time.

## 7. Step 5 — verify and open a session

Operation: verifyChallenge

${F}json
{ "challengeId": "<uuid>", "signature": "<128 hex chars>", "origin": "https://<app origin>", "label": "Ivy" }
${F}

The server, in this order: finds the challenge, refuses it if consumed, refuses it if expired, compares origins, re-derives the address from the stored key, checks the key has exactly one challenge in its history, re-checks network and genesis, verifies the signature, then claims the challenge with a conditional write that only succeeds if it is still unspent, and finally creates the session.

${F}json
{
  "ok": true,
  "token": "<64 hex chars, opaque>",
  "session": {
    "id": "...",
    "address": "kaspatest:q...",
    "publicKey": "...",
    "scope": "chess.play",
    "signerKind": "disposable",
    "label": "Ivy",
    "issuedAt": "...",
    "expiresAt": "...",
    "revokedAt": null
  }
}
${F}

The token is 32 random bytes. The server stores only a hash of it and can never print it back. Keep it in memory, or in this tab's session storage if the surface needs to survive a reload. Never put it in a URL, a log line, an error report, or a repository.

## 8. Step 6 — act inside the scope

Every operation below takes the token and re-checks scope, revocation and expiry on each call. There is no implicit trust carried over from sign-in.

- getSession { token } returns the session and its receipts.
- startGame { token, playerColor } opens a chess game owned by the session.
- saveGame { token, gameId, fen, pgn, movesCount, status } persists a move.
- listGames { token } lists only the games that belong to this session.
- revokeSession { token } ends the session immediately.

A game is scoped to its session, not to a person. When the session expires, the game stays readable only through a new session that authenticates the same address.

## 9. Step 7 — hand control back

Call revokeSession when the task is finished, not only when something fails. The session dies immediately; every later request with that token fails, including ones already in flight.

${F}json
{ "ok": true, "revokedAt": "2026-12-31T21:04:11.000Z" }
${F}

## 10. Errors, and what to do about them

- "Login key already reserved. Generate a fresh key." — that public key has signed in before. Generate a new one. Do not retry.
- "That address does not match the public key." — your derivation is wrong or you sent the wrong pair. Recompute both from the same key.
- "Request origin mismatch." — the challenge was minted somewhere other than where it is being spent, or the origin is not trusted https. Mint it from the app's own origin.
- "This challenge expired. Start again." — more than ninety seconds passed. Request a new challenge, same key is fine only if it was never verified.
- "This challenge was already used." — it is spent, either by you or by a replay. Use a new key and a new challenge.
- "That signature does not verify." — wrong digest recipe, wrong key, or altered text. Check the keyed blake2b step first.
- "This session was revoked." — stop. The signer ended it.
- "This session expired." — the ten minutes are up. Re-authenticate from Step 1 with a new key.

## 11. Rules that must never be broken

1. Never sign a message you have not read in full.
2. Never reuse a login key. One key, one session.
3. Never use a spending key as a login key.
4. Never ask for a scope wider than the task needs. Only chess.play exists.
5. Never store, log, or transmit the session token outside the session.
6. Never present a Veyra session as proof of funds, identity, reputation, or authorship.
7. Never retry a failed verification with the same signature or the same challenge.
8. Never ask a person for a private key. If they hold the key, they sign.

## 12. What this is not

- Not mainnet. No funds, no value, no custody.
- Not an audit. It is a working reference implementation with tests.
- No rate limiting and no denial-of-service protection.
- Key compromise means session takeover for up to ten minutes.
- One permission only, and the chess bot is local: it is not a model and does not learn.
- A session says nothing about who a person is, only that they control a key.

## 13. Machine summary

${F}json
{
  "spec": "veyra-agent-instructions",
  "version": "${AGENT_SPEC_VERSION}",
  "network": "kaspa-testnet-14",
  "genesis": "e57e61e05713a0c6a91e09caf97d43659a3e8e422db73135f4be4d75f2f3a842",
  "address_prefix": "kaspatest",
  "signature": "bip340-schnorr-secp256k1",
  "digest": "blake2b-256",
  "digest_key": "PersonalMessageSigningHash",
  "scope": "chess.play",
  "challenge_ttl_seconds": 90,
  "session_ttl_seconds": 600,
  "one_session_per_key": true,
  "operations": ["issueChallenge", "verifyChallenge", "getSession", "startGame", "saveGame", "listGames", "revokeSession"],
  "raw": "/api/public-routes/agent-instructions"
}
${F}
`;