import type { ModelExtras, SalariedForm, SelfEmployedForm, StudentForm } from "./types.ts";

/**
 * Demonstration inputs for the college presentation ("Fill demo details" buttons).
 * They are made-up example values, not real people or real financial data.
 */
export const DEMO_STUDENT: StudentForm = {
  displayName: "Demo Student",
  course: "B.Tech Computer Science and Engineering",
  institution: "Sample Institute of Technology",
  institutionLocation: "Chennai, Tamil Nadu",
  studyDestination: "india",
  admissionStatus: "confirmed",
  tuitionFees: "600000",
  otherExpenses: "150000",
  scholarship: "100000",
  familyContribution: "150000",
  otherFunding: "50000",
  requestedAmount: "450000",
  tenureYears: "10",
  hasCoApplicant: true,
  coApplicant: {
    relationship: "Parent",
    occupation: "Government school teacher",
    monthlyIncome: "55000",
    monthlyObligations: "8000",
  },
};

export const DEMO_SALARIED: SalariedForm = {
  employmentType: "private",
  employerCategory: "IT services company",
  monthlyIncome: "65000",
  monthlyObligations: "7000",
  requestedAmount: "600000",
  tenureYears: "5",
  loanPurpose: "personal",
};

export const DEMO_SELF_EMPLOYED: SelfEmployedForm = {
  businessType: "retail_trade",
  operatingYears: "4",
  incomeAmount: "60000",
  incomePeriod: "monthly",
  monthlyObligations: "9000",
  requestedAmount: "500000",
  tenureYears: "5",
  loanPurpose: "working_capital",
};

export const DEMO_EXTRAS: ModelExtras = {
  gender: "Male",
  married: "Yes",
  dependents: "1",
  education: "Graduate",
  creditHistory: "1",
  propertyArea: "Urban",
};
