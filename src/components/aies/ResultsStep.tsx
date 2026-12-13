import { AlertTriangle, CheckCircle2, Info, RotateCcw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatINR, formatMonths, parseAmount } from "@/lib/aies/format";
import { labelFor, SALARIED_PURPOSES, SELF_EMPLOYED_PURPOSES } from "@/lib/aies/options";
import { aies, useAies } from "@/lib/aies/store";
import { ROLE_LABEL, type ModelCheckState } from "@/lib/aies/types";

import { EmiCalculator } from "./EmiCalculator";
import { MoneyField } from "./fields";
import { LoanCard } from "./LoanCard";

function ModelIndication({ model }: { model: ModelCheckState }) {
  if (model.status === "success") {
    const favourable = model.prediction === "Y";
    return (
      <section className="surface-card p-5 sm:p-6" aria-labelledby="model-heading">
        <h2 id="model-heading" className="text-base font-semibold text-foreground">
          Experimental approval-model indication
        </h2>
        <p className="mt-2 flex items-center gap-2 text-sm text-foreground">
          {favourable ? (
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
          ) : (
            <AlertTriangle className="size-4 text-amber-600" aria-hidden="true" />
          )}
          The trained Random Forest model's output for the details you gave is{" "}
          <span className="font-semibold">
            {favourable
              ? "Y (historically similar applications were usually approved)"
              : "N (historically similar applications were usually not approved)"}
          </span>
          {model.confidence !== null && (
            <> with a model score of {(model.confidence * 100).toFixed(0)}%</>
          )}
          .
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          This reflects patterns in the model's historical training data only. It is not a lender
          decision and does not guarantee or rule out approval. It did not change the
          recommendations below.
        </p>
      </section>
    );
  }
  const tone = model.status === "not_applicable" || model.status === "skipped" ? "info" : "warn";
  return (
    <section
      className={`surface-card flex gap-3 p-4 text-sm ${tone === "warn" ? "border-amber-300/60 bg-amber-50" : "bg-secondary/50"}`}
      aria-label="Approval model status"
    >
      {tone === "warn" ? (
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
      ) : (
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
      <p className="text-foreground/85">
        <span className="font-semibold">Approval model:</span> {model.reason}
      </p>
    </section>
  );
}

export function ResultsStep() {
  const s = useAies();
  const analysis = s.analysis;
  const [showExcluded, setShowExcluded] = useState(false);

  if (!analysis || !s.role) {
    return (
      <div className="surface-card space-y-3 p-6 text-sm text-muted-foreground">
        <p>There is no analysis to show yet. Run the analysis again to see your recommendations.</p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => aies.goTo("details")}>
            Back to details
          </Button>
          <Button onClick={() => aies.goTo("analysis")}>Run analysis</Button>
        </div>
      </div>
    );
  }

  const { profile, engine, model } = analysis;
  const rateText = s.illustrativeRate;
  const parsedRate = parseAmount(rateText);
  const rateInvalid =
    rateText.trim() !== "" && (parsedRate === null || parsedRate < 0 || parsedRate > 100);
  const illustrativeRate = rateText.trim() !== "" && !rateInvalid ? parsedRate : null;

  const purposeLabel =
    profile.role === "student"
      ? "Education"
      : labelFor(
          profile.role === "salaried" ? SALARIED_PURPOSES : SELF_EMPLOYED_PURPOSES,
          profile.purpose,
        );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-teal-700 uppercase">
          {ROLE_LABEL[profile.role]}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Recommended loans for you
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {s.role === "student" && s.student.displayName.trim()
            ? `${s.student.displayName.trim()}, these `
            : "These "}
          options were matched on the information you provided. None of them is an approval or an
          offer.
        </p>
      </div>

      <section
        className="surface-card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4"
        aria-label="Results summary"
      >
        <div>
          <p className="text-xs text-muted-foreground">Applicant role</p>
          <p className="text-sm font-semibold text-foreground">{ROLE_LABEL[profile.role]}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Loan purpose</p>
          <p className="text-sm font-semibold text-foreground">{purposeLabel}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Requested amount</p>
          <p className="text-sm font-semibold text-foreground">
            {formatINR(profile.requestedAmount)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Preferred tenure</p>
          <p className="text-sm font-semibold text-foreground">
            {formatMonths(profile.tenureMonths)}
          </p>
        </div>
        {profile.student && (
          <div className="sm:col-span-2 lg:col-span-4">
            <p className="text-xs text-muted-foreground">Estimated funding gap</p>
            <p className="text-sm font-semibold text-foreground">
              {formatINR(profile.student.fundingGap.gap)}{" "}
              <span className="font-normal text-muted-foreground">
                ({formatINR(profile.student.fundingGap.totalExpenses)} expenses −{" "}
                {formatINR(profile.student.fundingGap.totalFunding)} funding)
              </span>
            </p>
          </div>
        )}
      </section>

      <section className="surface-card p-5 sm:p-6">
        <h2 className="text-base font-semibold text-foreground">EMI estimates on these cards</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Real interest rates are not available for most options here. To see an EMI estimate, enter
          an illustrative annual rate (for example one quoted by your bank). It is used only for
          illustration and is never presented as an offer.
        </p>
        <div className="mt-4 max-w-xs">
          <MoneyField
            name="illustrativeRate"
            label="Illustrative annual interest rate"
            value={s.illustrativeRate}
            onChange={aies.setIllustrativeRate}
            error={rateInvalid ? "Enter a rate between 0 and 100." : undefined}
            suffix="% p.a."
            placeholder="e.g. 10"
          />
        </div>
      </section>

      <ModelIndication model={model} />

      {engine.recommendations.length > 0 ? (
        <div className="space-y-5">
          {engine.recommendations.map((rec, i) => (
            <LoanCard
              key={rec.option.id}
              rec={rec}
              rank={i + 1}
              profile={profile}
              illustrativeRate={illustrativeRate}
            />
          ))}
        </div>
      ) : (
        <section className="surface-card space-y-3 p-6" role="status">
          <h2 className="text-base font-semibold text-foreground">
            No suitable match found with the information provided
          </h2>
          <p className="text-sm text-muted-foreground">
            This does not mean you cannot get a loan. It only means none of the options in this
            prototype's catalogue matched. You could:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-foreground/85">
            <li>
              Check the loan purpose, requested amount and other details for mistakes, then run the
              analysis again.
            </li>
            {profile.role === "student" && (
              <li>
                Look for scholarships and other financial aid, and ask your institution about
                education-loan tie-ups.
              </li>
            )}
            <li>Ask a bank or lender directly about products for your situation.</li>
          </ul>
          <Button variant="outline" onClick={() => aies.goTo("details")}>
            Edit my details
          </Button>
        </section>
      )}

      {engine.excluded.length > 0 && (
        <section className="surface-card p-5 sm:p-6">
          <button
            type="button"
            className="flex w-full items-center justify-between text-left text-sm font-semibold text-foreground"
            aria-expanded={showExcluded}
            onClick={() => setShowExcluded((v) => !v)}
          >
            Options that did not match ({engine.excluded.length})
            <span className="text-xs font-normal text-muted-foreground">
              {showExcluded ? "Hide" : "Show"}
            </span>
          </button>
          {showExcluded && (
            <ul className="mt-4 space-y-3 text-sm">
              {engine.excluded.map((x) => (
                <li key={x.option.id} className="rounded-xl border border-border p-3.5">
                  <p className="font-medium text-foreground">
                    {x.option.name}
                    {x.option.dataStatus === "sample" && (
                      <span className="ml-2 text-xs text-amber-700">(demo data)</span>
                    )}
                  </p>
                  <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                    {x.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <EmiCalculator
        key={`${profile.requestedAmount}-${profile.tenureMonths}`}
        heading="Try your own EMI numbers"
        initialPrincipal={String(profile.requestedAmount)}
        initialTenure={String(profile.tenureMonths)}
        initialUnit="months"
        initialRate={illustrativeRate !== null ? String(illustrativeRate) : ""}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="lg" className="h-12" onClick={() => aies.goTo("details")}>
          Edit my details
        </Button>
        <Button size="lg" className="h-12 gap-2 px-6" onClick={() => aies.reset()}>
          <RotateCcw className="size-4" aria-hidden="true" /> Start over / try another role
        </Button>
      </div>
    </div>
  );
}
