import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { checkNode } from "@/lib/server-fns";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import IsoKnight from "@/components/IsoKnight";

const FACTS = [
  { k: "Scope", v: "chess.play" },
  { k: "Challenge", v: "90 s · single use" },
  { k: "Session", v: "10 min · opaque" },
  { k: "Spending", v: "none" },
];

export default function Hero() {
  const probe = useServerFn(checkNode);
  const [node, setNode] = useState(null);
  async function check() {
    setNode({busy:true});
    try { setNode(await probe()); } catch { setNode({ok:false}); }
  }
  return (
    <section className="mx-auto max-w-[1400px] px-6 pt-12 md:px-10 md:pt-16">
      <div className="grid items-center gap-12 lg:grid-cols-[1.04fr_0.96fr] lg:gap-8">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-muted-foreground">
            PQAI · Kaspa Testnet 14 · Schnorr login
          </p>

          <h1 className="mt-6 font-display text-[clamp(3.1rem,8.6vw,7.4rem)] leading-[0.87] tracking-[-0.02em]">
            Bring your
            <br />
            own <em className="italic text-primary">signer.</em>
          </h1>

          <p className="mt-8 max-w-[33rem] text-[15px] leading-[1.75] text-muted-foreground">
            Give Ivy ten minutes to play chess. Sign a one-time challenge with a Kaspa
            testnet key and see exactly what the session allows. You can revoke access
            at any time. The game never needs your private key or permission to spend.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link to="/signin" className="btn-primary">
              Try sign-in
            </Link>
            <a href="#how" className="btn-ghost">
              How it works
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
            </a>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 font-mono text-[11px]">
            <button onClick={check} disabled={node?.busy} className="text-primary underline underline-offset-4">
              {node?.busy ? "Checking…" : "Check TN14 node"}
            </button>
            <span role="status">{node?.ok ? `${node.network} · synced · ${Number(node.blocks).toLocaleString("en-US")} blocks` :
              node?.busy ? "kaspa.stream" : node ? "Sync unconfirmed · offline login only" : "Read-only via kaspa.stream"}</span>
          </div>
          <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-border pt-6 sm:grid-cols-4">
            {FACTS.map((f) => (
              <div key={f.k}>
                <dt className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                  {f.k}
                </dt>
                <dd className="mt-2 font-mono text-[11px] text-foreground">{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative">
          <IsoKnight className="w-full" />
          <p className="mt-2 text-right font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
            Fig. 01 — Ivy, signer-agnostic
          </p>
        </div>
      </div>
    </section>
  );
}