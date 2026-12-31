import { schnorr } from "@noble/curves/secp256k1";
import { blake2b } from "@noble/hashes/blake2b";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils";
import { bech32 } from "@scure/base";

export const NETWORK = "kaspatest";
export const SIGNING_KEY = "PersonalMessageSigningHash";

const HEX32 = /^[0-9a-f]{64}$/i;

/** Kaspa version-0 (Schnorr P2PK) address: CashAddr encoding of [0x00, ...32-byte x-only key]. */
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

/**
 * A disposable signer: the private key lives in this closure, in this tab's
 * memory, and is never put in state, storage or a request. Reload and it is gone.
 */
export function createDisposableSigner() {
  const privateKey = schnorr.utils.randomPrivateKey();
  const publicKey = bytesToHex(schnorr.getPublicKey(privateKey));

  let active = true;
  const destroy = () => {
    active = false;
    privateKey.fill(0);
  };
  return {
    address: deriveAddress(publicKey),
    publicKey,
    destroy,
    sign(message) {
      if (!active) throw new Error("This login key was retired.");
      active = false;
      try {
        return bytesToHex(schnorr.sign(messageDigest(message), privateKey));
      } finally {
        destroy();
      }
    },
  };
}

export function isValidPublicKey(value) {
  return HEX32.test(String(value ?? "").trim());
}

export function shortAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 14)}…${address.slice(-6)}`;
}