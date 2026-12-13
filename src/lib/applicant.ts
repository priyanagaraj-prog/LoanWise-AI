/**
 * Applicant identity details (KYC-style information).
 *
 * IMPORTANT: nothing in this file is ever sent to the trained model.
 * The model only receives `LoanApplicationInput` from `loan-model-api.ts`.
 * These fields are used for the application record, validation and display only,
 * and are intentionally kept in memory only (no storage, no logging).
 */

export interface ApplicantProfile {
  fullName: string;
  aadhaar: string; // 12 digits, stored without spaces
  pan: string; // 10 characters, upper-case
  designation: string;
}

/**
 * Set to true to also enforce the Verhoeff checksum that real Aadhaar numbers satisfy.
 * Left off by default so demo / sample numbers can be used while testing the project.
 */
export const ENFORCE_AADHAAR_CHECKSUM = false;

// ---------- Verhoeff checksum (used by Aadhaar) ----------
const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

function verhoeffValid(num: string): boolean {
  let c = 0;
  const digits = num.split("").reverse().map(Number);
  for (let i = 0; i < digits.length; i++) {
    c = D[c]![P[i % 8]![digits[i]!]!]!;
  }
  return c === 0;
}

// ---------- Formatting helpers ----------
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/** "123456789012" -> "1234 5678 9012" */
export function formatAadhaar(value: string): string {
  return digitsOnly(value)
    .slice(0, 12)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function normalisePan(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 10);
}

/** "123456789012" -> "XXXX XXXX 9012" */
export function maskAadhaar(aadhaar: string): string {
  const d = digitsOnly(aadhaar);
  return d.length === 12 ? `XXXX XXXX ${d.slice(8)}` : "—";
}

/** "ABCDE1234F" -> "ABC••••••F" */
export function maskPan(pan: string): string {
  return pan.length === 10 ? `${pan.slice(0, 3)}••••••${pan.slice(9)}` : "—";
}

// ---------- Validators (return an error message, or null when valid) ----------
export function validateFullName(value: string): string | null {
  const v = value.trim().replace(/\s+/g, " ");
  if (!v) return "Enter the applicant's full name.";
  if (v.length < 2 || v.length > 80) return "Name must be between 2 and 80 characters.";
  if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(v)) {
    return "Name can contain only letters, spaces and . ' -";
  }
  return null;
}

export function validateAadhaar(value: string): string | null {
  const d = digitsOnly(value);
  if (!d) return "Enter the 12-digit Aadhaar number.";
  if (d.length !== 12) return "Aadhaar number must be exactly 12 digits.";
  if (/^[01]/.test(d)) return "Aadhaar number cannot start with 0 or 1.";
  if (ENFORCE_AADHAAR_CHECKSUM && !verhoeffValid(d)) {
    return "This Aadhaar number is not valid. Please re-check the digits.";
  }
  return null;
}

// 4th character of a PAN denotes the holder type.
const PAN_HOLDER_TYPES = "PCHFATBLJG";

export function validatePan(value: string): string | null {
  const v = normalisePan(value);
  if (!v) return "Enter the 10-character PAN.";
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v)) {
    return "PAN must look like ABCDE1234F (5 letters, 4 digits, 1 letter).";
  }
  if (!PAN_HOLDER_TYPES.includes(v[3]!)) {
    return "The 4th character of this PAN is not a valid holder type.";
  }
  return null;
}

export function validateDesignation(value: string): string | null {
  const v = value.trim();
  if (!v) return "Enter the applicant's designation (e.g. Software Engineer).";
  if (v.length < 2 || v.length > 60) return "Designation must be between 2 and 60 characters.";
  return null;
}
