import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SessionBar from "@/components/chess/SessionBar";
import ChessSession from "@/components/chess/ChessSession";
import { getSession, revokeSession } from "@/lib/server-fns";
import { clearToken, readToken } from "@/lib/session-store";

export const Route = createFileRoute("/chess")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Session — Veyra" },
      { name: "description", content: "An authenticated chess session opened by a signed challenge." },
    ],
  }),
  component: ChessPage,
});

function ChessPage() {
  const navigate = useNavigate();
  const getSessionFn = useServerFn(getSession);
  const revokeFn = useServerFn(revokeSession);

  const [token, setToken] = useState(null);
  const [session, setSession] = useState(null);
  const [receipts, setReceipts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const stored = readToken();
    if (!stored) {
      setError("No session token in this tab.");
      setLoading(false);
      return;
    }
    setToken(stored);
  }, []);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const result = await getSessionFn({ data: { token } });
      if (cancelled) return;
      if (result.ok) {
        setSession(result.session);
        setReceipts(result.receipts ?? []);
      } else {
        setError(result.error);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const remainingMs = session ? new Date(session.expiresAt).getTime() - now : 0;
  const expired = Boolean(session) && remainingMs <= 0;

  const revoke = async () => {
    setRevoking(true);
    const result = await revokeFn({ data: { token } });
    setRevoking(false);
    if (result.ok) {
      clearToken();
      navigate({ to: "/signin" });
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-6 py-12 md:px-10 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Authenticated surface</p>
            <h1 className="mt-4 font-display text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[0.95] tracking-[-0.015em]">
              A chess session, and nothing else.
            </h1>
          </div>
          <p className="max-w-xs text-[12.5px] leading-[1.7] text-muted-foreground">
            Veyra checks your signed session when you start or save a game. Your testnet
            identity stays separate from any funds.
          </p>
        </div>

        <div className="mt-10">
          {loading && (
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              Resolving session…
            </p>
          )}

          {!loading && !session && (
            <div className="panel p-8">
              <p className="eyebrow">No session</p>
              <p className="mt-3 max-w-md text-[14px] leading-[1.7]">{error}</p>
              <p className="mt-2 max-w-md text-[13px] leading-[1.7] text-muted-foreground">
                The session token is stored in this tab’s session storage. Open a new one by signing a
                challenge.
              </p>
              <Link to="/signin" className="btn-primary mt-6">
                Sign a challenge
              </Link>
            </div>
          )}

          {session && (
            <>
              <SessionBar
                session={session}
                remainingMs={remainingMs}
                onRevoke={revoke}
                revoking={revoking}
              />

              <div className="mt-10">
                <ChessSession
                  token={token}
                  locked={expired || Boolean(session.revokedAt)}
                  onSessionRefused={(message) => setError(message)}
                />
              </div>

              {error && <p className="mt-6 text-[12.5px] text-destructive">{error}</p>}

              <div className="mt-16 border-t border-border pt-8">
                <div className="flex items-center justify-between">
                  <p className="eyebrow">Receipts</p>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {receipts.length} on this session
                  </span>
                </div>
                <div className="mt-3">
                  {receipts.length === 0 && (
                    <p className="text-[12.5px] text-muted-foreground">No receipts yet.</p>
                  )}
                  {receipts.map((receipt) => (
                    <div
                      key={receipt.id}
                      className="grid gap-x-6 gap-y-1 border-b border-border py-3 md:grid-cols-[7rem_1fr_auto]"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                        {receipt.event.replace("_", " ")}
                      </span>
                      <span className="text-[12.5px] leading-[1.6] text-muted-foreground">
                        {receipt.detail}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {new Date(receipt.at).toISOString().slice(11, 19)} UTC
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}