/**
 * Component 2: wrapper around the EXISTING Random Forest model API.
 *
 * The API call is injected so this module stays testable and independent of the network.
 * It never fabricates a prediction: every failure becomes an explicit, non-success state,
 * and the recommendation engine keeps working regardless.
 */
import type { LoanApplicationInput } from "../loan-model-api.ts";
import { buildModelInput, extrasComplete, STUDENT_MODEL_REASON } from "./model-input.ts";
import type { ApplicantProfile, ModelCheckState, ModelExtras } from "./types.ts";

export interface ModelCheckDeps {
  predict: (
    input: LoanApplicationInput,
    options: { signal: AbortSignal },
  ) => Promise<{ prediction: "Y" | "N"; confidence: number | null }>;
  isConfigured: () => boolean;
  timeoutMs: number;
}

export const DEFAULT_MODEL_TIMEOUT_MS = 12_000;

export async function runModelCheck(params: {
  profile: ApplicantProfile;
  include: boolean;
  extras: ModelExtras;
  deps: ModelCheckDeps;
}): Promise<ModelCheckState> {
  const { profile, include, extras, deps } = params;

  if (profile.role === "student") {
    return { status: "not_applicable", reason: STUDENT_MODEL_REASON };
  }
  if (!include) {
    return {
      status: "skipped",
      reason: "You chose not to include the optional AI approval-likelihood check.",
    };
  }
  if (!extrasComplete(extras)) {
    return {
      status: "skipped",
      reason: "Some details the trained model needs were not provided, so the check was skipped.",
    };
  }
  if (!deps.isConfigured()) {
    return {
      status: "not_configured",
      reason:
        "The model API endpoint is not configured (VITE_LOAN_MODEL_API_URL). Recommendations are unaffected.",
    };
  }
  const input = buildModelInput(profile, extras);
  if (!input) {
    return {
      status: "skipped",
      reason: "The profile could not be mapped to the model's input features.",
    };
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve("timeout");
    }, deps.timeoutMs);
  });

  try {
    const outcome = await Promise.race([
      deps.predict(input, { signal: controller.signal }),
      timeout,
    ]);
    if (outcome === "timeout") {
      return {
        status: "timeout",
        reason: "The model service did not respond in time. Recommendations are unaffected.",
      };
    }
    if (outcome.prediction !== "Y" && outcome.prediction !== "N") {
      return {
        status: "invalid_response",
        reason: "The model returned a prediction in an unexpected format.",
      };
    }
    const c = outcome.confidence;
    const confidence = typeof c === "number" && Number.isFinite(c) && c >= 0 && c <= 1 ? c : null;
    return { status: "success", prediction: outcome.prediction, confidence };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    if (controller.signal.aborted) {
      return {
        status: "timeout",
        reason: "The model service did not respond in time. Recommendations are unaffected.",
      };
    }
    if (/valid JSON|Unexpected model response/i.test(message)) {
      return {
        status: "invalid_response",
        reason: "The model returned a response this app could not read.",
      };
    }
    return {
      status: "unavailable",
      reason: "The model service could not be reached. Recommendations are unaffected.",
    };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
