import { Calculator } from "lucide-react";
import { useMemo, useState } from "react";

import { calculateEmi } from "@/lib/aies/emi";
import { formatINR, parseAmount } from "@/lib/aies/format";

import { MoneyField, SelectField } from "./fields";

export function EmiCalculator({
  initialPrincipal = "",
  initialTenure = "",
  initialUnit = "years",
  initialRate = "",
  heading = "EMI calculator",
}: {
  initialPrincipal?: string;
  initialTenure?: string;
  initialUnit?: "years" | "months";
  initialRate?: string;
  heading?: string;
}) {
  const [principal, setPrincipal] = useState(initialPrincipal);
  const [rate, setRate] = useState(initialRate);
  const [tenure, setTenure] = useState(initialTenure);
  const [unit, setUnit] = useState<"years" | "months">(initialUnit);

  const anyInput = principal.trim() !== "" || rate.trim() !== "" || tenure.trim() !== "";

  const outcome = useMemo(() => {
    const errors: Record<string, string> = {};
    const p = parseAmount(principal);
    const r = parseAmount(rate);
    const t = parseAmount(tenure);
    if (principal.trim() === "") errors["principal"] = "Enter the loan amount.";
    else if (p === null || p <= 0)
      errors["principal"] = "Loan amount must be a number greater than 0.";
    if (rate.trim() === "")
      errors["rate"] = "Enter an annual interest rate (use 0 for interest-free).";
    else if (r === null || r < 0 || r > 100) errors["rate"] = "Rate must be between 0 and 100.";
    if (tenure.trim() === "") errors["tenure"] = "Enter the repayment tenure.";
    else if (t === null || t <= 0) errors["tenure"] = "Tenure must be greater than 0.";
    else if (unit === "months" && !Number.isInteger(t))
      errors["tenure"] = "Months must be a whole number.";

    if (Object.keys(errors).length > 0 || p === null || r === null || t === null) {
      return { errors, result: null };
    }
    const months = unit === "years" ? Math.round(t * 12) : t;
    const result = calculateEmi({ principal: p, annualRatePercent: r, months });
    if (!result.ok) return { errors: { tenure: result.error }, result: null };
    return { errors, result };
  }, [principal, rate, tenure, unit]);

  const show = anyInput ? outcome.errors : {};
  const res = outcome.result;
  const interestShare = res
    ? Math.min(100, Math.max(0, (res.totalInterest / res.totalRepayment) * 100))
    : 0;

  return (
    <section aria-labelledby="emi-heading" className="surface-card p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
          <Calculator className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id="emi-heading" className="text-lg font-semibold text-foreground">
            {heading}
          </h2>
          <p className="text-xs text-muted-foreground">
            Reducing-balance EMI = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1)
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <MoneyField
          name="emi.principal"
          label="Loan amount (principal)"
          value={principal}
          onChange={setPrincipal}
          error={show["principal"]}
          required
        />
        <MoneyField
          name="emi.rate"
          label="Annual interest rate"
          value={rate}
          onChange={setRate}
          error={show["rate"]}
          suffix="% p.a."
          required
          placeholder="e.g. 10"
          hint="Use the rate quoted by your lender. Not an offer."
        />
        <MoneyField
          name="emi.tenure"
          label="Repayment tenure"
          value={tenure}
          onChange={setTenure}
          error={show["tenure"]}
          suffix={unit}
          required
          placeholder={unit === "years" ? "e.g. 5" : "e.g. 60"}
        />
        <SelectField
          name="emi.unit"
          label="Tenure unit"
          value={unit}
          onChange={(v) => setUnit(v === "months" ? "months" : "years")}
          options={[
            { value: "years", label: "Years" },
            { value: "months", label: "Months" },
          ]}
          required
        />
      </div>

      <div className="mt-6" aria-live="polite">
        {res ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-secondary/60 p-4">
                <p className="text-xs text-muted-foreground">Estimated monthly EMI</p>
                <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
                  {formatINR(res.emi)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-secondary/60 p-4">
                <p className="text-xs text-muted-foreground">Total repayment</p>
                <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
                  {formatINR(res.totalRepayment)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-secondary/60 p-4">
                <p className="text-xs text-muted-foreground">Total interest</p>
                <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
                  {formatINR(res.totalInterest)}
                </p>
              </div>
            </div>
            <div>
              <div
                className="flex h-3 overflow-hidden rounded-full bg-secondary"
                role="img"
                aria-label={`Of the total repayment, ${(100 - interestShare).toFixed(0)}% is principal and ${interestShare.toFixed(0)}% is interest`}
              >
                <div className="bg-teal-600" style={{ width: `${100 - interestShare}%` }} />
                <div className="bg-amber-400" style={{ width: `${interestShare}%` }} />
              </div>
              <p className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                <span>Principal {(100 - interestShare).toFixed(0)}%</span>
                <span>Interest {interestShare.toFixed(0)}%</span>
              </p>
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            Enter the loan amount, interest rate and tenure to see an estimate.
          </p>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          This is an estimate based on the standard reducing-balance formula, not a lender quote.
          Fees, taxes, moratorium periods and rate changes are not included.
        </p>
      </div>
    </section>
  );
}
