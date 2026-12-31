import { useState } from "react";
import { Check, Copy } from "lucide-react";

const MESSAGE = `Veyra sign-in
Origin: https://veyra-2d2a2b10.base44.app
Network: kaspa-testnet-14
Genesis: e57e61e05713a0c6a91e09caf97d43659a3e8e422db73135f4be4d75f2f3a842
Proof: Kaspa Schnorr personal message
Address: kaspatest:qq…
Public key: 4f9c… (32-byte x-only)
Scope: chess.play
Expires: 2026-12-31T21:05:00.000Z
Nonce: 9f1d… (16 random bytes)
Challenge: 8c2a… (uuid)`;

const SIGN = `import { schnorr } from "@noble/curves/secp256k1";
import { blake2b } from "@noble/hashes/blake2b";
import { bytesToHex } from "@noble/hashes/utils";

// 1. Use a new, dedicated login key per challenge. Never use a spending key.
const { challenge, message } = await issueChallenge({ address, publicKey });

// 2. Hash the exact UTF-8 text the way Kaspa signs messages
const digest = blake2b(new TextEncoder().encode(message), {
  dkLen: 32,
  key: new TextEncoder().encode("PersonalMessageSigningHash"),
});

// 3. Check origin, network, genesis, key, nonce, scope and expiry. Sign once, then retire the key.
const signature = bytesToHex(schnorr.sign(digest, privateKey32));

// 4. Hand back the challenge id and the signature
const session = await verify({ challengeId: challenge.id, signature });`;

const FIELDS = [
  ["origin", "App origin the challenge was minted for. A challenge from another origin is rejected."],
  ["network", "Check kaspa-testnet-14 and its genesis hash. The kaspatest prefix is shared by multiple testnets."],
  ["address", "Must equal the address derived from the public key. Never trusted from the client."],
  ["publicKey", "32-byte x-only secp256k1 key. Version 0 P2PK is the key itself."],
  ["scope", "The single permission requested. chess.play is the only one that exists."],
  ["expiresAt", "Ninety seconds from issue. Checked before the signature is even verified."],
  ["nonce", "16 random bytes per challenge, so no two challenge texts are ever the same."],
];

function CopyBlock({ text, label }) {
  const [done, setDone] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      setDone(false);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[#8FA9A3] transition-colors hover:text-[#F7F3EC]"
    >
      {done ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {done ? "Copied" : label}
    </button>
  );
}

export default function ProtocolGuide() {
  return (
    <section id="protocol" className="mx-auto mt-28 max-w-[1400px] scroll-mt-20 px-6 md:mt-36 md:px-10">
      <div className="border-t border-border pt-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Developer integration guide</p>
            <h2 className="mt-5 font-display text-[clamp(2.1rem,4vw,3.4rem)] leading-[0.95] tracking-[-0.015em]">
              The whole protocol is one
              <br />
              sentence and one signature.
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-[1.7] text-muted-foreground">
            Any signer that can produce a BIP340 Schnorr signature over a blake2b-256 digest can
            authenticate. Wallets, HSMs, hardware signers, other agents.
          </p>
        </div>

        <div className="mt-10 overflow-hidden rounded-sm bg-[#0C0C0A] text-[#E9E4D8]">
          <div className="grid lg:grid-cols-2">
            <div className="border-b border-white/10 p-6 md:p-8 lg:border-b-0 lg:border-r">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#8FA9A3]">
                  challenge.txt
                </span>
                <CopyBlock text={MESSAGE} label="Copy text" />
              </div>
              <pre className="mt-5 overflow-x-auto font-mono text-[11.5px] leading-[1.85] text-[#D8D2C4]">
                {MESSAGE}
              </pre>
            </div>

            <div className="p-6 md:p-8">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#8FA9A3]">
                  signer.js
                </span>
                <CopyBlock text={SIGN} label="Copy code" />
              </div>
              <pre className="mt-5 overflow-x-auto font-mono text-[11.5px] leading-[1.85] text-[#D8D2C4]">
                {SIGN}
              </pre>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-x-12 gap-y-2 border-t border-border pt-8 md:grid-cols-2">
          {FIELDS.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-border py-3">
              <span className="font-mono text-[11px] text-primary">{k}</span>
              <span className="text-[12.5px] leading-[1.65] text-muted-foreground">{v}</span>
            </div>
          ))}
        </div>

        <p className="mt-8 max-w-3xl font-mono text-[11px] leading-[1.8] text-muted-foreground">
          Verification rules: re-derive the address from the key, compare it to the stored
          challenge, hash the stored bytes, verify the signature, then consume the challenge with a
          conditional write. Expiry, revocation and scope are checked on every request, not at
          sign-in.
        </p>
      </div>
    </section>
  );
}