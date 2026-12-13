/**
 * Maps AIES 2.0 applicant data onto the EXISTING Random Forest model contract
 * (`LoanApplicationInput`, unchanged). No new fields are ever sent to the model:
 * the 11 original features are filled from the profile and the optional extras.
 */
import type { LoanApplicationInput } from "../loan-model-api.ts";
import type { ApplicantProfile, ApplicantRole, ModelExtras } from "./types.ts";

export const STUDENT_MODEL_REASON =
  "The existing Random Forest model predicts general loan-approval outcomes from its trained features. It is not an education-loan eligibility model, so it is not used for students.";

export function modelCheckSupportedForRole(role: ApplicantRole): boolean {
  return role === "salaried" || role === "self_employed";
}

export function extrasComplete(x: ModelExtras): boolean {
  return Boolean(
    x.gender && x.married && x.dependents && x.education && x.creditHistory && x.propertyArea,
  );
}

/** Builds the 11-feature payload, or null when the profile/extras cannot supply every feature. */
export function buildModelInput(
  profile: ApplicantProfile,
  extras: ModelExtras,
): LoanApplicationInput | null {
  if (!modelCheckSupportedForRole(profile.role)) return null;
  if (!extrasComplete(extras)) return null;
  if (profile.monthlyIncome === null) return null;
  return {
    Gender: extras.gender,
    Married: extras.married,
    Dependents: extras.dependents,
    Education: extras.education,
    Self_Employed: profile.role === "self_employed" ? "Yes" : "No",
    ApplicantIncome: Math.round(profile.monthlyIncome),
    CoapplicantIncome: 0,
    // The trained model expects the loan amount in thousands of rupees.
    LoanAmount: Math.round((profile.requestedAmount / 1000) * 10) / 10,
    Loan_Amount_Term: profile.tenureMonths,
    Credit_History: Number(extras.creditHistory),
    Property_Area: extras.propertyArea,
  };
}
