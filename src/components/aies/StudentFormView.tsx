import { Checkbox } from "@/components/ui/checkbox";
import { calculateFundingGap } from "@/lib/aies/emi";
import { formatINR, parseAmount } from "@/lib/aies/format";
import { ADMISSION_OPTIONS, DESTINATION_OPTIONS } from "@/lib/aies/options";
import type { CoApplicantForm, FormErrors, StudentForm } from "@/lib/aies/types";
import { studentWarnings } from "@/lib/aies/validation";

import { FormSection, MoneyField, SelectField, TextField } from "./fields";

export function FundingGapPanel({ form }: { form: StudentForm }) {
  const tuition = parseAmount(form.tuitionFees) ?? 0;
  const other = parseAmount(form.otherExpenses) ?? 0;
  const scholarship = parseAmount(form.scholarship) ?? 0;
  const family = parseAmount(form.familyContribution) ?? 0;
  const otherFunding = parseAmount(form.otherFunding) ?? 0;
  const g = calculateFundingGap({
    tuitionFees: tuition,
    otherExpenses: other,
    scholarship,
    familyContribution: family,
    otherFunding,
  });
  const warnings = studentWarnings(form);
  const hasExpenses = g.totalExpenses > 0;

  const rows: { label: string; value: string; sign?: "minus" }[] = [
    { label: "Tuition fees", value: formatINR(tuition) },
    { label: "Other education expenses", value: formatINR(other) },
    { label: "Scholarship or financial aid", value: formatINR(scholarship), sign: "minus" },
    { label: "Family contribution", value: formatINR(family), sign: "minus" },
    { label: "Other available funding", value: formatINR(otherFunding), sign: "minus" },
  ];

  return (
    <section
      aria-label="Funding gap calculation"
      className="surface-card bg-secondary/40 p-5 sm:p-6"
    >
      <h2 className="text-base font-semibold text-foreground">Estimated funding gap</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Funding gap = education expenses − scholarships − family contribution − other available
        funding
      </p>
      <dl className="mt-4 space-y-1.5 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-4">
            <dt className="text-muted-foreground">
              {r.sign === "minus" ? "− " : "+ "}
              {r.label}
            </dt>
            <dd className="font-medium text-foreground tabular-nums">{r.value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-border pt-2">
          <dt className="text-muted-foreground">Total expenses</dt>
          <dd className="font-medium tabular-nums">{formatINR(g.totalExpenses)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Total funding available</dt>
          <dd className="font-medium tabular-nums">{formatINR(g.totalFunding)}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-border pt-2 text-base">
          <dt className="font-semibold text-foreground">Amount still needed</dt>
          <dd className="font-semibold text-foreground tabular-nums">
            {hasExpenses ? formatINR(g.gap) : "—"}
          </dd>
        </div>
      </dl>
      {hasExpenses && g.surplus > 0 && (
        <p className="mt-3 rounded-lg bg-success-soft px-3 py-2 text-xs text-foreground">
          Your listed funding exceeds the expenses by {formatINR(g.surplus)}, so no loan amount is
          needed to cover the cost. The funding gap is shown as ₹0.
        </p>
      )}
      {warnings.length > 0 && !(g.surplus > 0) && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-amber-700">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function StudentFormView({
  form,
  errors,
  onChange,
  onCoApplicantChange,
}: {
  form: StudentForm;
  errors: FormErrors;
  onChange: (patch: Partial<StudentForm>) => void;
  onCoApplicantChange: (patch: Partial<CoApplicantForm>) => void;
}) {
  return (
    <div className="space-y-5">
      <FormSection
        title="About your studies"
        description="We do not need your Aadhaar, PAN or any bank credentials."
      >
        <TextField
          name="displayName"
          label="Name or preferred display name"
          value={form.displayName}
          onChange={(v) => onChange({ displayName: v })}
          error={errors["displayName"]}
          hint="Only used to personalise this page."
          maxLength={60}
        />
        <TextField
          name="course"
          label="Course or degree"
          value={form.course}
          onChange={(v) => onChange({ course: v })}
          error={errors["course"]}
          placeholder="e.g. B.Tech Computer Science"
          required
          maxLength={100}
        />
        <TextField
          name="institution"
          label="Institution name"
          value={form.institution}
          onChange={(v) => onChange({ institution: v })}
          error={errors["institution"]}
          required
          maxLength={120}
        />
        <TextField
          name="institutionLocation"
          label="Institution location"
          value={form.institutionLocation}
          onChange={(v) => onChange({ institutionLocation: v })}
          error={errors["institutionLocation"]}
          placeholder="City, State or Country"
          required
          maxLength={100}
        />
        <SelectField
          name="studyDestination"
          label="Where will you study?"
          value={form.studyDestination}
          onChange={(v) => onChange({ studyDestination: v as StudentForm["studyDestination"] })}
          options={DESTINATION_OPTIONS}
          error={errors["studyDestination"]}
          required
        />
        <SelectField
          name="admissionStatus"
          label="Admission status"
          value={form.admissionStatus}
          onChange={(v) => onChange({ admissionStatus: v as StudentForm["admissionStatus"] })}
          options={ADMISSION_OPTIONS}
          error={errors["admissionStatus"]}
          required
        />
      </FormSection>

      <FormSection
        title="Education expenses and available funding"
        description="Enter yearly or total amounts consistently – the same period for every field."
      >
        <MoneyField
          name="tuitionFees"
          label="Tuition fees"
          value={form.tuitionFees}
          onChange={(v) => onChange({ tuitionFees: v })}
          error={errors["tuitionFees"]}
          required
        />
        <MoneyField
          name="otherExpenses"
          label="Other education expenses"
          value={form.otherExpenses}
          onChange={(v) => onChange({ otherExpenses: v })}
          error={errors["otherExpenses"]}
          hint="Hostel, books, travel, equipment etc."
        />
        <MoneyField
          name="scholarship"
          label="Scholarship or financial aid"
          value={form.scholarship}
          onChange={(v) => onChange({ scholarship: v })}
          error={errors["scholarship"]}
        />
        <MoneyField
          name="familyContribution"
          label="Family contribution"
          value={form.familyContribution}
          onChange={(v) => onChange({ familyContribution: v })}
          error={errors["familyContribution"]}
        />
        <MoneyField
          name="otherFunding"
          label="Other available funding"
          value={form.otherFunding}
          onChange={(v) => onChange({ otherFunding: v })}
          error={errors["otherFunding"]}
        />
      </FormSection>

      <FundingGapPanel form={form} />

      <FormSection title="Loan request">
        <MoneyField
          name="requestedAmount"
          label="Requested education-loan amount"
          value={form.requestedAmount}
          onChange={(v) => onChange({ requestedAmount: v })}
          error={errors["requestedAmount"]}
          required
        />
        <MoneyField
          name="tenureYears"
          label="Preferred repayment tenure"
          value={form.tenureYears}
          onChange={(v) => onChange({ tenureYears: v })}
          error={errors["tenureYears"]}
          hint="Whole years, 1 to 30."
          suffix="years"
          required
          placeholder="e.g. 10"
        />
      </FormSection>

      <section className="surface-card p-5 sm:p-6">
        <label className="flex cursor-pointer items-start gap-3">
          <Checkbox
            checked={form.hasCoApplicant}
            onCheckedChange={(c) => onChange({ hasCoApplicant: c === true })}
            className="mt-0.5"
            id="f-hasCoApplicant"
          />
          <span>
            <span className="block text-base font-semibold text-foreground">
              Add a co-applicant
            </span>
            <span className="block text-sm text-muted-foreground">
              Optional. Some education loans consider a parent, guardian or other co-applicant. Only
              the details below are collected.
            </span>
          </span>
        </label>
        {form.hasCoApplicant && (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <TextField
              name="coApplicant.relationship"
              label="Relationship to the student"
              value={form.coApplicant.relationship}
              onChange={(v) => onCoApplicantChange({ relationship: v })}
              error={errors["coApplicant.relationship"]}
              required
              maxLength={60}
              placeholder="e.g. Parent"
            />
            <TextField
              name="coApplicant.occupation"
              label="Occupation"
              value={form.coApplicant.occupation}
              onChange={(v) => onCoApplicantChange({ occupation: v })}
              error={errors["coApplicant.occupation"]}
              required
              maxLength={80}
            />
            <MoneyField
              name="coApplicant.monthlyIncome"
              label="Approximate monthly income"
              value={form.coApplicant.monthlyIncome}
              onChange={(v) => onCoApplicantChange({ monthlyIncome: v })}
              error={errors["coApplicant.monthlyIncome"]}
              required
            />
            <MoneyField
              name="coApplicant.monthlyObligations"
              label="Existing monthly obligations"
              value={form.coApplicant.monthlyObligations}
              onChange={(v) => onCoApplicantChange({ monthlyObligations: v })}
              error={errors["coApplicant.monthlyObligations"]}
              hint="EMIs and other regular commitments."
            />
          </div>
        )}
      </section>
    </div>
  );
}
