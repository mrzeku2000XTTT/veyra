import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { AGENT_INSTRUCTIONS, AGENT_SPEC_VERSION } from "@/content/agent-instructions";

const RAW_PATH = "/api/public-routes/agent-instructions";

export default function SpecActions() {
  const [copied, setCopied] = useState(false);
  const [copiedRaw, setCopiedRaw] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(AGENT_INSTRUCTIONS);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const copyRaw = async () => {
    try {
      await navigator.clipboard.writeText(RAW_PATH);
      setCopiedRaw(true);
      setTimeout(() => setCopiedRaw(false), 1600);
    } catch {
      setCopiedRaw(false);
    }
  };

  const download = () => {
    const blob = new Blob([AGENT_INSTRUCTIONS], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `veyra-agent-instructions-v${AGENT_SPEC_VERSION}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mt-8 border-y border-border py-5">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={copy} className="btn-primary px-4 py-2.5">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy the whole spec"}
        </button>
        <button type="button" onClick={download} className="btn-ghost px-4 py-2.5">
          <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
          Download .md
        </button>
        <button
          type="button"
          onClick={copyRaw}
          className="ml-auto inline-flex items-center gap-2 font-mono text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
        >
          {copiedRaw ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          GET {RAW_PATH}
        </button>
      </div>
      <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        Machine-readable copy served as text/markdown · version {AGENT_SPEC_VERSION}
      </p>
    </div>
  );
}