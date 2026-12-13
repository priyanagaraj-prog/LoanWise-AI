import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Landmark,
  Loader2,
  Lock,
  Pencil,
  RotateCcw,
  UserRound,
  Users,
  Wallet,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  formatAadhaar,
  maskAadhaar,
  maskPan,
  normalisePan,
  validateAadhaar,
  validateDesignation,
  validateFullName,
  validatePan,
  type ApplicantProfile,
} from "@/lib/applicant";
import { formatNumber } from "@/lib/loan-data";
import {
  isModelApiConfigured,
  predictLoanApproval,
  type LoanApplicationInput,
  type LoanPredictionResult,
} from "@/lib/loan-model-api";

export const Route = createFileRoute("/predict")({
  head: () => ({
    meta: [
      { title: "Loan Eligibility Checker | AI Loan Approval Expert System" },
      {
        name: "description",
        content:
          "Enter applicant, financial, credit and property details step by step and get an eligibility decision from the trained AI loan approval model.",
      },
      { property: "og:title", content: "Check Loan Eligibility" },
      {
        property: "og:description",
        content: "A guided loan eligibility checker powered by a trained loan approval model.",
      },
    ],
  }),
  component: PredictPage,
});

/* -------------------------------------------------------------------------- */
/*  Form state                                                                 */
/* -------------------------------------------------------------------------- */

/** Fields collected for the application record. NEVER sent to the model. */
interface IdentityState {
  fullName: string;
  aadhaar: string;
  pan: string;
  designation: string;
}

/** Fields the trained model expects (unchanged from the original project). */
interface ModelFieldsState {
  Gender: string;
  Married: string;
  Dependents: string;
  Education: string;
  Self_Employed: string;
  ApplicantIncome: string;
  CoapplicantIncome: string;
  LoanAmount: string;
  Loan_Amount_Term: string;
  Credit_History: string;
  Property_Area: string;
}

type FormState = IdentityState & ModelFieldsState;
type Errors = { [K in keyof FormState | "consent"]?: string | undefined };

const initialForm: FormState = {
  fullName: "",
  aadhaar: "",
  pan: "",
  designation: "",
  Gender: "Male",
  Married: "Yes",
  Dependents: "0",
  Education: "Graduate",
  Self_Employed: "No",
  ApplicantIncome: "",
  CoapplicantIncome: "0",
  LoanAmount: "",
  Loan_Amount_Term: "360",
  Credit_History: "1",
  Property_Area: "Urban",
};

/** Builds the model payload from ONLY the 11 model features — identity fields are excluded. */
function toModelPayload(f: FormState): LoanApplicationInput {
  return {
    Gender: f.Gender,
    Married: f.Married,
    Dependents: f.Dependents,
    Education: f.Education,
    Self_Employed: f.Self_Employed,
    ApplicantIncome: Number(f.ApplicantIncome),
    CoapplicantIncome: Number(f.CoapplicantIncome || 0),
    LoanAmount: Number(f.LoanAmount),
    Loan_Amount_Term: Number(f.Loan_Amount_Term),
    Credit_History: Number(f.Credit_History),
    Property_Area: f.Property_Area,
  };
}

function toProfile(f: FormState): ApplicantProfile {
  return {
    fullName: f.fullName.trim().replace(/\s+/g, " "),
    aadhaar: f.aadhaar.replace(/\D/g, ""),
    pan: normalisePan(f.pan),
    designation: f.designation.trim(),
  };
}

/* -------------------------------------------------------------------------- */
/*  Steps                                                                      */
/* -------------------------------------------------------------------------- */

const STEPS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "applicant", label: "Applicant", icon: UserRound },
  { id: "personal", label: "Personal", icon: Users },
  { id: "financial", label: "Financial", icon: Wallet },
  { id: "credit", label: "Credit & Property", icon: Landmark },
  { id: "review", label: "Review", icon: ClipboardCheck },
];
const LAST_STEP = STEPS.length - 1;

function positive(value: string): boolean {
  const n = Number(value);
  return value.trim() !== "" && Number.isFinite(n) && n > 0;
}

function validateStep(step: number, f: FormState): Errors {
  const e: Errors = {};
  if (step === 0) {
    const name = validateFullName(f.fullName);
    const aadhaar = validateAadhaar(f.aadhaar);
    const pan = validatePan(f.pan);
    const designation = validateDesignation(f.designation);
    if (name) e.fullName = name;
    if (aadhaar) e.aadhaar = aadhaar;
    if (pan) e.pan = pan;
    if (designation) e.designation = designation;
  }
  if (step === 2) {
    if (!positive(f.ApplicantIncome)) e.ApplicantIncome = "Enter a monthly income above 0.";
    if (f.CoapplicantIncome.trim() !== "" && !(Number(f.CoapplicantIncome) >= 0)) {
      e.CoapplicantIncome = "Co-applicant income cannot be negative.";
    }
    if (!positive(f.LoanAmount)) e.LoanAmount = "Enter the loan amount (in thousands).";
    if (!positive(f.Loan_Amount_Term)) e.Loan_Amount_Term = "Enter the loan term in months.";
  }
  return e;
}

/* -------------------------------------------------------------------------- */
/*  Small UI pieces                                                            */
/* -------------------------------------------------------------------------- */

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | undefined;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground/80">{hint}</p>
      ) : null}
    </div>
  );
}

function Pick({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="bg-card">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="surface-card animate-rise p-5">
      <h2 className="text-sm font-semibold tracking-wide text-foreground uppercase">{title}</h2>
      {description && <p className="mt-1 mb-4 text-xs text-muted-foreground">{description}</p>}
      {!description && <div className="mb-4" />}
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Stepper({ current, onJump }: { current: number; onJump: (i: number) => void }) {
  return (
    <ol className="flex items-center" aria-label="Progress">
      {STEPS.map((s, i) => {
        const done = i < current;
        const active = i === current;
        const Icon = s.icon;
        return (
          <li key={s.id} className="flex flex-1 items-center last:flex-none">
            <button
              type="button"
              disabled={!done}
              onClick={() => onJump(i)}
              aria-current={active ? "step" : undefined}
              className="group flex items-center gap-2 disabled:cursor-default"
            >
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-full border text-sm transition-colors ${
                  done
                    ? "border-success bg-success text-white"
                    : active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground"
                }`}
              >
                {done ? <Check className="size-4" /> : <Icon className="size-4" />}
              </span>
              <span
                className={`hidden text-xs font-medium lg:inline ${
                  active ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {s.label}
              </span>
            </button>
            {i < LAST_STEP && (
              <span
                className={`mx-2 h-px flex-1 ${i < current ? "bg-success" : "bg-border"}`}
                aria-hidden
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function ReviewSection({
  title,
  step,
  rows,
  onEdit,
}: {
  title: string;
  step: number;
  rows: { label: string; value: string }[];
  onEdit: (step: number) => void;
}) {
  return (
    <section className="surface-card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-foreground uppercase">{title}</h2>
        <Button type="button" variant="ghost" size="sm" className="gap-1.5" onClick={() => onEdit(step)}>
          <Pencil className="size-3.5" /> Edit
        </Button>
      </div>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label}>
            <dt className="text-xs text-muted-foreground">{r.label}</dt>
            <dd className="text-sm font-medium text-foreground">{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Result                                                                     */
/* -------------------------------------------------------------------------- */

function ResultCard({
  result,
  input,
  profile,
  onReset,
}: {
  result: LoanPredictionResult;
  input: LoanApplicationInput;
  profile: ApplicantProfile;
  onReset: () => void;
}) {
  const approved = result.prediction === "Y";
  const details = [
    { label: "Applicant Income", value: formatNumber(input.ApplicantIncome) },
    { label: "Loan Amount", value: formatNumber(input.LoanAmount) },
    { label: "Credit History", value: String(input.Credit_History) },
    { label: "Property Area", value: input.Property_Area },
  ];
  const applicant = [
    { label: "Applicant Name", value: profile.fullName },
    { label: "Designation", value: profile.designation },
    { label: "Aadhaar", value: maskAadhaar(profile.aadhaar) },
    { label: "PAN", value: maskPan(profile.pan) },
  ];

  return (
    <section
      className={`surface-card animate-rise overflow-hidden p-0 ${
        approved ? "border-success/40" : "border-danger/40"
      }`}
    >
      <div
        className={`flex flex-col items-center gap-3 px-6 py-10 text-center ${
          approved ? "bg-success-soft" : "bg-danger-soft"
        }`}
      >
        {approved ? (
          <CheckCircle2 className="size-14 text-success" />
        ) : (
          <XCircle className="size-14 text-danger" />
        )}
        <h2
          className={`text-3xl font-bold tracking-tight sm:text-4xl ${
            approved ? "text-success" : "text-danger"
          }`}
        >
          {approved ? "LOAN APPROVED" : "LOAN REJECTED"}
        </h2>
        <p className="text-sm text-muted-foreground">
          Model prediction: <span className="font-semibold">{result.prediction}</span>
          {result.confidence !== null && (
            <>
              {" · "}Confidence:{" "}
              <span className="font-semibold">{(result.confidence * 100).toFixed(1)}%</span>
            </>
          )}
        </p>
      </div>

      <div className="border-b border-border px-6 py-5">
        <p className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Applicant
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {applicant.map((a) => (
            <div key={a.label}>
              <p className="text-xs text-muted-foreground">{a.label}</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">{a.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
        {details.map((d) => (
          <div key={d.label} className="rounded-xl border border-border bg-secondary/60 p-4">
            <p className="text-xs text-muted-foreground">{d.label}</p>
            <p className="mt-1 text-lg font-semibold text-foreground">{d.value}</p>
          </div>
        ))}
      </div>
      <div className="px-6 pb-6">
        <Button onClick={onReset} variant="outline" className="gap-2">
          <RotateCcw className="size-4" /> Try Another Application
        </Button>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

function PredictPage() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    result: LoanPredictionResult;
    input: LoanApplicationInput;
    profile: ApplicantProfile;
  } | null>(null);

  const set = (key: keyof FormState) => (v: string) => {
    setForm((f) => ({ ...f, [key]: v }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  function goTo(i: number) {
    setStep(i);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goNext() {
    const e = validateStep(step, form);
    setErrors(e);
    if (Object.keys(e).length === 0) goTo(Math.min(step + 1, LAST_STEP));
  }

  function resetAll() {
    setResult(null);
    setForm(initialForm);
    setErrors({});
    setConsent(false);
    setStep(0);
    setError(null);
  }

  async function submit() {
    setError(null);
    // Re-validate every step before contacting the model.
    for (let s = 0; s < LAST_STEP; s++) {
      const e = validateStep(s, form);
      if (Object.keys(e).length > 0) {
        setErrors(e);
        goTo(s);
        return;
      }
    }
    if (!consent) {
      setErrors({ consent: "Please confirm the declaration to continue." });
      return;
    }
    // Only the 11 model features go to the model. Identity details stay on this page.
    const payload = toModelPayload(form);
    const profile = toProfile(form);
    setLoading(true);
    try {
      const res = await predictLoanApproval(payload);
      setResult({ result: res, input: payload, profile });
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Prediction failed.");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step < LAST_STEP) goNext();
    else void submit();
  }

  const profilePreview = toProfile(form);

  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Loan Eligibility Checker
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Complete the steps below. Financial, credit and property details are scored by your
            trained AI model; the decision shown is the model&apos;s own output.
          </p>
        </header>

        {!isModelApiConfigured() && (
          <div className="surface-card flex gap-3 border-accent bg-accent/40 p-4 text-sm text-accent-foreground">
            <AlertTriangle className="mt-0.5 size-4.5 shrink-0" />
            <p>
              Model endpoint not connected yet. Add your trained model&apos;s prediction URL as the{" "}
              <code className="font-mono">VITE_LOAN_MODEL_API_URL</code> environment variable and
              this form will call it directly — no other change is needed.
            </p>
          </div>
        )}

        {result ? (
          <ResultCard
            result={result.result}
            input={result.input}
            profile={result.profile}
            onReset={resetAll}
          />
        ) : (
          <form onSubmit={onSubmit} className="space-y-5" noValidate>
            <Stepper current={step} onJump={goTo} />
            <p className="text-xs font-medium text-muted-foreground">
              Step {step + 1} of {STEPS.length} · {STEPS[step]!.label}
            </p>

            {step === 0 && (
              <SectionCard
                title="Applicant Details"
                description="Used to identify the application. These details are not sent to the AI model and do not influence the decision."
              >
                <Field label="Full Name (as on PAN)" error={errors.fullName}>
                  <Input
                    autoComplete="name"
                    placeholder="e.g. Priya Sharma"
                    value={form.fullName}
                    onChange={(e) => set("fullName")(e.target.value)}
                  />
                </Field>
                <Field label="Designation" error={errors.designation}>
                  <Input
                    placeholder="e.g. Software Engineer"
                    value={form.designation}
                    onChange={(e) => set("designation")(e.target.value)}
                  />
                </Field>
                <Field
                  label="Aadhaar Number"
                  error={errors.aadhaar}
                  hint="12 digits. Only the last 4 digits are shown after submission."
                >
                  <Input
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="1234 5678 9012"
                    maxLength={14}
                    value={formatAadhaar(form.aadhaar)}
                    onChange={(e) => set("aadhaar")(e.target.value.replace(/\D/g, "").slice(0, 12))}
                  />
                </Field>
                <Field
                  label="PAN Number"
                  error={errors.pan}
                  hint="Format: ABCDE1234F"
                >
                  <Input
                    autoComplete="off"
                    className="uppercase"
                    placeholder="ABCDE1234F"
                    maxLength={10}
                    value={form.pan}
                    onChange={(e) => set("pan")(normalisePan(e.target.value))}
                  />
                </Field>
              </SectionCard>
            )}

            {step === 1 && (
              <SectionCard title="Personal Information">
                <Field label="Gender">
                  <Pick
                    value={form.Gender}
                    onChange={set("Gender")}
                    options={[
                      { value: "Male", label: "Male" },
                      { value: "Female", label: "Female" },
                    ]}
                  />
                </Field>
                <Field label="Married">
                  <Pick
                    value={form.Married}
                    onChange={set("Married")}
                    options={[
                      { value: "Yes", label: "Yes" },
                      { value: "No", label: "No" },
                    ]}
                  />
                </Field>
                <Field label="Dependents">
                  <Pick
                    value={form.Dependents}
                    onChange={set("Dependents")}
                    options={[
                      { value: "0", label: "0" },
                      { value: "1", label: "1" },
                      { value: "2", label: "2" },
                      { value: "3+", label: "3+" },
                    ]}
                  />
                </Field>
                <Field label="Education">
                  <Pick
                    value={form.Education}
                    onChange={set("Education")}
                    options={[
                      { value: "Graduate", label: "Graduate" },
                      { value: "Not Graduate", label: "Not Graduate" },
                    ]}
                  />
                </Field>
                <Field label="Self Employed">
                  <Pick
                    value={form.Self_Employed}
                    onChange={set("Self_Employed")}
                    options={[
                      { value: "No", label: "No" },
                      { value: "Yes", label: "Yes" },
                    ]}
                  />
                </Field>
              </SectionCard>
            )}

            {step === 2 && (
              <SectionCard title="Financial Information">
                <Field label="Applicant Income" error={errors.ApplicantIncome}>
                  <Input
                    type="number"
                    min="0"
                    placeholder="e.g. 5000"
                    value={form.ApplicantIncome}
                    onChange={(e) => set("ApplicantIncome")(e.target.value)}
                  />
                </Field>
                <Field label="Coapplicant Income" error={errors.CoapplicantIncome}>
                  <Input
                    type="number"
                    min="0"
                    value={form.CoapplicantIncome}
                    onChange={(e) => set("CoapplicantIncome")(e.target.value)}
                  />
                </Field>
                <Field label="Loan Amount (in thousands)" error={errors.LoanAmount}>
                  <Input
                    type="number"
                    min="0"
                    placeholder="e.g. 128"
                    value={form.LoanAmount}
                    onChange={(e) => set("LoanAmount")(e.target.value)}
                  />
                </Field>
                <Field label="Loan Amount Term (months)" error={errors.Loan_Amount_Term}>
                  <Input
                    type="number"
                    min="0"
                    value={form.Loan_Amount_Term}
                    onChange={(e) => set("Loan_Amount_Term")(e.target.value)}
                  />
                </Field>
              </SectionCard>
            )}

            {step === 3 && (
              <SectionCard title="Credit & Property Information">
                <Field label="Credit History">
                  <Pick
                    value={form.Credit_History}
                    onChange={set("Credit_History")}
                    options={[
                      { value: "1", label: "1 — meets guidelines" },
                      { value: "0", label: "0 — does not meet guidelines" },
                    ]}
                  />
                </Field>
                <Field label="Property Area">
                  <Pick
                    value={form.Property_Area}
                    onChange={set("Property_Area")}
                    options={[
                      { value: "Urban", label: "Urban" },
                      { value: "Semiurban", label: "Semiurban" },
                      { value: "Rural", label: "Rural" },
                    ]}
                  />
                </Field>
              </SectionCard>
            )}

            {step === LAST_STEP && (
              <div className="animate-rise space-y-4">
                <ReviewSection
                  title="Applicant Details"
                  step={0}
                  onEdit={goTo}
                  rows={[
                    { label: "Full Name", value: profilePreview.fullName },
                    { label: "Designation", value: profilePreview.designation },
                    { label: "Aadhaar", value: maskAadhaar(profilePreview.aadhaar) },
                    { label: "PAN", value: maskPan(profilePreview.pan) },
                  ]}
                />
                <ReviewSection
                  title="Personal Information"
                  step={1}
                  onEdit={goTo}
                  rows={[
                    { label: "Gender", value: form.Gender },
                    { label: "Married", value: form.Married },
                    { label: "Dependents", value: form.Dependents },
                    { label: "Education", value: form.Education },
                    { label: "Self Employed", value: form.Self_Employed },
                  ]}
                />
                <ReviewSection
                  title="Financial Information"
                  step={2}
                  onEdit={goTo}
                  rows={[
                    { label: "Applicant Income", value: formatNumber(Number(form.ApplicantIncome)) },
                    {
                      label: "Coapplicant Income",
                      value: formatNumber(Number(form.CoapplicantIncome || 0)),
                    },
                    { label: "Loan Amount (thousands)", value: formatNumber(Number(form.LoanAmount)) },
                    { label: "Loan Term (months)", value: form.Loan_Amount_Term },
                  ]}
                />
                <ReviewSection
                  title="Credit & Property"
                  step={3}
                  onEdit={goTo}
                  rows={[
                    {
                      label: "Credit History",
                      value:
                        form.Credit_History === "1" ? "1 — meets guidelines" : "0 — does not meet guidelines",
                    },
                    { label: "Property Area", value: form.Property_Area },
                  ]}
                />

                <div className="surface-card flex items-start gap-3 p-4 text-xs text-muted-foreground">
                  <Lock className="mt-0.5 size-4 shrink-0" />
                  <p>
                    Name, Aadhaar, PAN and designation stay in this browser session. Only the
                    personal, financial, credit and property details above are sent to the AI model.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="flex cursor-pointer items-start gap-3 text-sm text-foreground">
                    <Checkbox
                      checked={consent}
                      onCheckedChange={(c) => {
                        setConsent(c === true);
                        setErrors((e) => ({ ...e, consent: undefined }));
                      }}
                      className="mt-0.5"
                    />
                    <span>
                      I confirm that the details above are correct and I agree to them being used
                      for this loan eligibility check.
                    </span>
                  </label>
                  {errors.consent && (
                    <p role="alert" className="text-xs text-danger">
                      {errors.consent}
                    </p>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div className="surface-card border-danger/40 bg-danger-soft p-4 text-sm text-danger">
                {error}
              </div>
            )}

            <div className="flex items-center gap-3">
              {step > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-12 gap-1.5"
                  onClick={() => goTo(step - 1)}
                  disabled={loading}
                >
                  <ChevronLeft className="size-4" /> Back
                </Button>
              )}
              {step < LAST_STEP ? (
                <Button type="submit" size="lg" className="ml-auto h-12 gap-1.5 px-8">
                  Next <ChevronRight className="size-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="lg"
                  disabled={loading}
                  className="h-14 flex-1 text-base"
                >
                  {loading && <Loader2 className="mr-2 size-5 animate-spin" />}
                  {loading ? "Contacting model…" : "PREDICT LOAN APPROVAL"}
                </Button>
              )}
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
