import { createFileRoute } from "@tanstack/react-router";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const Route = createFileRoute("/tests")({
  head: () => ({
    meta: [{ title: "Protocol tests — Veyra" }],
  }),
  component: TestsPage,
});

function TestsPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-[1400px] px-6 py-16 md:px-10">
        <p className="eyebrow">Protocol tests</p>
        <h1 className="mt-5 font-display text-[clamp(2.4rem,5vw,4rem)] leading-[0.95]">
          Proof the auth path holds.
        </h1>
      </main>
      <SiteFooter />
    </div>
  );
}