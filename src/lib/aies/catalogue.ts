import type { LoanOption } from "./types.ts";

/**
 * Structured loan catalogue used by the recommendation engine.
 *
 * IMPORTANT – read before editing:
 *  - "official_reference" entries only state facts that were checked against an official or
 *    government source (see `source` and `lastVerified`). Terms that could not be verified
 *    (interest rate, tenure, documents, most limits) are deliberately `null` / empty and are
 *    shown in the UI as "needs confirmation from the lender".
 *  - "sample" entries are DEMONSTRATION data for the college prototype. They are NOT real
 *    products or offers and never contain invented rates or limits.
 *  - To add a verified product, add a new entry with its official URL, source and date.
 */

const SAMPLE_SOURCE = { name: "Demonstration data created for this prototype", url: null } as const;
const SAMPLE_NOTE =
  "Demonstration entry only – not a real lender product. Replace it with a verified product before real use.";

export const LOAN_CATALOGUE: LoanOption[] = [
  /* ------------------------------ Education ------------------------------ */
  {
    id: "pm-vidyalaxmi",
    name: "PM-Vidyalaxmi Scheme",
    category: "education",
    roles: ["student"],
    purposes: ["education"],
    description:
      "A central government scheme for collateral-free and guarantor-free education loans for students admitted on merit to designated Quality Higher Education Institutions in India, applied for through a unified portal.",
    provider: "Government of India – Department of Higher Education",
    dataStatus: "official_reference",
    rules: [
      {
        key: "study_in_india",
        label: "Study at a designated institution in India",
        weight: 3,
        hard: true,
      },
      {
        key: "admission_confirmed",
        label: "Admission secured on merit to an eligible institution",
        weight: 3,
        hard: true,
      },
      {
        key: "institution_in_designated_list",
        label: "Institution appears on the official list of designated institutions",
        weight: 3,
        hard: false,
      },
      {
        key: "funding_gap_positive",
        label: "A funding gap remains after other funding",
        weight: 2,
        hard: false,
      },
      {
        key: "requested_within_gap",
        label: "Requested loan is within the funding gap",
        weight: 1,
        hard: false,
      },
    ],
    amount: null,
    interestRate: null,
    tenureMonths: null,
    documents: [],
    documentsVerified: false,
    nextSteps: [
      "Check that your institution is on the official list of designated institutions.",
      "Register on the official PM-Vidyalaxmi portal and review the scheme guidelines.",
      "Compare the terms offered by participating banks on the portal before applying.",
    ],
    officialUrl: "https://pmvidyalaxmi.co.in",
    source: {
      name: "Department of Higher Education, Ministry of Education",
      url: "https://www.education.gov.in/en/node/261",
    },
    lastVerified: "2026-10-27",
    notes: [
      "Interest support under the scheme depends on family income and the official guidelines. Loan limits and rates are not stated here because published figures differ between sources – check the official portal.",
    ],
  },
  {
    id: "vidya-lakshmi-portal",
    name: "Vidya Lakshmi Portal – Bank Education Loan Schemes",
    category: "education",
    roles: ["student"],
    purposes: ["education"],
    description:
      "A government-supported portal where students can look up education loan schemes offered by participating banks and apply to them. Terms differ from bank to bank.",
    provider: "Participating banks (via a government-supported portal)",
    dataStatus: "official_reference",
    rules: [
      {
        key: "admission_confirmed",
        label: "Admission offer or confirmation",
        weight: 2,
        hard: false,
      },
      {
        key: "study_destination_supported",
        label: "Study destination covered by the bank scheme",
        weight: 1,
        hard: false,
      },
      {
        key: "funding_gap_positive",
        label: "A funding gap remains after other funding",
        weight: 2,
        hard: false,
      },
      {
        key: "requested_within_gap",
        label: "Requested loan is within the funding gap",
        weight: 1,
        hard: false,
      },
      { key: "co_applicant_info", label: "Co-applicant details available", weight: 1, hard: false },
    ],
    amount: null,
    interestRate: null,
    tenureMonths: null,
    documents: [],
    documentsVerified: false,
    nextSteps: [
      "Open the portal and compare the schemes of the participating banks.",
      "Shortlist schemes that cover your course and study destination.",
      "Apply to the bank scheme you prefer and keep your admission documents ready.",
    ],
    officialUrl: "https://www.vidyalakshmi.co.in",
    source: {
      name: "Portal referenced in Ministry of Education / institutional notices",
      url: "https://www.vidyalakshmi.co.in",
    },
    lastVerified: "2026-10-27",
    notes: ["Each bank sets its own rate, limit and co-applicant rules. None are stated here."],
  },
  {
    id: "sample-education-coapplicant",
    name: "Sample Education Loan with Co-applicant (Demo)",
    category: "education",
    roles: ["student"],
    purposes: ["education"],
    description:
      "A demonstration education loan that follows the common pattern of a student borrower with a co-applicant such as a parent or guardian.",
    provider: "Demonstration data",
    dataStatus: "sample",
    rules: [
      {
        key: "admission_confirmed",
        label: "Admission offer or confirmation",
        weight: 2,
        hard: false,
      },
      {
        key: "funding_gap_positive",
        label: "A funding gap remains after other funding",
        weight: 2,
        hard: false,
      },
      {
        key: "requested_within_gap",
        label: "Requested loan is within the funding gap",
        weight: 1,
        hard: false,
      },
      { key: "co_applicant_info", label: "Co-applicant details provided", weight: 2, hard: false },
      {
        key: "study_destination_supported",
        label: "Study destination covered",
        weight: 1,
        hard: false,
      },
    ],
    amount: null,
    interestRate: null,
    tenureMonths: null,
    documents: [],
    documentsVerified: false,
    nextSteps: ["Replace this demo entry with a verified lender product before real use."],
    officialUrl: null,
    source: SAMPLE_SOURCE,
    lastVerified: null,
    notes: [SAMPLE_NOTE],
  },

  /* ------------------------------ Self-employed ------------------------------ */
  {
    id: "pmmy",
    name: "Pradhan Mantri MUDRA Yojana (PMMY)",
    category: "business",
    roles: ["self_employed"],
    purposes: ["working_capital", "equipment", "business_expansion", "vehicle_commercial"],
    description:
      "A government scheme under which banks and other lending institutions provide collateral-free loans to non-corporate, non-farm micro and small enterprises.",
    provider: "MUDRA – lending through member banks and institutions",
    dataStatus: "official_reference",
    rules: [
      { key: "business_non_farm", label: "Non-farm business activity", weight: 3, hard: true },
      {
        key: "non_corporate_micro_unit",
        label: "Non-corporate micro or small enterprise",
        weight: 2,
        hard: false,
      },
      {
        key: "amount_within_limit",
        label: "Requested amount within the scheme ceiling",
        weight: 2,
        hard: true,
      },
      {
        key: "prior_repayment_for_high_amounts",
        label: "Higher-tier loans may need earlier successful repayment",
        weight: 1,
        hard: false,
      },
      { key: "income_provided", label: "Business income details provided", weight: 1, hard: false },
    ],
    amount: { min: null, max: 2_000_000 },
    interestRate: null,
    tenureMonths: null,
    documents: [],
    documentsVerified: false,
    nextSteps: [
      "Confirm your business type and size qualify as a non-corporate micro or small enterprise.",
      "Approach a participating bank or lending institution and ask about PMMY loans.",
      "Ask the lender which category (Shishu, Kishore, Tarun or Tarun Plus) fits your requested amount.",
    ],
    officialUrl: "https://www.mudra.org.in/",
    source: {
      name: "Press Information Bureau, Ministry of Finance (29 Oct 2024)",
      url: "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2024/oct/doc20241029426401.pdf",
    },
    lastVerified: "2026-10-27",
    notes: [
      "Published categories: Shishu (up to ₹50,000), Kishore (₹50,001–₹5 lakh), Tarun (₹5–10 lakh) and Tarun Plus (₹10–20 lakh).",
      "Interest rates, tenure and documents are set by the lending institution and are not stated here.",
    ],
  },
  {
    id: "sample-business-loan",
    name: "Sample Business Loan (Demo)",
    category: "business",
    roles: ["self_employed"],
    purposes: ["working_capital", "equipment", "business_expansion", "vehicle_commercial", "other"],
    description:
      "A demonstration business loan matched on the income, existing obligations and operating history you provide.",
    provider: "Demonstration data",
    dataStatus: "sample",
    rules: [
      { key: "income_provided", label: "Business income details provided", weight: 2, hard: false },
      {
        key: "obligations_declared",
        label: "Existing obligations declared",
        weight: 1,
        hard: false,
      },
      {
        key: "business_track_record",
        label: "Business operating history provided",
        weight: 2,
        hard: false,
      },
    ],
    amount: null,
    interestRate: null,
    tenureMonths: null,
    documents: [],
    documentsVerified: false,
    nextSteps: ["Replace this demo entry with a verified lender product before real use."],
    officialUrl: null,
    source: SAMPLE_SOURCE,
    lastVerified: null,
    notes: [SAMPLE_NOTE],
  },

  /* -------------------------------- Salaried -------------------------------- */
  {
    id: "sample-personal-loan",
    name: "Sample Personal Loan (Demo)",
    category: "personal",
    roles: ["salaried"],
    purposes: ["personal", "medical", "debt_consolidation", "home_renovation", "other"],
    description:
      "A demonstration personal loan matched on the regular income, employment type and existing obligations you provide.",
    provider: "Demonstration data",
    dataStatus: "sample",
    rules: [
      { key: "income_provided", label: "Regular monthly income provided", weight: 3, hard: false },
      {
        key: "obligations_declared",
        label: "Existing obligations declared",
        weight: 2,
        hard: false,
      },
      {
        key: "employment_type_provided",
        label: "Employment type provided",
        weight: 1,
        hard: false,
      },
    ],
    amount: null,
    interestRate: null,
    tenureMonths: null,
    documents: [],
    documentsVerified: false,
    nextSteps: ["Replace this demo entry with a verified lender product before real use."],
    officialUrl: null,
    source: SAMPLE_SOURCE,
    lastVerified: null,
    notes: [SAMPLE_NOTE],
  },
  {
    id: "sample-home-loan",
    name: "Sample Home Loan (Demo)",
    category: "home",
    roles: ["salaried"],
    purposes: ["home_purchase", "home_renovation"],
    description:
      "A demonstration home loan matched on the regular income, employment type and existing obligations you provide.",
    provider: "Demonstration data",
    dataStatus: "sample",
    rules: [
      { key: "income_provided", label: "Regular monthly income provided", weight: 3, hard: false },
      {
        key: "obligations_declared",
        label: "Existing obligations declared",
        weight: 2,
        hard: false,
      },
      {
        key: "employment_type_provided",
        label: "Employment type provided",
        weight: 1,
        hard: false,
      },
    ],
    amount: null,
    interestRate: null,
    tenureMonths: null,
    documents: [],
    documentsVerified: false,
    nextSteps: ["Replace this demo entry with a verified lender product before real use."],
    officialUrl: null,
    source: SAMPLE_SOURCE,
    lastVerified: null,
    notes: [SAMPLE_NOTE],
  },
  {
    id: "sample-vehicle-loan",
    name: "Sample Vehicle Loan (Demo)",
    category: "vehicle",
    roles: ["salaried", "self_employed"],
    purposes: ["vehicle", "vehicle_commercial"],
    description:
      "A demonstration vehicle loan matched on the income and existing obligations you provide.",
    provider: "Demonstration data",
    dataStatus: "sample",
    rules: [
      { key: "income_provided", label: "Regular income provided", weight: 3, hard: false },
      {
        key: "obligations_declared",
        label: "Existing obligations declared",
        weight: 2,
        hard: false,
      },
      {
        key: "employment_type_provided",
        label: "Employment type provided",
        weight: 1,
        hard: false,
      },
      {
        key: "business_track_record",
        label: "Business operating history provided",
        weight: 1,
        hard: false,
      },
    ],
    amount: null,
    interestRate: null,
    tenureMonths: null,
    documents: [],
    documentsVerified: false,
    nextSteps: ["Replace this demo entry with a verified lender product before real use."],
    officialUrl: null,
    source: SAMPLE_SOURCE,
    lastVerified: null,
    notes: [SAMPLE_NOTE],
  },
];
