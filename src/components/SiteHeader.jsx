import { Link } from "@tanstack/react-router";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-[#F7F3EC]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-6 md:px-10">
        <div className="flex items-center gap-5">
          <Link
            to="/"
            className="font-mono text-[12px] font-medium tracking-[0.44em] text-foreground"
          >
            VEYRA
          </Link>
          <span className="hidden items-center gap-2 rounded-full border border-border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Testnet 14
          </span>
        </div>

        <nav className="flex items-center gap-1">
          <a
            href="#how"
            className="hidden px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:block"
          >
            How it works
          </a>
          <a
            href="#protocol"
            className="hidden px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:block"
          >
            Protocol
          </a>
          <Link
            to="/tests"
            className="hidden px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:block"
          >
            Tests
          </Link>
          <Link
            to="/agents"
            className="hidden px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:block"
          >
            Agents
          </Link>
          <Link to="/signin" className="btn-primary ml-1 px-4 py-2">
            Try sign-in
          </Link>
        </nav>
      </div>
    </header>
  );
}