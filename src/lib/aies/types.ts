/**
 * Shared types for AIES 2.0 (AI-Based Loan Recommendation System).
 * Pure type declarations only — safe to import anywhere.
 */

export type ApplicantRole = "student" | "salaried" | "self_employed";
export type FlowStep = "role" | "details" | "analysis" | "results";

export const ROLE_LABEL: Record<ApplicantRole, string> = {
  student: "Student",
  salaried: "Salaried Applicant",
  self_employed: "Self-employed Applicant",
};

/* ----------------------------- Form state ----------------------------- */
// All numeric inputs are kept as strings in forms (so partially typed values
// are preserved) and parsed with `parseAmount` when validated or analysed.

export interface CoApplicantForm {
  relationship: string;
  occupation: string;
  monthlyIncome: string;
  monthlyObligations: string;
}

export interface StudentForm {
  displayName: string;
  course: string;
  institution: string;
  institutionLocation: string;
  studyDestination: "india" | "abroad" | "";
  admissionStatus: "confirmed" | "applied" | "not_applied" | "";
  tuitionFees: string;
  otherExpenses: string;
  scholarship: string;
  familyContribution: string;
  otherFunding: string;
  requestedAmount: string;
  tenureYears: string;
  hasCoApplicant: boolean;
  coApplicant: CoApplicantForm;
}

export interface SalariedForm {
  employmentType: "government" | "public_sector" | "private" | "contract" | "other" | "";
  employerCategory: string;
  monthlyIncome: string;
  monthlyObligations: string;
  requestedAmount: string;
  tenureYears: string;
  loanPurpose: string;
}

export interface SelfEmployedForm {
  businessType:
    | "retail_trade"
    | "manufacturing"
    | "services"
    | "professional"
    | "transport"
    | "allied_agri"
    | "crop_cultivation"
    | "other"
    | "";
  operatingYears: string;
  incomeAmount: string;
  incomePeriod: "monthly" | "annual";
  monthlyObligations: string;
  requestedAmount: string;
  tenureYears: string;
  loanPurpose: string;
}

/** Optional extra inputs used ONLY by the existing Random Forest model check. */
export interface ModelExtras {
  gender: "Male" | "Female" | "";
  married: "Yes" | "No" | "";
  dependents: "0" | "1" | "2" | "3+" | "";
  education: "Graduate" | "Not Graduate" | "";
  creditHistory: "1" | "0" | "";
  propertyArea: "Urban" | "Semiurban" | "Rural" | "";
}

export type FormErrors = Record<string, string>;

/* ---------------------------- Normalised profile ---------------------------- */

export interface FundingGap {
  totalExpenses: number;
  totalFunding: number;
  /** Expenses − funding, may be negative. */
  rawGap: number;
  /** Amount still needed (never negative). */
  gap: number;
  /** Funding in excess of expenses (never negative). */
  surplus: number;
}

export interface ApplicantProfile {
  role: ApplicantRole;
  purpose: string;
  requestedAmount: number;
  tenureMonths: number;
  /** Applicant's own monthly income, or null when not applicable / not given. */
  monthlyIncome: number | null;
  monthlyObligations: number | null;
  student: {
    studyDestination: "india" | "abroad";
    admissionStatus: "confirmed" | "applied" | "not_applied";
    fundingGap: FundingGap;
    hasCoApplicant: boolean;
    coApplicantIncome: number | null;
    coApplicantObligations: number | null;
  } | null;
  salaried: { employmentType: string } | null;
  selfEmployed: { businessType: string; operatingYears: number } | null;
}

/* ------------------------------- Catalogue ------------------------------- */

export type LoanCategory = "education" | "personal" | "home" | "vehicle" | "business";

/**
 * "official_reference": name, official link and purpose were checked against an
 *   official / government source on `lastVerified`. Only fields marked verified in
 *   the entry (e.g. `amount`) are presented as facts; everything else stays null.
 * "sample": clearly labelled DEMONSTRATION data. Not a real product or offer.
 */
export type DataStatus = "official_reference" | "sample";

export type RuleKey =
  | "admission_confirmed"
  | "study_in_india"
  | "institution_in_designated_list"
  | "funding_gap_positive"
  | "requested_within_gap"
  | "co_applicant_info"
  | "study_destination_supported"
  | "income_provided"
  | "obligations_declared"
  | "employment_type_provided"
  | "business_non_farm"
  | "non_corporate_micro_unit"
  | "business_track_record"
  | "amount_within_limit"
  | "prior_repayment_for_high_amounts";

export interface CatalogueRule {
  key: RuleKey;
  /** The published (or, for samples, demonstration) criterion in plain words. */
  label: string;
  /** Relative importance when scoring (1 = low, 3 = high). */
  weight: number;
  /** If the applicant clearly fails this rule the option is not recommended. */
  hard: boolean;
}

export interface LoanOption {
  id: string;
  name: string;
  category: LoanCategory;
  roles: ApplicantRole[];
  purposes: string[];
  description: string;
  provider: string;
  dataStatus: DataStatus;
  rules: CatalogueRule[];
  /** Verified limits only; null when not verified. Values in rupees. */
  amount: { min: number | null; max: number | null } | null;
  /** Verified annual interest-rate range in %, or null when not verified. */
  interestRate: { min: number; max: number } | null;
  /** Verified tenure range in months, or null. */
  tenureMonths: { min: number; max: number } | null;
  documents: string[];
  documentsVerified: boolean;
  nextSteps: string[];
  officialUrl: string | null;
  source: { name: string; url: string | null };
  /** ISO date (YYYY-MM-DD) or null for sample entries. */
  lastVerified: string | null;
  /** Extra notes shown on the card (never presented as guaranteed terms). */
  notes: string[];
}

/* ------------------------------- Engine output ------------------------------- */

export type RuleStatus = "met" | "unknown" | "not_met" | "not_applicable";

export interface RuleOutcome {
  rule: CatalogueRule;
  status: RuleStatus;
  detail: string;
}

export type FitLabel = "Strong match" | "Good match" | "Partial match";

export interface Recommendation {
  option: LoanOption;
  /** 0–100 */
  score: number;
  fit: FitLabel;
  matches: string[];
  unverified: string[];
  concerns: string[];
  confirmWithLender: string[];
}

export interface ExcludedOption {
  option: LoanOption;
  reasons: string[];
}

export interface EngineResult {
  recommendations: Recommendation[];
  excluded: ExcludedOption[];
  consideredCount: number;
}

export interface EmiResultOk {
  ok: true;
  emi: number;
  totalRepayment: number;
  totalInterest: number;
  monthlyRate: number;
  months: number;
}
export interface EmiResultErr {
  ok: false;
  error: string;
}
export type EmiResult = EmiResultOk | EmiResultErr;

/* ------------------------------- Model check ------------------------------- */

export type ModelCheckState =
  | { status: "not_applicable"; reason: string }
  | { status: "skipped"; reason: string }
  | { status: "not_configured"; reason: string }
  | { status: "success"; prediction: "Y" | "N"; confidence: number | null }
  | { status: "timeout"; reason: string }
  | { status: "unavailable"; reason: string }
  | { status: "invalid_response"; reason: string };

export interface AnalysisResult {
  profile: ApplicantProfile;
  engine: EngineResult;
  model: ModelCheckState;
  completedAt: number;
}
