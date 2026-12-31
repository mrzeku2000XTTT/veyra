const LIMITS = [
  ["PQAI testnet, Schnorr sign-in.", "The node check reads network status. Signing in happens off chain. This demo does not implement post-quantum payments or connect to Shorless."],
  ["Separate login and spending keys.", "The Kaspa Account Abstraction draft lets a receiving address stay fixed as spending keys rotate. Keep those keys inside the wallet. Use a separate disposable key here."],
  ["Testnet 14 only.", "No mainnet addresses, no real funds, no payments. A kaspatest: address has no value."],
  ["Not a wallet.", "The disposable signer retires its key after one signature. The app clears its key buffer, but JavaScript cannot guarantee all memory copies are erased. Never fund this address."],
  ["No production claim.", "This is a working proof of a sign-in flow, not an audited system. There is no uptime promise and no rate-limit guarantee."],
  ["The agent signs nothing else.", "Ivy signs one challenge text, for one scope, for ten minutes. Veyra never asks an agent to sign an arbitrary message."],
  ["The chess bot is local.", "It plays legal moves from a shallow evaluation and exists to prove the session works, not to be a strong opponent."],
];

export default function Limitations() {
  return (
    <section id="limits" className="mx-auto mt-28 max-w-[1400px] scroll-mt-20 px-6 md:mt-36 md:px-10">
      <div className="grid gap-10 border-t border-border pt-10 lg:grid-cols-[0.42fr_0.58fr]">
        <div>
          <p className="eyebrow">Limitations</p>
          <h2 className="mt-5 font-display text-[clamp(2.1rem,4vw,3.4rem)] leading-[0.95] tracking-[-0.015em]">
            What this
            <br />
            is not.
          </h2>
        </div>

        <dl className="divide-y divide-border border-y border-border">
          {LIMITS.map(([t, d]) => (
            <div key={t} className="py-5">
              <dt className="text-[14px] font-medium tracking-[-0.01em]">{t}</dt>
              <dd className="mt-1.5 max-w-xl text-[13px] leading-[1.7] text-muted-foreground">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}