import { Check } from "lucide-react";

import type { FlowStep } from "@/lib/aies/types";

const STEPS: { id: FlowStep; label: string }[] = [
  { id: "role", label: "Applicant role" },
  { id: "details", label: "Your details" },
  { id: "analysis", label: "AI analysis" },
  { id: "results", label: "Recommendations" },
];

export function ProgressSteps({
  current,
  onJump,
  canJumpToResults,
}: {
  current: FlowStep;
  onJump: (step: FlowStep) => void;
  canJumpToResults: boolean;
}) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);
  return (
    <nav aria-label="Progress">
      <ol className="flex items-center gap-1 sm:gap-2">
        {STEPS.map((s, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          const clickable =
            (done && (s.id === "role" || s.id === "details")) ||
            (s.id === "results" && canJumpToResults && !active && current !== "analysis");
          return (
            <li key={s.id} className="flex flex-1 items-center gap-1 sm:gap-2 last:flex-none">
              <button
                type="button"
                disabled={!clickable}
                onClick={() => onJump(s.id)}
                aria-current={active ? "step" : undefined}
                className="flex items-center gap-2 disabled:cursor-default"
              >
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${
                    done
                      ? "border-teal-600 bg-teal-600 text-white"
                      : active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  {done ? <Check className="size-4" aria-hidden="true" /> : i + 1}
                </span>
                <span
                  className={`hidden text-xs font-medium md:inline ${
                    active ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {s.label}
                </span>
              </button>
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`h-px flex-1 ${i < currentIndex ? "bg-teal-600" : "bg-border"}`}
                />
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs font-medium text-muted-foreground md:hidden">
        Step {currentIndex + 1} of {STEPS.length}: {STEPS[currentIndex]?.label}
      </p>
    </nav>
  );
}
