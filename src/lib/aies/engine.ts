/**
 * Rules-based loan recommendation engine (Component 1).
 *
 * Independent of the Random Forest model and of any network call: it works from the applicant
 * profile and the structured catalogue only, so recommendations are still produced when the
 * model API is unavailable. Nothing here invents rates, limits or approval outcomes.
 */
import { LOAN_CATALOGUE } from "./catalogue.ts";
import { calculateEmi } from "./emi.ts";
import { formatINR } from "./format.ts";
import type {
  ApplicantProfile,
  CatalogueRule,
  EmiResult,
  EngineResult,
  ExcludedOption,
  FitLabel,
  LoanOption,
  Recommendation,
  RuleKey,
  RuleOutcome,
  RuleStatus,
} from "./types.ts";

type Evaluator = (p: ApplicantProfile, o: LoanOption) => { status: RuleStatus; detail: string };

const NA = { status: "not_applicable" as const, detail: "Not applicable" };

const BUSINESS_LABEL: Record<string, string> = {
  retail_trade: "shop / retail or trading",
  manufacturing: "small manufacturing or processing",
  services: "service business",
  professional: "independent professional",
  transport: "transport operator",
  allied_agri: "allied agricultural activity",
  crop_cultivation: "crop cultivation",
  other: "other business",
};

const EVALUATORS: Record<RuleKey, Evaluator> = {
  admission_confirmed: (p) => {
    if (!p.student) return NA;
    switch (p.student.admissionStatus) {
      case "confirmed":
        return { status: "met", detail: "Your admission is confirmed." };
      case "applied":
        return {
          status: "unknown",
          detail: "Your admission result is pending – confirm eligibility once you receive it.",
        };
      default:
        return { status: "not_met", detail: "You have not applied for admission yet." };
    }
  },
  study_in_india: (p) => {
    if (!p.student) return NA;
    return p.student.studyDestination === "india"
      ? { status: "met", detail: "You plan to study in India." }
      : { status: "not_met", detail: "Your study destination is outside India." };
  },
  institution_in_designated_list: (p) =>
    p.student
      ? {
          status: "unknown",
          detail:
            "Your institution must be checked against the official list of designated institutions.",
        }
      : NA,
  funding_gap_positive: (p) => {
    if (!p.student) return NA;
    const g = p.student.fundingGap;
    return g.gap > 0
      ? { status: "met", detail: `Estimated funding gap of ${formatINR(g.gap)}.` }
      : { status: "not_met", detail: "Your listed funding already covers the estimated expenses." };
  },
  requested_within_gap: (p) => {
    if (!p.student) return NA;
    const g = p.student.fundingGap;
    if (g.gap <= 0) return NA;
    return p.requestedAmount <= g.gap
      ? {
          status: "met",
          detail: `Requested ${formatINR(p.requestedAmount)} is within the funding gap.`,
        }
      : {
          status: "not_met",
          detail: `Requested ${formatINR(p.requestedAmount)} is more than the estimated funding gap of ${formatINR(g.gap)}.`,
        };
  },
  co_applicant_info: (p) => {
    if (!p.student) return NA;
    return p.student.hasCoApplicant
      ? { status: "met", detail: "Co-applicant details were provided." }
      : {
          status: "unknown",
          detail:
            "No co-applicant added – some education loans may ask for one, so confirm with the lender.",
        };
  },
  study_destination_supported: (p) => {
    if (!p.student) return NA;
    return p.student.studyDestination === "india"
      ? { status: "met", detail: "Study in India is generally covered by education loan schemes." }
      : {
          status: "unknown",
          detail:
            "Schemes differ on studying abroad – check that your course and country are covered.",
        };
  },
  income_provided: (p) => {
    if (p.role === "student") return NA;
    return p.monthlyIncome !== null && p.monthlyIncome > 0
      ? { status: "met", detail: `Monthly income provided (${formatINR(p.monthlyIncome)}).` }
      : { status: "unknown", detail: "Income details are missing." };
  },
  obligations_declared: (p) => {
    if (p.role === "student") return NA;
    return p.monthlyObligations !== null
      ? { status: "met", detail: "Existing monthly obligations were declared." }
      : { status: "unknown", detail: "Existing obligations were not declared." };
  },
  employment_type_provided: (p) =>
    p.salaried ? { status: "met", detail: "Employment type was provided." } : NA,
  business_non_farm: (p) => {
    if (!p.selfEmployed) return NA;
    const t = p.selfEmployed.businessType;
    if (t === "crop_cultivation") {
      return {
        status: "not_met",
        detail:
          "Crop cultivation is generally financed under agricultural lending rather than this scheme.",
      };
    }
    if (t === "allied_agri") {
      return {
        status: "unknown",
        detail: "Allied agricultural activities may or may not qualify – confirm with the lender.",
      };
    }
    return {
      status: "met",
      detail: `Your business type (${BUSINESS_LABEL[t] ?? t}) is a non-farm activity.`,
    };
  },
  non_corporate_micro_unit: (p) =>
    p.selfEmployed
      ? {
          status: "unknown",
          detail:
            "Your business structure and size must be verified as a non-corporate micro or small enterprise.",
        }
      : NA,
  business_track_record: (p) => {
    if (!p.selfEmployed) return NA;
    return p.selfEmployed.operatingYears > 0
      ? {
          status: "met",
          detail: `Operating history provided (${p.selfEmployed.operatingYears} years). Lender minimums are not verified.`,
        }
      : {
          status: "unknown",
          detail:
            "The business is just starting – lenders may ask for extra supporting information.",
        };
  },
  amount_within_limit: (p, o) => {
    const max = o.amount?.max ?? null;
    if (max === null) return NA;
    return p.requestedAmount <= max
      ? {
          status: "met",
          detail: `Requested amount is within the published ceiling of ${formatINR(max)}.`,
        }
      : {
          status: "not_met",
          detail: `Requested amount is above the published ceiling of ${formatINR(max)}.`,
        };
  },
  prior_repayment_for_high_amounts: (p) =>
    p.requestedAmount > 1_000_000
      ? {
          status: "unknown",
          detail:
            "Amounts above ₹10 lakh fall in a higher tier that is reported to need earlier successful repayment – confirm with the lender.",
        }
      : NA,
};

export function evaluateRules(profile: ApplicantProfile, option: LoanOption): RuleOutcome[] {
  return option.rules.map((rule: CatalogueRule) => {
    const out = EVALUATORS[rule.key](profile, option);
    return { rule, status: out.status, detail: out.detail };
  });
}

function scoreOf(outcomes: RuleOutcome[]): number {
  const applicable = outcomes.filter((o) => o.status !== "not_applicable");
  if (applicable.length === 0) return 50;
  const total = applicable.reduce((s, o) => s + o.rule.weight, 0);
  const got = applicable.reduce(
    (s, o) => s + o.rule.weight * (o.status === "met" ? 1 : o.status === "unknown" ? 0.5 : 0),
    0,
  );
  return Math.round((got / total) * 100);
}

function fitFor(score: number, outcomes: RuleOutcome[]): FitLabel {
  const anyUnknown = outcomes.some((o) => o.status === "unknown");
  if (score >= 80 && !anyUnknown) return "Strong match";
  if (score >= 60) return "Good match";
  return "Partial match";
}

function confirmList(option: LoanOption): string[] {
  const items: string[] = [];
  if (option.dataStatus === "sample") {
    items.push("This is demonstration data, not a real offer or lender product.");
  }
  if (!option.interestRate) items.push("Interest rate: not verified – confirm with the lender.");
  if (!option.amount) items.push("Loan amount limits: not verified – confirm with the lender.");
  else if (option.amount.min === null || option.amount.max === null) {
    items.push(
      "Only part of the amount range is verified – confirm the full range with the lender.",
    );
  }
  if (!option.tenureMonths)
    items.push("Repayment tenure options: not verified – confirm with the lender.");
  if (!option.documentsVerified) items.push("Required documents: confirm with the lender.");
  items.push("Final eligibility and any approval are decided by the lender, not by this tool.");
  return items;
}

/** Ranks catalogue options for a profile. Pure and deterministic. */
export function recommend(
  profile: ApplicantProfile,
  catalogue: LoanOption[] = LOAN_CATALOGUE,
): EngineResult {
  const recommendations: Recommendation[] = [];
  const excluded: ExcludedOption[] = [];

  const forRole = catalogue.filter((o) => o.roles.includes(profile.role));
  for (const option of forRole) {
    if (!option.purposes.includes(profile.purpose)) {
      excluded.push({
        option,
        reasons: ["This option does not cover your selected loan purpose."],
      });
      continue;
    }
    const outcomes = evaluateRules(profile, option);
    const hardFails = outcomes.filter((o) => o.rule.hard && o.status === "not_met");
    if (hardFails.length > 0) {
      excluded.push({ option, reasons: hardFails.map((o) => o.detail) });
      continue;
    }
    const score = scoreOf(outcomes);
    recommendations.push({
      option,
      score,
      fit: fitFor(score, outcomes),
      matches: outcomes
        .filter((o) => o.status === "met")
        .map((o) => `${o.rule.label} – ${o.detail}`),
      unverified: outcomes
        .filter((o) => o.status === "unknown")
        .map((o) => `${o.rule.label} – ${o.detail}`),
      concerns: outcomes.filter((o) => o.status === "not_met").map((o) => o.detail),
      confirmWithLender: confirmList(option),
    });
  }

  // Official references are listed before demonstration entries (whose placeholder criteria are
  // trivially easy to satisfy); within each group, the best criteria match comes first.
  recommendations.sort((a, b) => {
    if (a.option.dataStatus !== b.option.dataStatus) {
      return a.option.dataStatus === "official_reference" ? -1 : 1;
    }
    if (b.score !== a.score) return b.score - a.score;
    return a.option.name.localeCompare(b.option.name);
  });

  return { recommendations, excluded, consideredCount: forRole.length };
}

/* ------------------------------ EMI per option ------------------------------ */

export type OptionEmi =
  | { basis: "verified_range"; low: EmiResult; high: EmiResult; minRate: number; maxRate: number }
  | { basis: "illustrative"; result: EmiResult; rate: number }
  | { basis: "principal_only"; result: EmiResult };

/**
 * EMI estimate for an option. Uses a verified rate range when the catalogue has one, otherwise
 * the applicant's own illustrative rate, otherwise a principal-only figure (0% interest) that is
 * labelled as excluding interest. No rate is ever invented.
 */
export function estimateOptionEmi(
  option: LoanOption,
  principal: number,
  months: number,
  illustrativeRatePercent: number | null,
): OptionEmi {
  if (option.interestRate) {
    const { min, max } = option.interestRate;
    return {
      basis: "verified_range",
      low: calculateEmi({ principal, annualRatePercent: min, months }),
      high: calculateEmi({ principal, annualRatePercent: max, months }),
      minRate: min,
      maxRate: max,
    };
  }
  if (illustrativeRatePercent !== null) {
    return {
      basis: "illustrative",
      rate: illustrativeRatePercent,
      result: calculateEmi({ principal, annualRatePercent: illustrativeRatePercent, months }),
    };
  }
  return {
    basis: "principal_only",
    result: calculateEmi({ principal, annualRatePercent: 0, months }),
  };
}

/**
 * Share of monthly income that existing obligations plus the estimated EMI would take.
 * Students use the co-applicant's income (if given). Informational only – lenders set their own limits.
 */
export function repaymentShare(
  profile: ApplicantProfile,
  emi: number,
): { ratio: number; basis: string } | null {
  if (profile.role === "student") {
    const s = profile.student;
    if (!s || s.coApplicantIncome === null || s.coApplicantIncome <= 0) return null;
    return {
      ratio: ((s.coApplicantObligations ?? 0) + emi) / s.coApplicantIncome,
      basis: "co-applicant's monthly income",
    };
  }
  if (profile.monthlyIncome === null || profile.monthlyIncome <= 0) return null;
  return {
    ratio: ((profile.monthlyObligations ?? 0) + emi) / profile.monthlyIncome,
    basis: "your monthly income",
  };
}
