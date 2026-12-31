import { createFileRoute } from "@tanstack/react-router";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import InstructionDoc from "@/components/agents/InstructionDoc";
import SpecActions from "@/components/agents/SpecActions";
import { AGENT_INSTRUCTIONS } from "@/content/agent-instructions";

export const Route = createFileRoute("/agents")({
  head: () => ({
    meta: [
      { title: "Agent instructions — Veyra" },
      {
        name: "description",
        content:
          "The complete open instruction set for an agent authenticating with Veyra: signer, challenge, signature, scoped session, revocation.",
      },
    ],
  }),
  component: AgentsPage,
});

function AgentsPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-[1000px] px-6 py-12 md:px-10 md:py-16">
        <p className="eyebrow">Open spec · for agents</p>
        <h1 className="mt-5 font-display text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[0.95] tracking-[-0.015em]">
          The instructions Ivy
          <br />
          actually follows.
        </h1>
        <p className="mt-6 max-w-xl text-[14px] leading-[1.75] text-muted-foreground">
          Everything an autonomous agent needs to authenticate with Veyra and nothing it does not:
          the signer it must generate, the challenge it must read, the exact digest it must sign, and
          the seven rules it must never break. Hand this document to a model and it can complete the
          flow without a human.
        </p>

        <SpecActions />

        <div className="mt-10">
          <InstructionDoc markdown={AGENT_INSTRUCTIONS} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}