import { BUSINESS_TYPE_OPTIONS, SELF_EMPLOYED_PURPOSES } from "@/lib/aies/options";
import type { FormErrors, SelfEmployedForm } from "@/lib/aies/types";

import { FormSection, MoneyField, SelectField } from "./fields";

export function SelfEmployedFormView({
  form,
  errors,
  onChange,
}: {
  form: SelfEmployedForm;
  errors: FormErrors;
  onChange: (patch: Partial<SelfEmployedForm>) => void;
}) {
  return (
    <div className="space-y-5">
      <FormSection
        title="Your business"
        description="We do not need your Aadhaar, PAN or any bank credentials."
      >
        <SelectField
          name="businessType"
          label="Business type"
          value={form.businessType}
          onChange={(v) => onChange({ businessType: v as SelfEmployedForm["businessType"] })}
          options={BUSINESS_TYPE_OPTIONS}
          error={errors["businessType"]}
          required
        />
        <MoneyField
          name="operatingYears"
          label="Business operating duration"
          value={form.operatingYears}
          onChange={(v) => onChange({ operatingYears: v })}
          error={errors["operatingYears"]}
          hint="Years in operation. Enter 0 if just starting."
          suffix="years"
          required
          placeholder="e.g. 3"
        />
        <MoneyField
          name="incomeAmount"
          label="Approximate business income"
          value={form.incomeAmount}
          onChange={(v) => onChange({ incomeAmount: v })}
          error={errors["incomeAmount"]}
          required
        />
        <SelectField
          name="incomePeriod"
          label="Income period"
          value={form.incomePeriod}
          onChange={(v) => onChange({ incomePeriod: v as SelfEmployedForm["incomePeriod"] })}
          options={[
            { value: "monthly", label: "Per month" },
            { value: "annual", label: "Per year" },
          ]}
          required
        />
        <MoneyField
          name="monthlyObligations"
          label="Existing monthly financial obligations"
          value={form.monthlyObligations}
          onChange={(v) => onChange({ monthlyObligations: v })}
          error={errors["monthlyObligations"]}
          hint="Loan EMIs and other regular commitments. Enter 0 if none."
          required
        />
      </FormSection>
      <FormSection title="Loan request">
        <SelectField
          name="loanPurpose"
          label="Loan purpose"
          value={form.loanPurpose}
          onChange={(v) => onChange({ loanPurpose: v })}
          options={SELF_EMPLOYED_PURPOSES}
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
