import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  Calculator,
  Home,
  Menu,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState, type ReactNode } from "react";

const nav = [
  { to: "/", label: "Home", icon: Home },
  { to: "/recommend", label: "Get Recommendations", icon: RouteIcon },
  { to: "/emi", label: "EMI Calculator", icon: Calculator },
  { to: "/predict", label: "Loan Approval Check", icon: Sparkles },
  { to: "/dashboard", label: "Dashboard", icon: BarChart3 },
] as const;

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {nav.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          onClick={onNavigate}
          activeOptions={{ exact: to === "/" }}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-navy-foreground/70 transition-colors hover:bg-white/10 hover:text-navy-foreground"
          activeProps={{ className: "bg-white/15 !text-navy-foreground shadow-sm" }}
        >
          <Icon className="size-4.5" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-white/12 text-navy-foreground">
        <ShieldCheck className="size-5" />
      </span>
      <div className="leading-tight">
        <p className="text-sm font-semibold text-navy-foreground">AIES 2.0</p>
        <p className="text-[11px] text-navy-foreground/60">AI Loan Recommendation System</p>
      </div>
    </div>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-navy p-5 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="space-y-8">
          <Brand />
          <NavLinks />
        </div>
        <p className="text-[11px] leading-relaxed text-navy-foreground/50">
          Educational prototype. Not a lender and not financial advice.
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-navy px-4 py-3 lg:hidden">
          <Brand />
          <button
            aria-label="Toggle navigation"
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg p-2 text-navy-foreground hover:bg-white/10"
          >
            <Menu className="size-5" />
          </button>
        </header>
        {open && (
          <div className="bg-navy px-4 pb-4 lg:hidden">
            <NavLinks onNavigate={() => setOpen(false)} />
          </div>
        )}
        <main className="min-w-0 flex-1">{children}</main>
        <footer className="border-t border-border bg-card px-4 py-5 text-xs leading-relaxed text-muted-foreground sm:px-8">
          <p className="mx-auto max-w-4xl">
            <span className="font-semibold text-foreground">Disclaimer:</span> AIES 2.0 is an
            educational prototype. It is not a lender, does not approve loans and does not give
            financial advice. Recommendations are matched on the information you enter; entries
            marked demo data are not real offers. Interest rates, limits and eligibility must be
            confirmed with the lender. EMI figures are estimates, not quotes.
          </p>
        </footer>
      </div>
    </div>
  );
}
