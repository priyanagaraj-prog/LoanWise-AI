import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Loader2,
  MinusCircle,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { recommend } from "@/lib/aies/engine";
import { formatINR, formatMonths } from "@/lib/aies/format";
import { DEFAULT_MODEL_TIMEOUT_MS, runModelCheck } from "@/lib/aies/model-check";
import {
  ADMISSION_OPTIONS,
  BUSINESS_TYPE_OPTIONS,
  DESTINATION_OPTIONS,
  EMPLOYMENT_OPTIONS,
  SALARIED_PURPOSES,
  SELF_EMPLOYED_PURPOSES,
  labelFor,
} from "@/lib/aies/options";
import { buildProfile } from "@/lib/aies/profile";
import { aies, useAies } from "@/lib/aies/store";
import { ROLE_LABEL, type ApplicantProfile, type ModelCheckState } from "@/lib/aies/types";
import { isModelApiConfigured, predictLoanApproval } from "@/lib/loan-model-api";

type StageStatus = "pending" | "running" | "done" | "skipped" | "failed";
interface Stages {
  profile: StageStatus;
  engine: StageStatus;
  model: StageStatus;
}

function StageIcon({ status }: { status: StageStatus }) {
  if (status === "running")
    return <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />;
  if (status === "done") return <CheckCircle2 className="size-4 text-success" aria-hidden="true" />;
  if (status === "skipped")
    return <MinusCircle className="size-4 text-muted-foreground" aria-hidden="true" />;
  if (status === "failed")
    return <AlertTriangle className="size-4 text-amber-600" aria-hidden="true" />;
  return <CircleDashed className="size-4 text-muted-foreground" aria-hidden="true" />;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground">{value || "—"}</dd>
    </div>
  );
}

function modelStageStatus(m: ModelCheckState): StageStatus {
  if (m.status === "success") return "done";
  if (m.status === "not_applicable" || m.status === "skipped") return "skipped";
  return "failed";
}

export function AnalysisStep() {
  const s = useAies();
  const [stages, setStages] = useState<Stages>({
    profile: "running",
    engine: "pending",
    model: "pending",
  });
  const [fatal, setFatal] = useState<string | null>(null);

  const profile: ApplicantProfile | null = useMemo(
    () =>
      s.role
        ? buildProfile(s.role, {
            student: s.student,
            salaried: s.salaried,
            selfEmployed: s.selfEmployed,
          })
        : null,
    [s.role, s.student, s.salaried, s.selfEmployed],
  );

  useEffect(() => {
    let cancelled = false;
    const st = aies.getState();

    async function run() {
      if (!st.role) {
        setFatal("No applicant role was selected.");
        return;
      }
      const p = buildProfile(st.role, {
        student: st.student,
        salaried: st.salaried,
        selfEmployed: st.selfEmployed,
      });
      if (!p) {
        setFatal(
          "Some required details are missing or invalid. Please go back and complete the form.",
        );
        return;
      }
      setStages({ profile: "done", engine: "running", model: "pending" });

      let engine;
      try {
        engine = recommend(p);
      } catch {
        if (!cancelled) setFatal("The recommendation engine could not process these details.");
        return;
      }
      if (cancelled) return;
      const modelWillRun = st.role !== "student" && st.includeModelCheck;
      setStages({ profile: "done", engine: "done", model: modelWillRun ? "running" : "skipped" });

      const model = await runModelCheck({
        profile: p,
        include: st.includeModelCheck,
        extras: st.modelExtras,
        deps: {
          predict: predictLoanApproval,
          isConfigured: isModelApiConfigured,
          timeoutMs: DEFAULT_MODEL_TIMEOUT_MS,
        },
      });
      if (cancelled) return;
      setStages({ profile: "done", engine: "done", model: modelStageStatus(model) });
      aies.setAnalysis({ profile: p, engine, model, completedAt: Date.now() });
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  const analysis = s.analysis;
  const done = analysis !== null;
  const role = s.role;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          AI analysis
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your details are matched against the loan catalogue. The optional approval model, if you
          chose it, runs separately and never changes the list of recommendations.
        </p>
      </div>

      {fatal ? (
        <div
          role="alert"
          className="surface-card flex gap-3 border-danger/40 bg-danger-soft p-5 text-sm text-danger"
        >
          <XCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div className="space-y-3">
            <p>{fatal}</p>
            <Button variant="outline" onClick={() => aies.goTo("details")}>
              Back to details
            </Button>
          </div>
        </div>
      ) : (
        <section className="surface-card p-5 sm:p-6" aria-live="polite">
          <div className="flex items-center gap-3">
            {done ? (
              <CheckCircle2 className="size-6 text-success" aria-hidden="true" />
            ) : (
              <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
            )}
            <h2 className="text-base font-semibold text-foreground">
              {done ? "Analysis complete" : "Analysing your details…"}
            </h2>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li className="flex items-center gap-2.5">
              <StageIcon status={stages.profile} /> Preparing your details
            </li>
            <li className="flex items-center gap-2.5">
              <StageIcon status={stages.engine} /> Evaluating loan options against published
              criteria
            </li>
            <li className="flex items-center gap-2.5">
              <StageIcon status={stages.model} />
              {stages.model === "skipped"
                ? "Optional approval-model check (not used)"
                : "Optional approval-model check"}
              {stages.model === "running" && (
                <span className="text-xs text-muted-foreground">– this can take a few seconds</span>
              )}
            </li>
          </ul>
        </section>
      )}

      {profile && role && (
        <section className="surface-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">Your submission</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Row label="Applicant role" value={ROLE_LABEL[role]} />
            <Row
              label="Loan purpose"
              value={
                role === "student"
                  ? "Education"
                  : labelFor(
                      role === "salaried" ? SALARIED_PURPOSES : SELF_EMPLOYED_PURPOSES,
                      profile.purpose,
                    )
              }
            />
            <Row label="Requested amount" value={formatINR(profile.requestedAmount)} />
            <Row label="Preferred tenure" value={formatMonths(profile.tenureMonths)} />
            {role === "student" && (
              <>
                <Row label="Course" value={s.student.course} />
                <Row
                  label="Institution"
                  value={`${s.student.institution}, ${s.student.institutionLocation}`}
                />
                <Row
                  label="Study destination"
                  value={labelFor(DESTINATION_OPTIONS, s.student.studyDestination)}
                />
                <Row
                  label="Admission status"
                  value={labelFor(ADMISSION_OPTIONS, s.student.admissionStatus)}
                />
                <Row
                  label="Co-applicant"
                  value={
                    s.student.hasCoApplicant
                      ? `${s.student.coApplicant.relationship} (${s.student.coApplicant.occupation})`
                      : "None added"
                  }
                />
              </>
            )}
            {role === "salaried" && (
              <>
                <Row
                  label="Employment type"
                  value={labelFor(EMPLOYMENT_OPTIONS, s.salaried.employmentType)}
                />
                <Row label="Monthly income" value={formatINR(profile.monthlyIncome ?? 0)} />
                <Row
                  label="Existing monthly obligations"
                  value={formatINR(profile.monthlyObligations ?? 0)}
                />
              </>
            )}
            {role === "self_employed" && (
              <>
                <Row
                  label="Business type"
                  value={labelFor(BUSINESS_TYPE_OPTIONS, s.selfEmployed.businessType)}
                />
                <Row
                  label="Operating duration"
                  value={`${profile.selfEmployed?.operatingYears ?? 0} years`}
                />
                <Row
                  label="Monthly business income (approx.)"
                  value={formatINR(profile.monthlyIncome ?? 0)}
                />
                <Row
                  label="Existing monthly obligations"
                  value={formatINR(profile.monthlyObligations ?? 0)}
                />
              </>
            )}
          </dl>

          {profile.student && (
            <div className="mt-5 rounded-xl border border-border bg-secondary/40 p-4 text-sm">
              <p className="font-medium text-foreground">Funding gap calculation</p>
              <p className="mt-1 text-muted-foreground">
                {formatINR(profile.student.fundingGap.totalExpenses)} expenses −{" "}
                {formatINR(profile.student.fundingGap.totalFunding)} funding ={" "}
                <span className="font-semibold text-foreground">
                  {formatINR(profile.student.fundingGap.gap)}
                </span>{" "}
                still needed
                {profile.student.fundingGap.surplus > 0 &&
                  ` (funding exceeds expenses by ${formatINR(profile.student.fundingGap.surplus)})`}
              </p>
            </div>
          )}
        </section>
      )}

      {analysis && (
        <section className="surface-card p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">Catalogue evaluation</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {analysis.engine.consideredCount} option
            {analysis.engine.consideredCount === 1 ? "" : "s"} in the catalogue apply to your role.{" "}
            <span className="font-medium text-foreground">
              {analysis.engine.recommendations.length}
            </span>{" "}
            match your purpose and the published criteria you can currently be checked against;{" "}
            <span className="font-medium text-foreground">{analysis.engine.excluded.length}</span>{" "}
            did not.
          </p>
          {analysis.model.status !== "success" && (
            <p className="mt-2 text-sm text-muted-foreground">
              Approval model: {"reason" in analysis.model ? analysis.model.reason : ""}
            </p>
          )}
        </section>
      )}

      <div className="flex items-center justify-between gap-3 pt-1">
        <Button variant="outline" size="lg" className="h-12" onClick={() => aies.goTo("details")}>
          Back to details
        </Button>
        <Button
          size="lg"
          className="h-12 px-8"
          disabled={!done}
          onClick={() => aies.goTo("results")}
        >
          View recommended loans
        </Button>
      </div>
    </div>
  );
}
