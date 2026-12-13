/**
 * Tiny in-memory store for the AIES 2.0 journey (role, forms, analysis result, current stage).
 * Uses React's built-in useSyncExternalStore – no extra dependency. Nothing is persisted to
 * browser storage, so personal details are gone when the tab is closed or the journey is reset.
 */
import { useSyncExternalStore } from "react";

import type {
  AnalysisResult,
  ApplicantRole,
  CoApplicantForm,
  FlowStep,
  ModelExtras,
  SalariedForm,
  SelfEmployedForm,
  StudentForm,
} from "./types.ts";

export interface AiesState {
  step: FlowStep;
  role: ApplicantRole | null;
  student: StudentForm;
  salaried: SalariedForm;
  selfEmployed: SelfEmployedForm;
  includeModelCheck: boolean;
  modelExtras: ModelExtras;
  /** Optional user-entered illustrative interest rate (%), kept as typed text. */
  illustrativeRate: string;
  analysis: AnalysisResult | null;
}

export const emptyStudent = (): StudentForm => ({
  displayName: "",
  course: "",
  institution: "",
  institutionLocation: "",
  studyDestination: "",
  admissionStatus: "",
  tuitionFees: "",
  otherExpenses: "",
  scholarship: "",
  familyContribution: "",
  otherFunding: "",
  requestedAmount: "",
  tenureYears: "",
  hasCoApplicant: false,
  coApplicant: { relationship: "", occupation: "", monthlyIncome: "", monthlyObligations: "" },
});

export const emptySalaried = (): SalariedForm => ({
  employmentType: "",
  employerCategory: "",
  monthlyIncome: "",
  monthlyObligations: "",
  requestedAmount: "",
  tenureYears: "",
  loanPurpose: "",
});

export const emptySelfEmployed = (): SelfEmployedForm => ({
  businessType: "",
  operatingYears: "",
  incomeAmount: "",
  incomePeriod: "monthly",
  monthlyObligations: "",
  requestedAmount: "",
  tenureYears: "",
  loanPurpose: "",
});

export const emptyExtras = (): ModelExtras => ({
  gender: "",
  married: "",
  dependents: "",
  education: "",
  creditHistory: "",
  propertyArea: "",
});

const initialState = (): AiesState => ({
  step: "role",
  role: null,
  student: emptyStudent(),
  salaried: emptySalaried(),
  selfEmployed: emptySelfEmployed(),
  includeModelCheck: false,
  modelExtras: emptyExtras(),
  illustrativeRate: "",
  analysis: null,
});

let state: AiesState = initialState();
const SERVER_STATE: AiesState = initialState();
const listeners = new Set<() => void>();

function set(next: AiesState) {
  state = next;
  listeners.forEach((l) => l());
}

export const aies = {
  getState: (): AiesState => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  setRole(role: ApplicantRole) {
    // Switching role keeps each role's own form, but results from a previous run are discarded.
    set({ ...state, role, analysis: null });
  },
  goTo(step: FlowStep) {
    set({ ...state, step });
  },
  patchStudent(patch: Partial<StudentForm>) {
    set({ ...state, student: { ...state.student, ...patch }, analysis: null });
  },
  patchCoApplicant(patch: Partial<CoApplicantForm>) {
    set({
      ...state,
      student: { ...state.student, coApplicant: { ...state.student.coApplicant, ...patch } },
      analysis: null,
    });
  },
  patchSalaried(patch: Partial<SalariedForm>) {
    set({ ...state, salaried: { ...state.salaried, ...patch }, analysis: null });
  },
  patchSelfEmployed(patch: Partial<SelfEmployedForm>) {
    set({ ...state, selfEmployed: { ...state.selfEmployed, ...patch }, analysis: null });
  },
  setIncludeModelCheck(value: boolean) {
    set({ ...state, includeModelCheck: value, analysis: null });
  },
  patchExtras(patch: Partial<ModelExtras>) {
    set({ ...state, modelExtras: { ...state.modelExtras, ...patch }, analysis: null });
  },
  setIllustrativeRate(value: string) {
    set({ ...state, illustrativeRate: value });
  },
  setAnalysis(analysis: AnalysisResult | null) {
    set({ ...state, analysis });
  },
  replaceForm(
    role: ApplicantRole,
    forms: { student?: StudentForm; salaried?: SalariedForm; selfEmployed?: SelfEmployedForm },
  ) {
    set({
      ...state,
      role,
      student: forms.student ?? state.student,
      salaried: forms.salaried ?? state.salaried,
      selfEmployed: forms.selfEmployed ?? state.selfEmployed,
      analysis: null,
    });
  },
  /** Clears everything and returns to role selection. */
  reset() {
    set(initialState());
  },
};

export function useAies(): AiesState {
  return useSyncExternalStore(aies.subscribe, aies.getState, () => SERVER_STATE);
}
