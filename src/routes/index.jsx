import { createFileRoute } from "@tanstack/react-router";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import ProtocolGuide from "@/components/landing/ProtocolGuide";
import Limitations from "@/components/landing/Limitations";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Veyra — Bring your own signer" },
      {
        name: "description",
        content:
          "Signer-agnostic agent identity on Kaspa Testnet 10. Scoped, expiring, revocable sessions verified server-side.",
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <HowItWorks />
        <ProtocolGuide />
        <Limitations />
      </main>
      <SiteFooter />
    </div>
  );
}