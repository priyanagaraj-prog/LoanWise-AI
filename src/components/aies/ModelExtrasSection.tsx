import { Checkbox } from "@/components/ui/checkbox";
import {
  CREDIT_HISTORY_OPTIONS,
  DEPENDENTS_OPTIONS,
  EDUCATION_OPTIONS,
  GENDER_OPTIONS,
  PROPERTY_AREA_OPTIONS,
  YES_NO_OPTIONS,
} from "@/lib/aies/options";
import type { FormErrors, ModelExtras } from "@/lib/aies/types";

import { SelectField } from "./fields";

export function ModelExtrasSection({
  include,
  onIncludeChange,
  extras,
  errors,
  onChange,
}: {
  include: boolean;
  onIncludeChange: (v: boolean) => void;
  extras: ModelExtras;
  errors: FormErrors;
  onChange: (patch: Partial<ModelExtras>) => void;
}) {
  return (
    <section className="surface-card p-5 sm:p-6">
      <label className="flex cursor-pointer items-start gap-3">
        <Checkbox
          id="f-includeModelCheck"
          checked={include}
          onCheckedChange={(c) => onIncludeChange(c === true)}
          className="mt-0.5"
        />
        <span>
          <span className="block text-base font-semibold text-foreground">
            Include the optional AI approval-likelihood check (experimental)
          </span>
          <span className="block text-sm text-muted-foreground">
            Uses the existing trained Random Forest model, which predicts general loan-approval
            outcomes from the features it was trained on. It needs the six extra details below. The
            loan recommendations do not depend on it, and it is never a lender decision.
          </span>
        </span>
      </label>
      {include && (
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <SelectField
            name="model.gender"
            label="Gender"
            value={extras.gender}
            onChange={(v) => onChange({ gender: v as ModelExtras["gender"] })}
            options={GENDER_OPTIONS}
            error={errors["model.gender"]}
            required
          />
          <SelectField
            name="model.married"
            label="Married"
            value={extras.married}
            onChange={(v) => onChange({ married: v as ModelExtras["married"] })}
            options={YES_NO_OPTIONS}
            error={errors["model.married"]}
            required
          />
          <SelectField
            name="model.dependents"
            label="Dependents"
            value={extras.dependents}
            onChange={(v) => onChange({ dependents: v as ModelExtras["dependents"] })}
            options={DEPENDENTS_OPTIONS}
            error={errors["model.dependents"]}
            required
          />
          <SelectField
            name="model.education"
            label="Education"
            value={extras.education}
            onChange={(v) => onChange({ education: v as ModelExtras["education"] })}
            options={EDUCATION_OPTIONS}
            error={errors["model.education"]}
            required
          />
          <SelectField
            name="model.creditHistory"
            label="Credit history"
            value={extras.creditHistory}
            onChange={(v) => onChange({ creditHistory: v as ModelExtras["creditHistory"] })}
            options={CREDIT_HISTORY_OPTIONS}
            error={errors["model.creditHistory"]}
            hint="As reported by a credit bureau, if you know it."
            required
          />
          <SelectField
            name="model.propertyArea"
            label="Property area"
            value={extras.propertyArea}
            onChange={(v) => onChange({ propertyArea: v as ModelExtras["propertyArea"] })}
            options={PROPERTY_AREA_OPTIONS}
            error={errors["model.propertyArea"]}
            required
          />
        </div>
      )}
    </section>
  );
}
