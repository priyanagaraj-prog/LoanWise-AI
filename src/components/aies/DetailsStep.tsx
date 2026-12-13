import { Info, Wand2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { fieldId } from "@/lib/aies/ids";
import { DEMO_EXTRAS, DEMO_SALARIED, DEMO_SELF_EMPLOYED, DEMO_STUDENT } from "@/lib/aies/demo";
import { aies, useAies } from "@/lib/aies/store";
import { ROLE_LABEL, type FormErrors } from "@/lib/aies/types";
import {
  hasErrors,
  validateModelExtras,
  validateSalaried,
  validateSelfEmployed,
  validateStudent,
} from "@/lib/aies/validation";

import { ModelExtrasSection } from "./ModelExtrasSection";
import { SalariedFormView } from "./SalariedFormView";
import { SelfEmployedFormView } from "./SelfEmployedFormView";
import { StudentFormView } from "./StudentFormView";

export function DetailsStep() {
  const s = useAies();
  const role = s.role;
  // After the first submit attempt, errors are recomputed live so they disappear as soon as a field is fixed.
  const [attempted, setAttempted] = useState(false);

  if (!role) {
    return (
      <div className="surface-card p-6 text-sm text-muted-foreground">
        Please choose an applicant role first.{" "}
        <Button variant="link" className="px-1" onClick={() => aies.goTo("role")}>
          Choose a role
        </Button>
      </div>
    );
  }

  function compute(): FormErrors {
    let e: FormErrors = {};
    if (role === "student") e = validateStudent(s.student);
    else if (role === "salaried") e = validateSalaried(s.salaried);
    else e = validateSelfEmployed(s.selfEmployed);
    if (role !== "student" && s.includeModelCheck)
      e = { ...e, ...validateModelExtras(s.modelExtras) };
    return e;
  }
  const errors: FormErrors = attempted ? compute() : {};

  function submit() {
    setAttempted(true);
    const e = compute();
    if (hasErrors(e)) {
      const first = Object.keys(e)[0];
      if (first) {
        // Wait for the error messages to render, then move focus to the first problem.
        requestAnimationFrame(() => {
          const el = document.getElementById(fieldId(first));
          el?.scrollIntoView({ behavior: "smooth", block: "center" });
          el?.focus();
        });
      }
      return;
    }
    aies.setAnalysis(null);
    aies.goTo("analysis");
  }

  function fillDemo() {
    if (role === "student") aies.replaceForm("student", { student: DEMO_STUDENT });
    else if (role === "salaried") aies.replaceForm("salaried", { salaried: DEMO_SALARIED });
    else aies.replaceForm("self_employed", { selfEmployed: DEMO_SELF_EMPLOYED });
    if (role !== "student") {
      aies.patchExtras(DEMO_EXTRAS);
    }
    setAttempted(false);
  }

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        submit();
      }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-teal-700 uppercase">
            {ROLE_LABEL[role]}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Your personal and financial details
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Fields marked * are required. Amounts are in Indian rupees (₹).
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={fillDemo}>
          <Wand2 className="size-4" aria-hidden="true" /> Fill demo details
        </Button>
      </div>

      {attempted && hasErrors(errors) && (
        <div
          role="alert"
          className="surface-card border-danger/40 bg-danger-soft p-4 text-sm text-danger"
        >
          Please fix the highlighted fields ({Object.keys(errors).length}) and try again.
        </div>
      )}

      {role === "student" && (
        <StudentFormView
          form={s.student}
          errors={errors}
          onChange={aies.patchStudent}
          onCoApplicantChange={aies.patchCoApplicant}
        />
      )}
      {role === "salaried" && (
        <SalariedFormView form={s.salaried} errors={errors} onChange={aies.patchSalaried} />
      )}
      {role === "self_employed" && (
        <SelfEmployedFormView
          form={s.selfEmployed}
          errors={errors}
          onChange={aies.patchSelfEmployed}
        />
      )}

      {role === "student" ? (
        <div className="surface-card flex gap-3 bg-accent/40 p-4 text-sm text-accent-foreground">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Education-loan recommendations do not need a personal salary or credit history. The
            existing Random Forest approval model is not used for students because it is not an
            education-loan eligibility model.
          </p>
        </div>
      ) : (
        <ModelExtrasSection
          include={s.includeModelCheck}
          onIncludeChange={aies.setIncludeModelCheck}
          extras={s.modelExtras}
          errors={errors}
          onChange={aies.patchExtras}
        />
      )}

      <div className="flex items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="h-12"
          onClick={() => aies.goTo("role")}
        >
          Back
        </Button>
        <Button type="submit" size="lg" className="h-12 px-8">
          Run AI analysis
        </Button>
      </div>
    </form>
  );
}
