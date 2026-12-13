import { EMPLOYMENT_OPTIONS, SALARIED_PURPOSES } from "@/lib/aies/options";
import type { FormErrors, SalariedForm } from "@/lib/aies/types";

import { FormSection, MoneyField, SelectField, TextField } from "./fields";

export function SalariedFormView({
  form,
  errors,
  onChange,
}: {
  form: SalariedForm;
  errors: FormErrors;
  onChange: (patch: Partial<SalariedForm>) => void;
}) {
  return (
    <div className="space-y-5">
      <FormSection
        title="Employment and income"
        description="We do not need your Aadhaar, PAN or any bank credentials."
      >
        <SelectField
          name="employmentType"
          label="Employment type"
          value={form.employmentType}
          onChange={(v) => onChange({ employmentType: v as SalariedForm["employmentType"] })}
          options={EMPLOYMENT_OPTIONS}
          error={errors["employmentType"]}
          required
        />
        <TextField
          name="employerCategory"
          label="Employer or employment category"
          value={form.employerCategory}
          onChange={(v) => onChange({ employerCategory: v })}
          error={errors["employerCategory"]}
          placeholder="e.g. IT services, school, bank"
          maxLength={60}
        />
        <MoneyField
          name="monthlyIncome"
          label="Monthly income"
          value={form.monthlyIncome}
          onChange={(v) => onChange({ monthlyIncome: v })}
          error={errors["monthlyIncome"]}
          hint="Approximate take-home pay per month."
          required
        />
        <MoneyField
          name="monthlyObligations"
          label="Existing monthly loan obligations"
          value={form.monthlyObligations}
          onChange={(v) => onChange({ monthlyObligations: v })}
          error={errors["monthlyObligations"]}
          hint="Total EMIs you already pay each month. Enter 0 if none."
          required
        />
      </FormSection>
      <FormSection title="Loan request">
        <SelectField
          name="loanPurpose"
          label="Loan purpose"
          value={form.loanPurpose}
          onChange={(v) => onChange({ loanPurpose: v })}
          options={SALARIED_PURPOSES}
          error={errors["loanPurpose"]}
          required
        />
        <MoneyField
          name="requestedAmount"
          label="Requested loan amount"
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
          placeholder="e.g. 5"
        />
      </FormSection>
    </div>
  );
}
