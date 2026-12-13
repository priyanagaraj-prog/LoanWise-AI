import {
  AlertTriangle,
  CheckCircle2,
  CircleHelp,
  ExternalLink,
  FileText,
  Info,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { estimateOptionEmi, repaymentShare } from "@/lib/aies/engine";
import { formatINR, formatMonths, formatPercent } from "@/lib/aies/format";
import {
  ROLE_LABEL,
  type ApplicantProfile,
  type EmiResult,
  type LoanOption,
  type Recommendation,
} from "@/lib/aies/types";

const CATEGORY_LABEL: Record<LoanOption["category"], string> = {
  education: "Education loan",
  personal: "Personal loan",
  home: "Home loan",
  vehicle: "Vehicle loan",
  business: "Business loan",
};

function ItemList({
  title,
  icon,
  tone,
  items,
}: {
  title: string;
  icon: React.ReactNode;
  tone: "good" | "warn" | "bad" | "neutral";
  items: string[];
}) {
  if (items.length === 0) return null;
  const toneClass = {
    good: "border-success/30 bg-success-soft",
    warn: "border-amber-300/60 bg-amber-50",
    bad: "border-danger/30 bg-danger-soft",
    neutral: "border-border bg-secondary/50",
  }[tone];
  return (
    <div className={`rounded-xl border p-3.5 ${toneClass}`}>
      <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
        {icon}
        {title}
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-foreground/85">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

function okEmi(r: EmiResult): r is Extract<EmiResult, { ok: true }> {
  return r.ok;
}

function EmiBlock({
  option,
  profile,
  illustrativeRate,
}: {
  option: LoanOption;
  profile: ApplicantProfile;
  illustrativeRate: number | null;
}) {
  const est = estimateOptionEmi(
    option,
    profile.requestedAmount,
    profile.tenureMonths,
    illustrativeRate,
  );

  let headline: string;
  let sub: string;
  let emiForShare: number | null = null;

  if (est.basis === "verified_range") {
    if (okEmi(est.low) && okEmi(est.high)) {
      headline = `${formatINR(est.low.emi)} – ${formatINR(est.high.emi)} per month`;
      sub = `At the verified rate range of ${est.minRate}% – ${est.maxRate}% p.a. Estimate only.`;
      emiForShare = est.high.emi;
    } else {
      headline = "EMI could not be estimated";
      sub = "Check the amount and tenure you entered.";
    }
  } else if (est.basis === "illustrative") {
    if (okEmi(est.result)) {
      headline = `${formatINR(est.result.emi)} per month`;
      sub = `At YOUR illustrative rate of ${est.rate}% p.a. – an illustration, not a lender offer.`;
      emiForShare = est.result.emi;
    } else {
      headline = "EMI could not be estimated";
      sub = est.result.error;
    }
  } else if (okEmi(est.result)) {
    headline = `${formatINR(est.result.emi)} per month (principal only)`;
    sub =
      "Excludes interest because no verified rate is available. Enter an illustrative rate above for a fuller estimate.";
    emiForShare = null;
  } else {
    headline = "EMI could not be estimated";
    sub = est.result.error;
  }

  const share = emiForShare !== null ? repaymentShare(profile, emiForShare) : null;

  return (
    <div className="rounded-xl border border-border bg-secondary/50 p-3.5">
      <p className="text-xs text-muted-foreground">
        Estimated EMI over {formatMonths(profile.tenureMonths)}
      </p>
      <p className="mt-0.5 text-lg font-semibold text-foreground tabular-nums">{headline}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
      {share && (
        <p className="mt-2 text-xs text-foreground/80">
          With existing obligations, this would take about{" "}
          <span className="font-semibold">{formatPercent(share.ratio)}</span> of {share.basis}.
          Lenders set their own limits; this is only a guide.
        </p>
      )}
    </div>
  );
}

export function LoanCard({
  rec,
  rank,
  profile,
  illustrativeRate,
}: {
  rec: Recommendation;
  rank: number;
  profile: ApplicantProfile;
  illustrativeRate: number | null;
}) {
  const o = rec.option;
  const isSample = o.dataStatus === "sample";

  return (
    <article className="surface-card overflow-hidden p-0" aria-labelledby={`loan-${o.id}`}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-secondary/30 px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">Option {rank}</p>
          <h3 id={`loan-${o.id}`} className="text-lg font-semibold text-foreground">
            {o.name}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {CATEGORY_LABEL[o.category]} · For: {o.roles.map((r) => ROLE_LABEL[r]).join(", ")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isSample ? (
            <Badge className="border-amber-300 bg-amber-100 text-amber-900 hover:bg-amber-100">
              DEMO DATA – not a real offer
            </Badge>
          ) : (
            <Badge className="border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-50">
              Official reference
            </Badge>
          )}
          <Badge variant="secondary">
            {rec.fit} · {rec.score}% criteria match
          </Badge>
        </div>
      </header>

      <div className="space-y-4 px-5 py-5 sm:px-6">
        <p className="text-sm text-muted-foreground">{o.description}</p>

        <ItemList
          title="Why it matches the information you provided"
          icon={<CheckCircle2 className="size-4 text-success" aria-hidden="true" />}
          tone="good"
          items={rec.matches}
        />
        <ItemList
          title="Conditions that remain unverified"
          icon={<CircleHelp className="size-4 text-amber-600" aria-hidden="true" />}
          tone="warn"
          items={rec.unverified}
        />
        <ItemList
          title="Possible mismatches"
          icon={<AlertTriangle className="size-4 text-danger" aria-hidden="true" />}
          tone="bad"
          items={rec.concerns}
        />

        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border p-3.5">
            <dt className="text-xs text-muted-foreground">Loan amount</dt>
            <dd className="mt-0.5 text-sm font-medium text-foreground">
              {o.amount && (o.amount.min !== null || o.amount.max !== null)
                ? `${o.amount.min !== null ? formatINR(o.amount.min) : "—"} to ${o.amount.max !== null ? formatINR(o.amount.max) : "—"}`
                : "Not verified"}
            </dd>
            <dd className="text-xs text-muted-foreground">
              You asked for {formatINR(profile.requestedAmount)}
            </dd>
          </div>
          <div className="rounded-xl border border-border p-3.5">
            <dt className="text-xs text-muted-foreground">Interest rate</dt>
            <dd className="mt-0.5 text-sm font-medium text-foreground">
              {o.interestRate
                ? `${o.interestRate.min}% – ${o.interestRate.max}% p.a.`
                : "Not verified"}
            </dd>
            <dd className="text-xs text-muted-foreground">
              {o.interestRate ? "Verified range" : "Confirm with the lender"}
            </dd>
          </div>
          <div className="rounded-xl border border-border p-3.5">
            <dt className="text-xs text-muted-foreground">Repayment tenure</dt>
            <dd className="mt-0.5 text-sm font-medium text-foreground">
              {o.tenureMonths
                ? `${formatMonths(o.tenureMonths.min)} – ${formatMonths(o.tenureMonths.max)}`
                : "Not verified"}
            </dd>
            <dd className="text-xs text-muted-foreground">
              You prefer {formatMonths(profile.tenureMonths)}
            </dd>
          </div>
        </dl>

        <EmiBlock option={o} profile={profile} illustrativeRate={illustrativeRate} />

        <ItemList
          title="Needs confirmation from the lender"
          icon={<Info className="size-4 text-muted-foreground" aria-hidden="true" />}
          tone="neutral"
          items={[...rec.confirmWithLender, ...o.notes]}
        />

        <div className="rounded-xl border border-border p-3.5">
          <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <FileText className="size-4 text-muted-foreground" aria-hidden="true" /> Documents and
            next steps
          </p>
          {o.documents.length > 0 && (
            <p className="mt-2 text-sm text-foreground/85">Documents: {o.documents.join(", ")}</p>
          )}
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-foreground/85">
            {o.nextSteps.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ol>
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-secondary/20 px-5 py-4 sm:px-6">
        <p className="text-xs text-muted-foreground">
          Source: {o.source.name}
          {o.lastVerified ? ` · last verified ${o.lastVerified}` : " · not a verified source"}
        </p>
        {o.officialUrl ? (
          <Button asChild size="sm" className="gap-1.5">
            <a href={o.officialUrl} target="_blank" rel="noopener noreferrer">
              View official details <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </Button>
        ) : (
          <span className="text-xs font-medium text-muted-foreground">
            No official link – demonstration entry
          </span>
        )}
      </footer>
    </article>
  );
}
