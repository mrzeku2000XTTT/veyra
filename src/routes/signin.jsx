import { createFileRoute } from "@tanstack/react-router";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SignInFlow from "@/components/signin/SignInFlow";

export const Route = createFileRoute("/signin")({
  head: () => ({
    meta: [
      { title: "Sign in — Veyra" },
      {
        name: "description",
        content:
          "Sign a server-issued challenge with a disposable or external Kaspa Testnet 14 signer and open a scoped, revocable session.",
      },
    ],
  }),
  component: SignInPage,
});

function SignInPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-6 py-12 md:px-10 md:py-16">
        <p className="eyebrow">Sign-in</p>
        <h1 className="mt-5 max-w-3xl font-display text-[clamp(2.4rem,5.4vw,4.2rem)] leading-[0.92] tracking-[-0.02em]">
          One challenge.
          <br />
          One signature.
          <br />
          <em className="italic text-primary">Nothing else.</em>
        </h1>
        <p className="mt-6 max-w-xl text-[14px] leading-[1.75] text-muted-foreground">
          Create a temporary testnet identity for Ivy. A valid signature grants ten minutes of chess. Keep recovery words and spending keys out of this page.
        </p>

        <div className="mt-14">
          <SignInFlow />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}