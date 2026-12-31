import { cn } from "@/lib/utils";
import { shortAddress } from "@/lib/signer";

const clock = (ms) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

export default function SessionBar({ session, remainingMs, onRevoke, revoking }) {
  const expired = remainingMs <= 0;

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-y border-border py-4">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            expired ? "bg-destructive" : "bg-primary",
            !expired && "animate-pulse",
          )}
        />
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          {expired ? "session expired" : "session live"}
        </span>
      </div>

      <div>
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">Signer</p>
        <p className="mt-1 font-mono text-[11px] text-foreground">{shortAddress(session.address)}</p>
      </div>

      <div>
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">Scope</p>
        <p className="mt-1 font-mono text-[11px] text-primary">{session.scope}</p>
      </div>

      <div>
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">Signer type</p>
        <p className="mt-1 font-mono text-[11px] text-foreground">
          {session.signerKind === "byo" ? "bring your own" : "disposable"}
        </p>
      </div>

      <div>
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">Expires in</p>
        <p className={cn("mt-1 font-mono text-[11px]", expired ? "text-destructive" : "text-foreground")}>
          {clock(remainingMs)}
        </p>
      </div>

      <button
        type="button"
        onClick={onRevoke}
        disabled={revoking || expired}
        className="ml-auto font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-destructive disabled:opacity-40"
      >
        {revoking ? "Revoking…" : "Revoke session"}
      </button>
    </div>
  );
}