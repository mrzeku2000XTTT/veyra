import { schnorr } from "@noble/curves/secp256k1";
import { blake2b } from "@noble/hashes/blake2b";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils";
import { bech32 } from "@scure/base";

export const NETWORK = "kaspatest";
export const SIGNING_KEY = "KaspaMessageSigning";

const HEX32 = /^[0-9a-f]{64}$/i;

/** Kaspa version-0 (Schnorr P2PK) address: bech32 of [0x00, ...32-byte x-only key]. */
export function deriveAddress(publicKeyHex) {
  if (!HEX32.test(publicKeyHex)) throw new Error("Public key must be 32 bytes of hex.");
  const payload = new Uint8Array(33);
  payload[0] = 0;
  payload.set(hexToBytes(publicKeyHex), 1);
  const encoded = bech32.encode(NETWORK, bech32.toWords(payload), 200);
  return `${NETWORK}:${encoded.slice(NETWORK.length + 1)}`;
}

export function messageDigest(message) {
  return blake2b(utf8ToBytes(message), { dkLen: 32, key: utf8ToBytes(SIGNING_KEY) });
}

/**
 * A disposable signer: the private key lives in this closure, in this tab's
 * memory, and is never put in state, storage or a request. Reload and it is gone.
 */
export function createDisposableSigner() {
  const privateKey = schnorr.utils.randomPrivateKey();
  const publicKey = bytesToHex(schnorr.getPublicKey(privateKey));

  return {
    address: deriveAddress(publicKey),
    publicKey,
    sign: (message) => bytesToHex(schnorr.sign(messageDigest(message), privateKey)),
  };
}

export function isValidPublicKey(value) {
  return HEX32.test(String(value ?? "").trim());
}

export function shortAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 14)}…${address.slice(-6)}`;
}