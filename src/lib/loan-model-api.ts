/**
 * Integration layer for the EXISTING, already-trained loan approval model.
 *
 * Point the frontend at your model service by setting the endpoint URL in
 * `VITE_LOAN_MODEL_API_URL` (e.g. https://your-model-host/predict).
 * No model logic, no mock predictions and no fallbacks live in this file:
 * the response shown in the UI is exactly what your model returns.
 */

export interface LoanApplicationInput {
  Gender: string;
  Married: string;
  Dependents: string;
  Education: string;
  Self_Employed: string;
  ApplicantIncome: number;
  CoapplicantIncome: number;
  LoanAmount: number;
  Loan_Amount_Term: number;
  Credit_History: number;
  Property_Area: string;
}

export interface LoanPredictionResult {
  prediction: "Y" | "N";
  confidence: number | null;
  raw: unknown;
}

export const MODEL_API_URL: string =
  (import.meta.env['VITE_LOAN_MODEL_API_URL'] as string | undefined) ?? "";

export function isModelApiConfigured(): boolean {
  return MODEL_API_URL.trim().length > 0;
}

function normalisePrediction(value: unknown): "Y" | "N" | null {
  if (typeof value === "number") return value === 1 ? "Y" : value === 0 ? "N" : null;
  if (typeof value === "boolean") return value ? "Y" : "N";
  if (typeof value === "string") {
    const v = value.trim().toUpperCase();
    if (["Y", "YES", "1", "APPROVED", "APPROVE", "TRUE"].includes(v)) return "Y";
    if (["N", "NO", "0", "REJECTED", "REJECT", "FALSE"].includes(v)) return "N";
  }
  return null;
}

function normaliseConfidence(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  return n > 1 ? n / 100 : n;
}

/** Sends the application to the existing trained model API and returns its response. */
export async function predictLoanApproval(
  input: LoanApplicationInput,
  options?: { signal?: AbortSignal },
): Promise<LoanPredictionResult> {
  if (!isModelApiConfigured()) {
    throw new Error(
      "Model API endpoint is not configured. Set VITE_LOAN_MODEL_API_URL to your trained model's prediction endpoint.",
    );
  }

  let res: Response;
  try {
    res = await fetch(MODEL_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      ...(options?.signal ? { signal: options.signal } : {}),
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("The model API request timed out or was cancelled.");
    }
    throw new Error(
      "Could not reach the model API. Check that the endpoint is running and allows requests from this app (CORS).",
    );
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Model API responded with ${res.status}. ${detail.slice(0, 200)}`.trim());
  }

  const data: unknown = await res.json().catch(() => {
    throw new Error("Model API returned a response that is not valid JSON.");
  });

  const obj = (data ?? {}) as Record<string, unknown>;
  const prediction = normalisePrediction(
    obj['prediction'] ?? obj['Loan_Status'] ?? obj['result'] ?? obj['label'] ?? data,
  );

  if (!prediction) {
    throw new Error(
      'Unexpected model response. Expected a payload such as {"prediction": "Y", "confidence": 0.92}.',
    );
  }

  const confidence = normaliseConfidence(
    obj['confidence'] ?? obj['probability'] ?? obj['score'] ?? null,
  );

  return { prediction, confidence, raw: data };
}