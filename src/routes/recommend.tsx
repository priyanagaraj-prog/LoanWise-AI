import { createFileRoute } from "@tanstack/react-router";

import { AnalysisStep } from "@/components/aies/AnalysisStep";
import { DetailsStep } from "@/components/aies/DetailsStep";
import { ProgressSteps } from "@/components/aies/ProgressSteps";
import { ResultsStep } from "@/components/aies/ResultsStep";
import { RoleSelect } from "@/components/aies/RoleSelect";
import { AppLayout } from "@/components/AppLayout";
import { aies, useAies } from "@/lib/aies/store";

export const Route = createFileRoute("/recommend")({
  head: () => ({
    meta: [
      { title: "Get Loan Recommendations | AIES 2.0" },
      {
        name: "description",
        content:
          "Choose your applicant role, enter your details and get personalised, explained loan recommendations with EMI estimates.",
      },
      { property: "og:title", content: "AIES 2.0 – Loan Recommendations" },
      {
        property: "og:description",
        content:
          "AI-assisted loan recommendations for students, salaried and self-employed applicants.",
      },
    ],
  }),
  component: RecommendPage,
});

function RecommendPage() {
  const s = useAies();
  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
        <ProgressSteps
          current={s.step}
          canJumpToResults={s.analysis !== null}
          onJump={(step) => aies.goTo(step)}
        />
        {s.step === "role" && (
          <RoleSelect
            selected={s.role}
            onSelect={aies.setRole}
            onContinue={() => aies.goTo("details")}
          />
        )}
        {s.step === "details" && <DetailsStep />}
        {s.step === "analysis" && <AnalysisStep />}
        {s.step === "results" && <ResultsStep />}
      </div>
    </AppLayout>
  );
}
