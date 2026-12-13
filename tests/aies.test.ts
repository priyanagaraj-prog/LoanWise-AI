import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { calculateEmi, calculateFundingGap } from "../src/lib/aies/emi.ts";
import { estimateOptionEmi, recommend, repaymentShare } from "../src/lib/aies/engine.ts";
import { LOAN_CATALOGUE } from "../src/lib/aies/catalogue.ts";
import { formatINR, parseAmount } from "../src/lib/aies/format.ts";
import { runModelCheck, type ModelCheckDeps } from "../src/lib/aies/model-check.ts";
import { buildModelInput } from "../src/lib/aies/model-input.ts";
import {
  buildProfile,
  buildSalariedProfile,
  buildSelfEmployedProfile,
  buildStudentProfile,
} from "../src/lib/aies/profile.ts";
import {
  hasErrors,
  validateModelExtras,
  validateSalaried,
  validateSelfEmployed,
  validateStudent,
  studentWarnings,
} from "../src/lib/aies/validation.ts";
import type {
  ModelExtras,
  SalariedForm,
  SelfEmployedForm,
  StudentForm,
} from "../src/lib/aies/types.ts";

/* ------------------------------- fixtures ------------------------------- */
const studentForm = (over: Partial<StudentForm> = {}): StudentForm => ({
  displayName: "Asha",
  course: "B.Tech Computer Science",
  institution: "Sample Institute of Technology",
  institutionLocation: "Chennai",
  studyDestination: "india",
  admissionStatus: "confirmed",
  tuitionFees: "500000",
  otherExpenses: "100000",
  scholarship: "100000",
  familyContribution: "150000",
  otherFunding: "50000",
  requestedAmount: "250000",
  tenureYears: "10",
  hasCoApplicant: true,
  coApplicant: {
    relationship: "Parent",
    occupation: "Teacher",
    monthlyIncome: "60000",
    monthlyObligations: "10000",
  },
  ...over,
});
const salariedForm = (over: Partial<SalariedForm> = {}): SalariedForm => ({
  employmentType: "private",
  employerCategory: "IT services",
  monthlyIncome: "60000",
  monthlyObligations: "5000",
  requestedAmount: "500000",
  tenureYears: "5",
  loanPurpose: "personal",
  ...over,
});
const selfForm = (over: Partial<SelfEmployedForm> = {}): SelfEmployedForm => ({
  businessType: "retail_trade",
  operatingYears: "3",
  incomeAmount: "50000",
  incomePeriod: "monthly",
  monthlyObligations: "8000",
  requestedAmount: "500000",
  tenureYears: "5",
  loanPurpose: "working_capital",
  ...over,
});
const extras = (over: Partial<ModelExtras> = {}): ModelExtras => ({
  gender: "Male",
  married: "Yes",
  dependents: "1",
  education: "Graduate",
  creditHistory: "1",
  propertyArea: "Urban",
  ...over,
});

/* --------------------------------- EMI --------------------------------- */
describe("EMI calculation", () => {
  it("matches the reducing-balance formula", () => {
    const r = calculateEmi({ principal: 100000, annualRatePercent: 12, months: 12 });
    assert.ok(r.ok);
    assert.ok(Math.abs(r.emi - 8884.88) < 0.01);
    assert.ok(Math.abs(r.totalRepayment - r.emi * 12) < 1e-6);
    assert.ok(Math.abs(r.totalInterest - (r.totalRepayment - 100000)) < 1e-6);
  });
  it("handles zero interest separately", () => {
    const r = calculateEmi({ principal: 120000, annualRatePercent: 0, months: 12 });
    assert.ok(r.ok);
    assert.equal(r.emi, 10000);
    assert.equal(r.totalInterest, 0);
  });
  it("rejects invalid inputs", () => {
    assert.equal(calculateEmi({ principal: 0, annualRatePercent: 10, months: 12 }).ok, false);
    assert.equal(calculateEmi({ principal: -5, annualRatePercent: 10, months: 12 }).ok, false);
    assert.equal(calculateEmi({ principal: 1000, annualRatePercent: 10, months: 0 }).ok, false);
    assert.equal(calculateEmi({ principal: 1000, annualRatePercent: 10, months: 12.5 }).ok, false);
    assert.equal(calculateEmi({ principal: 1000, annualRatePercent: -1, months: 12 }).ok, false);
    assert.equal(calculateEmi({ principal: 1000, annualRatePercent: 101, months: 12 }).ok, false);
    assert.equal(
      calculateEmi({ principal: Number.NaN, annualRatePercent: 10, months: 12 }).ok,
      false,
    );
  });
});

/* ------------------------------ funding gap ------------------------------ */
describe("Funding gap", () => {
  it("= expenses − scholarship − family − other funding", () => {
    const g = calculateFundingGap({
      tuitionFees: 500000,
      otherExpenses: 100000,
      scholarship: 100000,
      familyContribution: 150000,
      otherFunding: 50000,
    });
    assert.equal(g.totalExpenses, 600000);
    assert.equal(g.totalFunding, 300000);
    assert.equal(g.gap, 300000);
    assert.equal(g.surplus, 0);
  });
  it("never reports a negative amount needed", () => {
    const g = calculateFundingGap({
      tuitionFees: 100000,
      otherExpenses: 0,
      scholarship: 100000,
      familyContribution: 50000,
      otherFunding: 0,
    });
    assert.equal(g.rawGap, -50000);
    assert.equal(g.gap, 0);
    assert.equal(g.surplus, 50000);
  });
});

describe("Number parsing and formatting", () => {
  it("parses typed amounts safely", () => {
    assert.equal(parseAmount("1,50,000"), 150000);
    assert.equal(parseAmount("₹ 2500.5"), 2500.5);
    assert.equal(parseAmount(""), null);
    assert.equal(parseAmount("abc"), null);
    assert.equal(parseAmount("1e3"), null);
  });
  it("formats rupees with Indian grouping", () => {
    assert.match(formatINR(1234567), /12,34,567/);
  });
});

/* ------------------------------- validation ------------------------------- */
describe("Form validation", () => {
  it("accepts valid forms for all three roles", () => {
    assert.equal(hasErrors(validateStudent(studentForm())), false);
    assert.equal(hasErrors(validateSalaried(salariedForm())), false);
    assert.equal(hasErrors(validateSelfEmployed(selfForm())), false);
  });
  it("student: flags missing and invalid fields", () => {
    const e = validateStudent(
      studentForm({
        course: "",
        institution: "",
        tuitionFees: "-5",
        requestedAmount: "0",
        tenureYears: "0",
        admissionStatus: "",
      }),
    );
    for (const k of [
      "course",
      "institution",
      "tuitionFees",
      "requestedAmount",
      "tenureYears",
      "admissionStatus",
    ]) {
      assert.ok(e[k], `expected error for ${k}`);
    }
  });
  it("student: personal income is not required", () => {
    const e = validateStudent(studentForm());
    assert.equal(e["monthlyIncome"], undefined);
  });
  it("student: co-applicant fields are only required when a co-applicant is added", () => {
    const off = validateStudent(
      studentForm({
        hasCoApplicant: false,
        coApplicant: {
          relationship: "",
          occupation: "",
          monthlyIncome: "",
          monthlyObligations: "",
        },
      }),
    );
    assert.equal(hasErrors(off), false);
    const on = validateStudent(
      studentForm({
        coApplicant: {
          relationship: "",
          occupation: "",
          monthlyIncome: "",
          monthlyObligations: "",
        },
      }),
    );
    assert.ok(
      on["coApplicant.relationship"] &&
        on["coApplicant.occupation"] &&
        on["coApplicant.monthlyIncome"],
    );
  });
  it("student: warns when funding covers all expenses or request exceeds the gap", () => {
    assert.ok(studentWarnings(studentForm({ scholarship: "700000" })).length > 0);
    assert.ok(studentWarnings(studentForm({ requestedAmount: "900000" })).length > 0);
    assert.equal(studentWarnings(studentForm()).length, 0);
  });
  it("salaried and self-employed: flag missing information", () => {
    const s = validateSalaried(
      salariedForm({
        employmentType: "",
        monthlyIncome: "",
        monthlyObligations: "",
        loanPurpose: "",
      }),
    );
    assert.ok(
      s["employmentType"] && s["monthlyIncome"] && s["monthlyObligations"] && s["loanPurpose"],
    );
    const b = validateSelfEmployed(
      selfForm({
        businessType: "",
        operatingYears: "",
        incomeAmount: "0",
        loanPurpose: "nonsense",
      }),
    );
    assert.ok(b["businessType"] && b["operatingYears"] && b["incomeAmount"] && b["loanPurpose"]);
  });
  it("model extras are all required when the optional check is enabled", () => {
    assert.equal(hasErrors(validateModelExtras(extras())), false);
    assert.equal(
      Object.keys(validateModelExtras(extras({ gender: "", creditHistory: "" }))).length,
      2,
    );
  });
});

/* ------------------------------ recommendations ------------------------------ */
describe("Recommendation engine – student", () => {
  const profile = buildStudentProfile(studentForm())!;
  it("builds a profile without requiring personal income", () => {
    assert.equal(profile.monthlyIncome, null);
    assert.equal(profile.student?.fundingGap.gap, 300000);
  });
  it("recommends education options and ranks official references first", () => {
    const r = recommend(profile);
    const ids = r.recommendations.map((x) => x.option.id);
    assert.ok(ids.includes("pm-vidyalaxmi"));
    assert.ok(ids.includes("vidya-lakshmi-portal"));
    assert.equal(r.recommendations[0]?.option.dataStatus, "official_reference");
    const lastOfficial = r.recommendations
      .map((x) => x.option.dataStatus)
      .lastIndexOf("official_reference");
    const firstSample = r.recommendations.map((x) => x.option.dataStatus).indexOf("sample");
    assert.ok(firstSample === -1 || lastOfficial < firstSample);
  });
  it("keeps unverified conditions and lender confirmations visible", () => {
    const rec = recommend(profile).recommendations.find((x) => x.option.id === "pm-vidyalaxmi")!;
    assert.ok(rec.unverified.some((u) => /designated/i.test(u)));
    assert.ok(rec.confirmWithLender.some((c) => /Interest rate: not verified/.test(c)));
    assert.ok(rec.matches.length > 0);
    assert.equal(rec.option.interestRate, null);
    assert.equal(rec.option.amount, null);
  });
  it("excludes the India-only scheme for study abroad and for no admission", () => {
    const abroad = recommend(buildStudentProfile(studentForm({ studyDestination: "abroad" }))!);
    assert.ok(!abroad.recommendations.some((x) => x.option.id === "pm-vidyalaxmi"));
    assert.ok(abroad.excluded.some((x) => x.option.id === "pm-vidyalaxmi"));
    assert.ok(abroad.recommendations.some((x) => x.option.id === "vidya-lakshmi-portal"));
    const noAdmission = recommend(
      buildStudentProfile(studentForm({ admissionStatus: "not_applied" }))!,
    );
    assert.ok(!noAdmission.recommendations.some((x) => x.option.id === "pm-vidyalaxmi"));
  });
  it("treats pending admission as an unverified condition, not a rejection", () => {
    const r = recommend(buildStudentProfile(studentForm({ admissionStatus: "applied" }))!);
    const rec = r.recommendations.find((x) => x.option.id === "pm-vidyalaxmi")!;
    assert.ok(rec.unverified.some((u) => /pending/i.test(u)));
  });
  it("flags a missing co-applicant instead of rejecting the student", () => {
    const r = recommend(buildStudentProfile(studentForm({ hasCoApplicant: false }))!);
    const rec = r.recommendations.find((x) => x.option.id === "sample-education-coapplicant")!;
    assert.ok(rec.unverified.some((u) => /co-applicant/i.test(u)));
  });
  it("never recommends a loan amount beyond the gap without a concern", () => {
    const r = recommend(buildStudentProfile(studentForm({ requestedAmount: "900000" }))!);
    const rec = r.recommendations.find((x) => x.option.id === "pm-vidyalaxmi")!;
    assert.ok(rec.concerns.some((c) => /more than the estimated funding gap/.test(c)));
  });
});

describe("Recommendation engine – salaried and self-employed", () => {
  it("salaried personal loan: only clearly-labelled demo entries, no invented terms", () => {
    const r = recommend(buildSalariedProfile(salariedForm())!);
    assert.ok(r.recommendations.length > 0);
    for (const rec of r.recommendations) {
      assert.equal(rec.option.dataStatus, "sample");
      assert.equal(rec.option.interestRate, null);
      assert.equal(rec.option.amount, null);
      assert.ok(rec.confirmWithLender.some((c) => /demonstration data/i.test(c)));
    }
  });
  it("salaried home purchase maps to the home loan demo entry", () => {
    const r = recommend(buildSalariedProfile(salariedForm({ loanPurpose: "home_purchase" }))!);
    assert.ok(r.recommendations.some((x) => x.option.id === "sample-home-loan"));
    assert.ok(!r.recommendations.some((x) => x.option.id === "sample-personal-loan"));
  });
  it("self-employed retail business: MUDRA reference is listed first", () => {
    const r = recommend(buildSelfEmployedProfile(selfForm())!);
    assert.equal(r.recommendations[0]?.option.id, "pmmy");
    assert.ok(r.recommendations[0]!.unverified.some((u) => /micro or small enterprise/i.test(u)));
  });
  it("self-employed: crop cultivation or amounts above the published ceiling exclude MUDRA", () => {
    const crop = recommend(
      buildSelfEmployedProfile(selfForm({ businessType: "crop_cultivation" }))!,
    );
    assert.ok(!crop.recommendations.some((x) => x.option.id === "pmmy"));
    const big = recommend(buildSelfEmployedProfile(selfForm({ requestedAmount: "3000000" }))!);
    assert.ok(!big.recommendations.some((x) => x.option.id === "pmmy"));
    assert.ok(big.excluded.some((x) => x.option.id === "pmmy"));
  });
  it("self-employed: amounts above ₹10 lakh carry an unverified higher-tier condition", () => {
    const r = recommend(buildSelfEmployedProfile(selfForm({ requestedAmount: "1500000" }))!);
    const rec = r.recommendations.find((x) => x.option.id === "pmmy")!;
    assert.ok(rec.unverified.some((u) => /₹10 lakh/.test(u)));
  });
  it("annual self-employed income is converted to a monthly figure", () => {
    const p = buildSelfEmployedProfile(
      selfForm({ incomeAmount: "1200000", incomePeriod: "annual" }),
    )!;
    assert.equal(p.monthlyIncome, 100000);
  });
  it("returns an empty list (not an error) when nothing matches the purpose", () => {
    const r = recommend(buildSalariedProfile(salariedForm({ loanPurpose: "nonexistent" }))!);
    assert.equal(r.recommendations.length, 0);
    assert.ok(r.excluded.length > 0);
  });
  it("buildProfile returns null for incomplete forms", () => {
    assert.equal(
      buildProfile("salaried", {
        student: studentForm(),
        salaried: salariedForm({ monthlyIncome: "" }),
        selfEmployed: selfForm(),
      }),
      null,
    );
  });
});

describe("EMI per option and repayment share", () => {
  const mudra = LOAN_CATALOGUE.find((o) => o.id === "pmmy")!;
  it("does not invent a rate: principal-only unless the applicant supplies an illustrative rate", () => {
    const a = estimateOptionEmi(mudra, 120000, 12, null);
    assert.equal(a.basis, "principal_only");
    assert.ok(a.basis === "principal_only" && a.result.ok && a.result.emi === 10000);
    const b = estimateOptionEmi(mudra, 100000, 12, 12);
    assert.equal(b.basis, "illustrative");
    assert.ok(b.basis === "illustrative" && b.result.ok && Math.abs(b.result.emi - 8884.88) < 0.01);
  });
  it("uses a verified rate range when an entry has one", () => {
    const withRate = { ...mudra, interestRate: { min: 10, max: 12 } };
    const e = estimateOptionEmi(withRate, 100000, 12, null);
    assert.equal(e.basis, "verified_range");
  });
  it("computes the share of income taken by obligations plus EMI", () => {
    const p = buildSalariedProfile(
      salariedForm({ monthlyIncome: "50000", monthlyObligations: "10000" }),
    )!;
    assert.equal(repaymentShare(p, 15000)?.ratio, 0.5);
    const s = buildStudentProfile(studentForm())!;
    assert.equal(repaymentShare(s, 5000)?.ratio, 15000 / 60000);
    const noCo = buildStudentProfile(studentForm({ hasCoApplicant: false }))!;
    assert.equal(repaymentShare(noCo, 5000), null);
  });
});

/* ---------------------------------- model ---------------------------------- */
const okDeps = (over: Partial<ModelCheckDeps> = {}): ModelCheckDeps & { calls: unknown[] } => {
  const calls: unknown[] = [];
  return {
    calls,
    predict: async (input) => {
      calls.push(input);
      return { prediction: "Y", confidence: 0.9 };
    },
    isConfigured: () => true,
    timeoutMs: 1000,
    ...over,
  };
};

describe("Random Forest model check (Component 2)", () => {
  const salaried = buildSalariedProfile(salariedForm())!;
  it("sends exactly the 11 original model features and nothing else", () => {
    const input = buildModelInput(salaried, extras())!;
    assert.deepEqual(Object.keys(input).sort(), [
      "ApplicantIncome",
      "CoapplicantIncome",
      "Credit_History",
      "Dependents",
      "Education",
      "Gender",
      "LoanAmount",
      "Loan_Amount_Term",
      "Married",
      "Property_Area",
      "Self_Employed",
    ]);
    assert.equal(input.Self_Employed, "No");
    assert.equal(input.LoanAmount, 500); // thousands
    assert.equal(input.Loan_Amount_Term, 60);
    assert.equal(input.ApplicantIncome, 60000);
    const se = buildModelInput(buildSelfEmployedProfile(selfForm())!, extras())!;
    assert.equal(se.Self_Employed, "Yes");
  });
  it("is never used for students", async () => {
    const deps = okDeps();
    const r = await runModelCheck({
      profile: buildStudentProfile(studentForm())!,
      include: true,
      extras: extras(),
      deps,
    });
    assert.equal(r.status, "not_applicable");
    assert.equal(deps.calls.length, 0);
  });
  it("is skipped when not opted in or when features are missing", async () => {
    const deps = okDeps();
    assert.equal(
      (await runModelCheck({ profile: salaried, include: false, extras: extras(), deps })).status,
      "skipped",
    );
    assert.equal(
      (
        await runModelCheck({
          profile: salaried,
          include: true,
          extras: extras({ gender: "" }),
          deps,
        })
      ).status,
      "skipped",
    );
    assert.equal(deps.calls.length, 0);
  });
  it("reports not_configured without calling the API", async () => {
    const deps = okDeps({ isConfigured: () => false });
    const r = await runModelCheck({ profile: salaried, include: true, extras: extras(), deps });
    assert.equal(r.status, "not_configured");
    assert.equal(deps.calls.length, 0);
  });
  it("returns the model's own prediction on success", async () => {
    const r = await runModelCheck({
      profile: salaried,
      include: true,
      extras: extras(),
      deps: okDeps(),
    });
    assert.deepEqual(r, { status: "success", prediction: "Y", confidence: 0.9 });
  });
  it("never fabricates a prediction when the service is unavailable", async () => {
    const deps = okDeps({
      predict: async () => {
        throw new Error("Could not reach the model API.");
      },
    });
    const r = await runModelCheck({ profile: salaried, include: true, extras: extras(), deps });
    assert.equal(r.status, "unavailable");
    assert.ok(!("prediction" in r));
  });
  it("handles invalid responses", async () => {
    const a = okDeps({
      predict: async () => {
        throw new Error("Model API returned a response that is not valid JSON.");
      },
    });
    assert.equal(
      (await runModelCheck({ profile: salaried, include: true, extras: extras(), deps: a })).status,
      "invalid_response",
    );
    const b = okDeps({ predict: async () => ({ prediction: "X" as "Y", confidence: 0.5 }) });
    assert.equal(
      (await runModelCheck({ profile: salaried, include: true, extras: extras(), deps: b })).status,
      "invalid_response",
    );
  });
  it("times out when the service never responds", async () => {
    const deps = okDeps({ predict: () => new Promise(() => {}), timeoutMs: 25 });
    const r = await runModelCheck({ profile: salaried, include: true, extras: extras(), deps });
    assert.equal(r.status, "timeout");
  });
  it("ignores out-of-range confidence values", async () => {
    const deps = okDeps({ predict: async () => ({ prediction: "N", confidence: 7 }) });
    const r = await runModelCheck({ profile: salaried, include: true, extras: extras(), deps });
    assert.deepEqual(r, { status: "success", prediction: "N", confidence: null });
  });
  it("recommendations do not depend on the model result", () => {
    const a = recommend(salaried);
    const b = recommend(salaried);
    assert.deepEqual(
      a.recommendations.map((x) => x.option.id),
      b.recommendations.map((x) => x.option.id),
    );
  });
});

describe("Catalogue integrity", () => {
  it("sample entries carry no invented terms and official entries have a source and date", () => {
    for (const o of LOAN_CATALOGUE) {
      if (o.dataStatus === "sample") {
        assert.equal(o.interestRate, null, o.id);
        assert.equal(o.amount, null, o.id);
        assert.equal(o.tenureMonths, null, o.id);
        assert.equal(o.officialUrl, null, o.id);
        assert.equal(o.lastVerified, null, o.id);
      } else {
        assert.ok(o.officialUrl && o.source.name && o.lastVerified, o.id);
        assert.equal(o.interestRate, null, `${o.id}: rates are lender-specific and not verified`);
      }
    }
  });
});
