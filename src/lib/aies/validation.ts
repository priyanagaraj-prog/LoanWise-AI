import { parseAmount } from "./format.ts";
import { SALARIED_PURPOSES, SELF_EMPLOYED_PURPOSES } from "./options.ts";
import type {
  ApplicantRole,
  FormErrors,
  ModelExtras,
  SalariedForm,
  SelfEmployedForm,
  StudentForm,
} from "./types.ts";

export const LIMITS = {
  maxAmount: 1_000_000_000,
  maxMonthlyAmount: 100_000_000,
  minTenureYears: 1,
  maxTenureYears: 30,
  maxOperatingYears: 100,
} as const;

interface AmountRule {
  required?: boolean;
  /** Allow 0 (default true for optional money fields). */
  allowZero?: boolean;
  max?: number;
}

function checkAmount(
  errors: FormErrors,
  key: string,
  raw: string,
  label: string,
  rule: AmountRule = {},
): number | null {
  const { required = false, allowZero = true, max = LIMITS.maxAmount } = rule;
  if (raw.trim() === "") {
    if (required) errors[key] = `Enter ${label}.`;
    return null;
  }
  const n = parseAmount(raw);
  if (n === null) {
    errors[key] = `${capitalise(label)} must be a valid number.`;
    return null;
  }
  if (n < 0) {
    errors[key] = `${capitalise(label)} cannot be negative.`;
    return null;
  }
  if (n === 0 && !allowZero) {
    errors[key] = `${capitalise(label)} must be greater than 0.`;
    return null;
  }
  if (n > max) {
    errors[key] = `${capitalise(label)} looks too large. Please re-check it.`;
    return null;
  }
  return n;
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function checkText(
  errors: FormErrors,
  key: string,
  raw: string,
  label: string,
  opts: { required: boolean; min?: number; max?: number },
) {
  const v = raw.trim();
  if (v === "") {
    if (opts.required) errors[key] = `Enter ${label}.`;
    return;
  }
  if (opts.min !== undefined && v.length < opts.min) {
    errors[key] = `${capitalise(label)} must be at least ${opts.min} characters.`;
  } else if (opts.max !== undefined && v.length > opts.max) {
    errors[key] = `${capitalise(label)} must be at most ${opts.max} characters.`;
  }
}

function checkTenure(errors: FormErrors, key: string, raw: string) {
  if (raw.trim() === "") {
    errors[key] = "Enter the preferred repayment tenure in years.";
    return;
  }
  const n = parseAmount(raw);
  if (n === null || !Number.isInteger(n)) {
    errors[key] = "Tenure must be a whole number of years.";
    return;
  }
  if (n < LIMITS.minTenureYears || n > LIMITS.maxTenureYears) {
    errors[key] =
      `Tenure must be between ${LIMITS.minTenureYears} and ${LIMITS.maxTenureYears} years.`;
  }
}

/* -------------------------------- Student -------------------------------- */

export function validateStudent(f: StudentForm): FormErrors {
  const e: FormErrors = {};
  checkText(e, "displayName", f.displayName, "a display name", { required: false, max: 60 });
  checkText(e, "course", f.course, "the course or degree", { required: true, min: 2, max: 100 });
  checkText(e, "institution", f.institution, "the institution name", {
    required: true,
    min: 2,
    max: 120,
  });
  checkText(e, "institutionLocation", f.institutionLocation, "the institution location", {
    required: true,
    min: 2,
    max: 100,
  });
  if (!f.studyDestination) e["studyDestination"] = "Select where you will study.";
  if (!f.admissionStatus) e["admissionStatus"] = "Select your admission status.";

  const tuition = checkAmount(e, "tuitionFees", f.tuitionFees, "the tuition fees", {
    required: true,
  });
  const other = checkAmount(e, "otherExpenses", f.otherExpenses, "other education expenses");
  checkAmount(e, "scholarship", f.scholarship, "the scholarship or aid amount");
  checkAmount(e, "familyContribution", f.familyContribution, "the family contribution");
  checkAmount(e, "otherFunding", f.otherFunding, "other available funding");
  if (tuition !== null && !e["otherExpenses"] && tuition + (other ?? 0) <= 0) {
    e["tuitionFees"] = "Total education expenses must be greater than 0.";
  }

  checkAmount(e, "requestedAmount", f.requestedAmount, "the requested loan amount", {
    required: true,
    allowZero: false,
  });
  checkTenure(e, "tenureYears", f.tenureYears);

  if (f.hasCoApplicant) {
    const c = f.coApplicant;
    checkText(e, "coApplicant.relationship", c.relationship, "the relationship to the student", {
      required: true,
      max: 60,
    });
    checkText(e, "coApplicant.occupation", c.occupation, "the co-applicant's occupation", {
      required: true,
      max: 80,
    });
    checkAmount(
      e,
      "coApplicant.monthlyIncome",
      c.monthlyIncome,
      "the co-applicant's monthly income",
      {
        required: true,
        max: LIMITS.maxMonthlyAmount,
      },
    );
    checkAmount(
      e,
      "coApplicant.monthlyObligations",
      c.monthlyObligations,
      "the co-applicant's monthly obligations",
      { max: LIMITS.maxMonthlyAmount },
    );
  }
  return e;
}

/** Non-blocking hints shown next to the student form. */
export function studentWarnings(f: StudentForm): string[] {
  const w: string[] = [];
  const tuition = parseAmount(f.tuitionFees) ?? 0;
  const other = parseAmount(f.otherExpenses) ?? 0;
  const funding =
    (parseAmount(f.scholarship) ?? 0) +
    (parseAmount(f.familyContribution) ?? 0) +
    (parseAmount(f.otherFunding) ?? 0);
  const gap = tuition + other - funding;
  const requested = parseAmount(f.requestedAmount);
  if (tuition + other > 0 && gap <= 0) {
    w.push("Your listed funding already covers the estimated expenses, so no funding gap remains.");
  } else if (requested !== null && requested > gap && gap > 0) {
    w.push("The requested loan is higher than the estimated funding gap.");
  }
  return w;
}

/* ------------------------------- Salaried ------------------------------- */

export function validateSalaried(f: SalariedForm): FormErrors {
  const e: FormErrors = {};
  if (!f.employmentType) e["employmentType"] = "Select your employment type.";
  checkText(e, "employerCategory", f.employerCategory, "the employer category", {
    required: false,
    max: 60,
  });
  checkAmount(e, "monthlyIncome", f.monthlyIncome, "your monthly income", {
    required: true,
    allowZero: false,
    max: LIMITS.maxMonthlyAmount,
  });
  checkAmount(
    e,
    "monthlyObligations",
    f.monthlyObligations,
    "your existing monthly obligations (enter 0 if none)",
    {
      required: true,
      max: LIMITS.maxMonthlyAmount,
    },
  );
  checkAmount(e, "requestedAmount", f.requestedAmount, "the requested loan amount", {
    required: true,
    allowZero: false,
  });
  checkTenure(e, "tenureYears", f.tenureYears);
  if (!f.loanPurpose) e["loanPurpose"] = "Select the loan purpose.";
  else if (!SALARIED_PURPOSES.some((p) => p.value === f.loanPurpose)) {
    e["loanPurpose"] = "Select a valid loan purpose.";
  }
  return e;
}

/* ----------------------------- Self-employed ----------------------------- */

export function validateSelfEmployed(f: SelfEmployedForm): FormErrors {
  const e: FormErrors = {};
  if (!f.businessType) e["businessType"] = "Select your business type.";

  if (f.operatingYears.trim() === "") {
    e["operatingYears"] = "Enter how long the business has been operating (0 if just starting).";
  } else {
    const n = parseAmount(f.operatingYears);
    if (n === null) e["operatingYears"] = "Operating duration must be a valid number of years.";
    else if (n < 0) e["operatingYears"] = "Operating duration cannot be negative.";
    else if (n > LIMITS.maxOperatingYears)
      e["operatingYears"] = "Operating duration looks too large.";
  }

  checkAmount(e, "incomeAmount", f.incomeAmount, "your approximate business income", {
    required: true,
    allowZero: false,
    max: LIMITS.maxAmount,
  });
  checkAmount(
    e,
    "monthlyObligations",
    f.monthlyObligations,
    "your existing monthly obligations (enter 0 if none)",
    {
      required: true,
      max: LIMITS.maxMonthlyAmount,
    },
  );
  checkAmount(e, "requestedAmount", f.requestedAmount, "the requested loan amount", {
    required: true,
    allowZero: false,
  });
  checkTenure(e, "tenureYears", f.tenureYears);
  if (!f.loanPurpose) e["loanPurpose"] = "Select the loan purpose.";
  else if (!SELF_EMPLOYED_PURPOSES.some((p) => p.value === f.loanPurpose)) {
    e["loanPurpose"] = "Select a valid loan purpose.";
  }
  return e;
}

/* ------------------------------ Model extras ------------------------------ */

export function validateModelExtras(x: ModelExtras): FormErrors {
  const e: FormErrors = {};
  if (!x.gender) e["model.gender"] = "Select gender.";
  if (!x.married) e["model.married"] = "Select marital status.";
  if (!x.dependents) e["model.dependents"] = "Select number of dependents.";
  if (!x.education) e["model.education"] = "Select education.";
  if (!x.creditHistory) e["model.creditHistory"] = "Select credit history.";
  if (!x.propertyArea) e["model.propertyArea"] = "Select property area.";
  return e;
}

export function hasErrors(e: FormErrors): boolean {
  return Object.keys(e).length > 0;
}

export function isRoleWithModelCheck(role: ApplicantRole): boolean {
  return role === "salaried" || role === "self_employed";
}
