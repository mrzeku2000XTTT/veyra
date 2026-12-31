const STEPS = [
  {
    n: "01",
    t: "The server issues a challenge",
    d: "Ninety seconds, one use, bound to the app origin, the network, your address, your public key, the requested scope and a random nonce. The exact text is stored byte for byte.",
    meta: "90 s · single use",
  },
  {
    n: "02",
    t: "You sign the exact text",
    d: "Ivy's disposable signer is generated in browser memory and never leaves it. Or paste an address and compressed key from a signer you already trust, and sign in your own tool.",
    meta: "schnorr · blake2b",
  },
  {
    n: "03",
    t: "Veyra verifies, then burns the challenge",
    d: "The address is re-derived from the public key. The signature is checked against the stored bytes, not against anything the client sent. The challenge is consumed atomically, so it cannot be replayed.",
    meta: "server-side only",
  },
  {
    n: "04",
    t: "A scoped session opens",
    d: "chess.play and nothing else. Ten minutes. Zero spending. The session token is opaque, hashed at rest, and checked on every single move.",
    meta: "1 permission",
  },
  {
    n: "05",
    t: "Revoke and it is over",
    d: "One button. The server marks the session revoked and every later request fails immediately, because the token is never trusted on its own.",
    meta: "instant",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="mx-auto mt-28 max-w-[1400px] scroll-mt-20 px-6 md:mt-36 md:px-10">
      <div className="grid gap-10 border-t border-border pt-10 lg:grid-cols-[0.42fr_0.58fr]">
        <div>
          <p className="eyebrow">How it works</p>
          <h2 className="mt-5 font-display text-[clamp(2.1rem,4vw,3.4rem)] leading-[0.95] tracking-[-0.015em]">
            Five steps, and none of them
            <br />
            hand a key to the agent.
          </h2>
          <p className="mt-6 max-w-sm text-[14px] leading-[1.75] text-muted-foreground">
            The agent proves who it is with a signature it can only produce while holding a key you
            control. The server keeps the authority: what may be done, for how long, and whether the
            grant is still alive.
          </p>
        </div>

        <ol className="divide-y divide-border border-y border-border">
          {STEPS.map((s) => (
            <li key={s.n} className="grid grid-cols-[auto_1fr] gap-x-6 py-6 md:gap-x-10">
              <span className="font-mono text-[11px] text-muted-foreground">{s.n}</span>
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="text-[15px] font-medium tracking-[-0.01em]">{s.t}</h3>
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-primary">
                    {s.meta}
                  </span>
                </div>
                <p className="mt-2 max-w-xl text-[13.5px] leading-[1.7] text-muted-foreground">
                  {s.d}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}