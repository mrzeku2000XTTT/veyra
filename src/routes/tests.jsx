import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, X } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { runProtocolTests } from "@/lib/test-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/tests")({
  head: () => ({
    meta: [
      { title: "Protocol tests — Veyra" },
      {
        name: "description",
        content: "Live assertions against the Veyra sign-in path: signature, replay, storage and revocation.",
      },
    ],
  }),
  component: TestsPage,
});

function TestsPage() {
  const runFn = useServerFn(runProtocolTests);
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await runFn({});
      setReport(result);
    } catch (err) {
      setError(err?.message || "The suite could not run.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-[1000px] px-6 py-12 md:px-10 md:py-16">
        <p className="eyebrow">Protocol tests</p>
        <h1 className="mt-5 font-display text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[0.95] tracking-[-0.015em]">
          Proof the auth path holds.
        </h1>
        <p className="mt-6 max-w-xl text-[14px] leading-[1.75] text-muted-foreground">
          Every assertion below runs on the server against the same helpers the sign-in flow uses,
          with real records for the single-use and revocation checks. Nothing is mocked.
        </p>

        <button type="button" onClick={run} disabled={busy} className="btn-primary mt-8">
          {busy ? "Running…" : report ? "Run again" : "Run the suite"}
        </button>

        {error && <p className="mt-4 text-[12.5px] text-destructive">{error}</p>}

        {report && (
          <div className="mt-10">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-y border-border py-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em]">
                {report.passed} / {report.total} passed
              </p>
              <p className="font-mono text-[10px] text-muted-foreground">
                {new Date(report.ranAt).toISOString().slice(0, 19).replace("T", " ")} UTC
              </p>
            </div>

            <div>
              {report.results.map((result) => (
                <div
                  key={result.name}
                  className="grid gap-x-5 gap-y-1 border-b border-border py-3.5 md:grid-cols-[1.5rem_1fr]"
                >
                  <span className="pt-0.5">
                    {result.pass ? (
                      <Check className="h-3.5 w-3.5 text-primary" strokeWidth={2.4} />
                    ) : (
                      <X className="h-3.5 w-3.5 text-destructive" strokeWidth={2.4} />
                    )}
                  </span>
                  <div>
                    <p className={cn("text-[13.5px]", !result.pass && "text-destructive")}>
                      {result.name}
                    </p>
                    <p className="mt-0.5 break-words font-mono text-[10.5px] leading-[1.7] text-muted-foreground">
                      {result.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-14 border-t border-border pt-8">
          <p className="eyebrow">What is not tested</p>
          <p className="mt-2 max-w-xl text-[12.5px] leading-[1.75] text-muted-foreground">
            This suite is not an audit. It does not cover rate limiting, denial of service, key
            compromise, or anything on Kaspa mainnet. Those are real questions and this app does not
            answer them.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}