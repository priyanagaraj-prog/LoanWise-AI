import { Briefcase, GraduationCap, Store, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ApplicantRole } from "@/lib/aies/types";

const ROLES: {
  id: ApplicantRole;
  title: string;
  icon: LucideIcon;
  description: string;
  hint: string;
}[] = [
  {
    id: "student",
    title: "Student",
    icon: GraduationCap,
    description: "For applicants seeking education loans for a course or degree.",
    hint: "No personal income or credit history is required to see options.",
  },
  {
    id: "salaried",
    title: "Salaried Applicant",
    icon: Briefcase,
    description: "For applicants earning a regular salary from an employer.",
    hint: "Home, vehicle, personal and other purposes.",
  },
  {
    id: "self_employed",
    title: "Self-employed Applicant",
    icon: Store,
    description: "For applicants earning income through a business or self-employment.",
    hint: "Working capital, equipment, expansion and more.",
  },
];

export function RoleSelect({
  selected,
  onSelect,
  onContinue,
}: {
  selected: ApplicantRole | null;
  onSelect: (role: ApplicantRole) => void;
  onContinue: () => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Who is applying?
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose the option that best describes the applicant. The next form and the loan options
          shown at the end depend on this choice.
        </p>
      </div>

      <div role="radiogroup" aria-label="Applicant role" className="grid gap-4 md:grid-cols-3">
        {ROLES.map(({ id, title, icon: Icon, description, hint }) => {
          const active = selected === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(id)}
              className={`surface-card flex h-full flex-col items-start gap-3 p-5 text-left transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                active
                  ? "border-teal-600 ring-2 ring-teal-600/30"
                  : "hover:-translate-y-0.5 hover:border-primary/40"
              }`}
            >
              <span
                className={`flex size-11 items-center justify-center rounded-xl ${
                  active ? "bg-teal-600 text-white" : "bg-accent text-accent-foreground"
                }`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="text-lg font-semibold text-foreground">{title}</span>
              <span className="text-sm text-muted-foreground">{description}</span>
              <span className="text-xs text-muted-foreground/80">{hint}</span>
              <span
                className={`mt-auto inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                  active ? "bg-teal-600 text-white" : "bg-secondary text-secondary-foreground"
                }`}
              >
                {active ? "Selected" : "Select"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button size="lg" disabled={!selected} onClick={onContinue} className="h-12 px-8">
          Continue
        </Button>
      </div>
    </div>
  );
}
