import type { EmiResult, FundingGap } from "./types.ts";

export const EMI_LIMITS = {
  maxPrincipal: 1_000_000_000, // ₹100 crore – a sanity limit for the prototype
  maxMonths: 600,
  maxAnnualRatePercent: 100,
} as const;

/**
 * Standard reducing-balance EMI:
 *   EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
 * with r = annual rate / 12 / 100 and n = number of monthly instalments.
 * A zero rate is handled separately (EMI = P / n).
 * This is an ESTIMATE, not a lender quote.
 */
export function calculateEmi(input: {
  principal: number;
  annualRatePercent: number;
  months: number;
}): EmiResult {
  const { principal, annualRatePercent, months } = input;
  if (!Number.isFinite(principal) || principal <= 0) {
    return { ok: false, error: "Enter a loan amount greater than 0." };
  }
  if (principal > EMI_LIMITS.maxPrincipal) {
    return { ok: false, error: "Loan amount is too large for this estimate." };
  }
  if (!Number.isFinite(months) || !Number.isInteger(months) || months < 1) {
    return { ok: false, error: "Tenure must be a whole number of months (at least 1)." };
  }
  if (months > EMI_LIMITS.maxMonths) {
    return { ok: false, error: `Tenure cannot exceed ${EMI_LIMITS.maxMonths} months.` };
  }
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < 0) {
    return { ok: false, error: "Interest rate cannot be negative." };
  }
  if (annualRatePercent > EMI_LIMITS.maxAnnualRatePercent) {
    return { ok: false, error: `Interest rate cannot exceed ${EMI_LIMITS.maxAnnualRatePercent}%.` };
  }

  const r = annualRatePercent / 12 / 100;
  let emi: number;
  if (r === 0) {
    emi = principal / months;
  } else {
    const growth = Math.pow(1 + r, months);
    emi = (principal * r * growth) / (growth - 1);
  }
  const totalRepayment = emi * months;
  return {
    ok: true,
    emi,
    totalRepayment,
    totalInterest: totalRepayment - principal,
    monthlyRate: r,
    months,
  };
}

/**
 * Funding Gap = Education Expenses − Scholarships − Family Contribution − Other Funding.
 * `gap` is clamped at 0 (never shown as an amount needed when funding covers the cost);
 * any excess is reported separately as `surplus`.
 */
export function calculateFundingGap(input: {
  tuitionFees: number;
  otherExpenses: number;
  scholarship: number;
  familyContribution: number;
  otherFunding: number;
}): FundingGap {
  const totalExpenses = input.tuitionFees + input.otherExpenses;
  const totalFunding = input.scholarship + input.familyContribution + input.otherFunding;
  const rawGap = totalExpenses - totalFunding;
  return {
    totalExpenses,
    totalFunding,
    rawGap,
    gap: Math.max(0, rawGap),
    surplus: Math.max(0, -rawGap),
  };
}
