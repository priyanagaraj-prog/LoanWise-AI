import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Calculator,
  ClipboardCheck,
  Compass,
  ListChecks,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";

import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AIES 2.0 | AI-Based Loan Recommendation System" },
      {
        name: "description",
        content:
          "Find the loan that fits your needs. AIES 2.0 gives students, salaried and self-employed applicants personalised loan recommendations, eligibility guidance and EMI estimates.",
      },
      { property: "og:title", content: "AIES 2.0 – AI-Based Loan Recommendation System" },
      {
        property: "og:description",
        content: "Personalised loan recommendations, eligibility guidance and EMI estimation.",
      },
    ],
  }),
  component: Index,
});

const features = [
  {
    icon: Compass,
    title: "Personalised recommendations",
    body: "Options are matched to your role – student, salaried or self-employed – and to the details you share, then ranked and explained.",
  },
  {
    icon: ListChecks,
    title: "Eligibility guidance",
    body: "See which conditions you already meet, which are still unverified and what to confirm with the lender. No guaranteed approvals.",
  },
  {
    icon: Calculator,
    title: "EMI estimation",
    body: "Estimate monthly EMI, total repayment and total interest with the standard reducing-balance formula.",
  },
];

const steps = [
  { icon: UserRound, title: "Choose your role", body: "Student, salaried or self-employed." },
  {
    icon: ClipboardCheck,
    title: "Share your details",
    body: "A short form tailored to your role.",
  },
  {
    icon: Sparkles,
    title: "AI analysis",
    body: "Rules-based matching, plus an optional approval-model check.",
  },
  {
    icon: RouteIcon,
    title: "Get recommendations",
    body: "Relevant options with reasons, EMI and next steps.",
  },
];

function Index() {
  return (
    <AppLayout>
      <section className="bg-gradient-to-b from-sky-50 via-white to-background">
        <div className="mx-auto w-full max-w-5xl px-6 py-16 text-center sm:py-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-4 py-1.5 text-xs font-semibold text-teal-800">
            <ShieldCheck className="size-3.5" aria-hidden="true" /> AIES 2.0 · AI-Based Loan
            Recommendation System
          </span>
          <h1 className="mt-6 text-4xl leading-tight font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Find the Loan That Fits Your Needs.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            AIES 2.0 uses AI-assisted matching to show loan options relevant to your personal and
            financial circumstances – with clear reasons, estimated EMIs and the next steps to take.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button
              asChild
              size="lg"
              className="h-12 gap-2 bg-teal-600 px-8 text-base text-white hover:bg-teal-700"
            >
              <Link to="/recommend">
                Get Started <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
              <Link to="/emi">Try the EMI calculator</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-6 py-12" aria-labelledby="features-heading">
        <h2
          id="features-heading"
          className="text-center text-2xl font-semibold tracking-tight text-foreground"
        >
          What you get
        </h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="surface-card p-6">
              <span className="flex size-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-6 pb-12" aria-labelledby="how-heading">
        <h2
          id="how-heading"
          className="text-center text-2xl font-semibold tracking-tight text-foreground"
        >
          How it works
        </h2>
        <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="surface-card relative p-5">
              <span className="absolute -top-3 left-5 flex size-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {i + 1}
              </span>
              <Icon className="mt-2 size-5 text-primary" aria-hidden="true" />
              <h3 className="mt-3 text-base font-semibold text-foreground">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto w-full max-w-5xl px-6 pb-14" aria-labelledby="more-heading">
        <h2 id="more-heading" className="text-lg font-semibold text-foreground">
          Also in this project
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Link
            to="/predict"
            className="surface-card flex items-start gap-4 p-5 transition-colors hover:border-primary/40"
          >
            <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold text-foreground">
                Loan Approval Check
              </span>
              <span className="block text-sm text-muted-foreground">
                The original five-step eligibility checker powered by the trained Random Forest
                model.
              </span>
            </span>
          </Link>
          <Link
            to="/dashboard"
            className="surface-card flex items-start gap-4 p-5 transition-colors hover:border-primary/40"
          >
            <BarChart3 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold text-foreground">
                Analytics Dashboard
              </span>
              <span className="block text-sm text-muted-foreground">
                Approval trends computed from the historical loan dataset.
              </span>
            </span>
          </Link>
        </div>
      </section>
    </AppLayout>
  );
}
