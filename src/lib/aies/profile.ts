import { calculateFundingGap } from "./emi.ts";
import { parseAmount } from "./format.ts";
import type {
  ApplicantProfile,
  ApplicantRole,
  SalariedForm,
  SelfEmployedForm,
  StudentForm,
} from "./types.ts";

/** Converts a (validated) form into the normalised profile used by the engine. Returns null if invalid. */
export function buildStudentProfile(f: StudentForm): ApplicantProfile | null {
  const requested = parseAmount(f.requestedAmount);
  const years = parseAmount(f.tenureYears);
  const tuition = parseAmount(f.tuitionFees);
  if (requested === null || years === null || tuition === null) return null;
  if (!f.studyDestination || !f.admissionStatus) return null;

  const gap = calculateFundingGap({
    tuitionFees: tuition,
    otherExpenses: parseAmount(f.otherExpenses) ?? 0,
    scholarship: parseAmount(f.scholarship) ?? 0,
    familyContribution: parseAmount(f.familyContribution) ?? 0,
    otherFunding: parseAmount(f.otherFunding) ?? 0,
  });
  return {
    role: "student",
    purpose: "education",
    requestedAmount: requested,
    tenureMonths: Math.round(years * 12),
    monthlyIncome: null, // students are not required to have personal income
    monthlyObligations: null,
    student: {
      studyDestination: f.studyDestination,
      admissionStatus: f.admissionStatus,
      fundingGap: gap,
      hasCoApplicant: f.hasCoApplicant,
      coApplicantIncome: f.hasCoApplicant ? parseAmount(f.coApplicant.monthlyIncome) : null,
      coApplicantObligations: f.hasCoApplicant
        ? parseAmount(f.coApplicant.monthlyObligations)
        : null,
    },
    salaried: null,
    selfEmployed: null,
  };
}

export function buildSalariedProfile(f: SalariedForm): ApplicantProfile | null {
  const requested = parseAmount(f.requestedAmount);
  const years = parseAmount(f.tenureYears);
  const income = parseAmount(f.monthlyIncome);
  const obligations = parseAmount(f.monthlyObligations);
  if (requested === null || years === null || income === null || obligations === null) return null;
  if (!f.employmentType || !f.loanPurpose) return null;
  return {
    role: "salaried",
    purpose: f.loanPurpose,
    requestedAmount: requested,
    tenureMonths: Math.round(years * 12),
    monthlyIncome: income,
    monthlyObligations: obligations,
    student: null,
    salaried: { employmentType: f.employmentType },
    selfEmployed: null,
  };
}

export function buildSelfEmployedProfile(f: SelfEmployedForm): ApplicantProfile | null {
  const requested = parseAmount(f.requestedAmount);
  const years = parseAmount(f.tenureYears);
  const income = parseAmount(f.incomeAmount);
  const obligations = parseAmount(f.monthlyObligations);
  const operating = parseAmount(f.operatingYears);
  if (
    requested === null ||
    years === null ||
    income === null ||
    obligations === null ||
    operating === null
  ) {
    return null;
  }
  if (!f.businessType || !f.loanPurpose) return null;
  return {
    role: "self_employed",
    purpose: f.loanPurpose,
    requestedAmount: requested,
    tenureMonths: Math.round(years * 12),
    monthlyIncome: f.incomePeriod === "annual" ? income / 12 : income,
    monthlyObligations: obligations,
    student: null,
    salaried: null,
    selfEmployed: { businessType: f.businessType, operatingYears: operating },
  };
}

export function buildProfile(
  role: ApplicantRole,
  forms: { student: StudentForm; salaried: SalariedForm; selfEmployed: SelfEmployedForm },
): ApplicantProfile | null {
  if (role === "student") return buildStudentProfile(forms.student);
  if (role === "salaried") return buildSalariedProfile(forms.salaried);
  return buildSelfEmployedProfile(forms.selfEmployed);
}
