export interface LoanRecord {
  Loan_ID: string;
  Gender: string;
  Married: string;
  Dependents: string;
  Education: string;
  Self_Employed: string;
  ApplicantIncome: number;
  CoapplicantIncome: number;
  LoanAmount: number | null;
  Loan_Amount_Term: number | null;
  Credit_History: number | null;
  Property_Area: string;
  Loan_Status: "Y" | "N";
}

export const DATASET_URL = "/data/loan_data.csv";

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i] as string;
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === "," && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

function num(v: string): number | null {
  if (v === "" || v.toLowerCase() === "na" || v.toLowerCase() === "nan") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function parseLoanCsv(text: string): LoanRecord[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const header = splitCsvLine(lines[0] ?? "");
  const idx = (name: string) => header.indexOf(name);
  const records: LoanRecord[] = [];

  for (let i = 1; i < lines.length; i++) {
    const c = splitCsvLine(lines[i] ?? "");
    const get = (name: string) => {
      const j = idx(name);
      return j >= 0 ? (c[j] ?? "") : "";
    };
    const rawStatus = get("Loan_Status").toUpperCase();
    const status: "Y" | "N" | null =
      rawStatus === "Y" || rawStatus === "1"
        ? "Y"
        : rawStatus === "N" || rawStatus === "0"
          ? "N"
          : null;
    if (!status) continue;

    records.push({
      Loan_ID: get("Loan_ID"),
      Gender: get("Gender"),
      Married: get("Married"),
      Dependents: get("Dependents"),
      Education: get("Education"),
      Self_Employed: get("Self_Employed"),
      ApplicantIncome: num(get("ApplicantIncome")) ?? 0,
      CoapplicantIncome: num(get("CoapplicantIncome")) ?? 0,
      LoanAmount: num(get("LoanAmount")),
      Loan_Amount_Term: num(get("Loan_Amount_Term")),
      Credit_History: num(get("Credit_History")),
      Property_Area: get("Property_Area"),
      Loan_Status: status,
    });
  }
  return records;
}

export async function fetchLoanDataset(): Promise<LoanRecord[]> {
  const res = await fetch(DATASET_URL);
  if (!res.ok) throw new Error(`Unable to load dataset (${res.status})`);
  return parseLoanCsv(await res.text());
}

export interface Filters {
  gender: string;
  education: string;
  propertyArea: string;
  creditHistory: string;
  loanStatus: string;
}

export const emptyFilters: Filters = {
  gender: "all",
  education: "all",
  propertyArea: "all",
  creditHistory: "all",
  loanStatus: "all",
};

export function applyFilters(rows: LoanRecord[], f: Filters): LoanRecord[] {
  return rows.filter((r) => {
    if (f.gender !== "all" && r.Gender !== f.gender) return false;
    if (f.education !== "all" && r.Education !== f.education) return false;
    if (f.propertyArea !== "all" && r.Property_Area !== f.propertyArea) return false;
    if (f.creditHistory !== "all" && String(r.Credit_History ?? "") !== f.creditHistory)
      return false;
    if (f.loanStatus !== "all" && r.Loan_Status !== f.loanStatus) return false;
    return true;
  });
}

export function uniqueValues(rows: LoanRecord[], key: keyof LoanRecord): string[] {
  const set = new Set<string>();
  rows.forEach((r) => {
    const v = r[key];
    if (v !== null && v !== undefined && String(v) !== "") set.add(String(v));
  });
  return Array.from(set).sort();
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function computeKpis(rows: LoanRecord[]) {
  const total = rows.length;
  const approved = rows.filter((r) => r.Loan_Status === "Y").length;
  const rejected = total - approved;
  return {
    total,
    approved,
    rejected,
    approvalRate: total ? (approved / total) * 100 : 0,
    avgIncome: mean(rows.map((r) => r.ApplicantIncome)),
    avgLoanAmount: mean(
      rows.filter((r) => r.LoanAmount !== null).map((r) => r.LoanAmount as number),
    ),
  };
}

export function groupApproval(
  rows: LoanRecord[],
  keyFn: (r: LoanRecord) => string | null,
  order?: string[],
) {
  const map = new Map<string, { name: string; approved: number; rejected: number }>();
  rows.forEach((r) => {
    const k = keyFn(r);
    if (k === null) return;
    const entry = map.get(k) ?? { name: k, approved: 0, rejected: 0 };
    if (r.Loan_Status === "Y") entry.approved++;
    else entry.rejected++;
    map.set(k, entry);
  });
  const list = Array.from(map.values());
  if (order) {
    list.sort((a, b) => {
      const ia = order.indexOf(a.name);
      const ib = order.indexOf(b.name);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  } else {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }
  return list;
}

export const formatNumber = (n: number) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);