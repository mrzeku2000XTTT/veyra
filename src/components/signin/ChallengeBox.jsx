import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ChallengeBox({ message, expiresAt, onExpired }) {
  const [left, setLeft] = useState(90);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const tick = () => {
      const ms = Math.max(0, new Date(expiresAt).getTime() - Date.now());
      setLeft(Math.ceil(ms / 1000));
      if (ms === 0) onExpired?.();
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [expiresAt]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-sm bg-[#0C0C0A] text-[#E9E4D8]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#8FA9A3]">
          challenge.txt — sign these exact bytes
        </span>
        <div className="flex items-center gap-4">
          <span
            className={cn(
              "font-mono text-[9px] uppercase tracking-[0.16em]",
              left > 0 ? "text-[#8FA9A3]" : "text-[#E08B7A]",
            )}
          >
            {left > 0 ? `${left}s left` : "expired"}
          </span>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[#8FA9A3] transition-colors hover:text-[#F7F3EC]"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto px-5 py-4 font-mono text-[11px] leading-[1.9] text-[#D8D2C4]">
        {message}
      </pre>
    </div>
  );
}