import { Link } from "@tanstack/react-router";

export default function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto max-w-[1400px] px-6 py-12 md:px-10">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="font-mono text-[12px] font-medium tracking-[0.44em]">VEYRA</p>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
              Agent identity for Kaspa Testnet 14. Ivy is the agent, G1 is the operator, and the
              signer is always yours.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-12 gap-y-6">
            <div>
              <p className="eyebrow">Product</p>
              <div className="mt-3 flex flex-col gap-2 text-[13px]">
                <Link to="/signin" className="text-muted-foreground transition-colors hover:text-foreground">
                  Try sign-in
                </Link>
                <a href="#how" className="text-muted-foreground transition-colors hover:text-foreground">
                  How it works
                </a>
                <a href="#protocol" className="text-muted-foreground transition-colors hover:text-foreground">
                  Integration guide
                </a>
                <Link to="/agents" className="text-muted-foreground transition-colors hover:text-foreground">
                  Agent instructions
                </Link>
              </div>
            </div>
            <div>
              <p className="eyebrow">Verify</p>
              <div className="mt-3 flex flex-col gap-2 text-[13px]">
                <Link to="/tests" className="text-muted-foreground transition-colors hover:text-foreground">
                  Protocol tests
                </Link>
                <a href="#limits" className="text-muted-foreground transition-colors hover:text-foreground">
                  Limitations
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>Kaspa Testnet 14 only · No real funds · No custody</span>
          <span>Built as a working test app</span>
        </div>
      </div>
    </footer>
  );
}