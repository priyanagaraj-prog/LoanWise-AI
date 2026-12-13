import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BadgeIndianRupee,
  CheckCircle2,
  FileBarChart,
  Percent,
  RotateCcw,
  Wallet,
  XCircle,
} from "lucide-react";

import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  applyFilters,
  computeKpis,
  emptyFilters,
  fetchLoanDataset,
  formatNumber,
  groupApproval,
  uniqueValues,
  type Filters,
} from "@/lib/loan-data";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Loan Analytics Dashboard | AI Loan Approval Expert System" },
      {
        name: "description",
        content:
          "Interactive loan portfolio analytics: approval rate, credit history, property area, education and income insights computed live from the loan dataset.",
      },
      { property: "og:title", content: "Loan Analytics Dashboard" },
      {
        property: "og:description",
        content: "Live KPIs and charts computed from the loan application dataset.",
      },
    ],
  }),
  component: DashboardPage,
});

const APPROVED = "var(--success)";
const REJECTED = "var(--danger)";

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "navy",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "navy" | "success" | "danger";
}) {
  const toneClass =
    tone === "success"
      ? "bg-success-soft text-success"
      : tone === "danger"
        ? "bg-danger-soft text-danger"
        : "bg-accent text-accent-foreground";
  return (
    <div className="surface-card animate-rise p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={`flex size-9 items-center justify-center rounded-xl ${toneClass}`}>
          <Icon className="size-4.5" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`surface-card p-5 ${className}`}>
      <header className="mb-4">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </header>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {children as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
  labelFor,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  labelFor?: (v: string) => string;
}) {
  return (
    <div className="min-w-[9.5rem] flex-1">
      <label className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {labelFor ? labelFor(o) : o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--card)",
  fontSize: 12,
  color: "var(--foreground)",
};

function DashboardPage() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const {
    data: rows,
    isLoading,
    error,
  } = useQuery({ queryKey: ["loan-dataset"], queryFn: fetchLoanDataset, staleTime: Infinity });

  const all = useMemo(() => rows ?? [], [rows]);
  const filtered = useMemo(() => applyFilters(all, filters), [all, filters]);
  const kpis = useMemo(() => computeKpis(filtered), [filtered]);

  const statusData = [
    { name: "Approved", value: kpis.approved, color: APPROVED },
    { name: "Rejected", value: kpis.rejected, color: REJECTED },
  ];
  const byCredit = groupApproval(
    filtered,
    (r) =>
      r.Credit_History === null
        ? null
        : r.Credit_History === 1
          ? "Credit History: 1"
          : "Credit History: 0",
    ["Credit History: 1", "Credit History: 0"],
  );
  const byArea = groupApproval(filtered, (r) => r.Property_Area || null, [
    "Urban",
    "Semiurban",
    "Rural",
  ]);
  const byEducation = groupApproval(filtered, (r) => r.Education || null, [
    "Graduate",
    "Not Graduate",
  ]);
  const byGender = groupApproval(filtered, (r) => r.Gender || null, ["Male", "Female"]);
  const scatter = filtered
    .filter((r) => r.LoanAmount !== null)
    .map((r) => ({ income: r.ApplicantIncome, amount: r.LoanAmount as number, s: r.Loan_Status }));

  const update = (key: keyof Filters) => (v: string) => setFilters((f) => ({ ...f, [key]: v }));

  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Loan Portfolio Analytics
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Every KPI and chart is computed live from the loan dataset
              {all.length > 0 && ` · ${formatNumber(filtered.length)} of ${formatNumber(all.length)} records`}
            </p>
          </div>
        </header>

        {error && (
          <div className="surface-card border-danger/40 bg-danger-soft p-4 text-sm text-danger">
            {(error as Error).message}
          </div>
        )}
        {isLoading && <p className="text-sm text-muted-foreground">Loading dataset…</p>}

        {!isLoading && !error && (
          <>
            <section className="surface-card p-4 sm:p-5">
              <div className="flex flex-wrap items-end gap-3">
                <FilterSelect
                  label="Gender"
                  value={filters.gender}
                  options={uniqueValues(all, "Gender")}
                  onChange={update("gender")}
                />
                <FilterSelect
                  label="Education"
                  value={filters.education}
                  options={uniqueValues(all, "Education")}
                  onChange={update("education")}
                />
                <FilterSelect
                  label="Property Area"
                  value={filters.propertyArea}
                  options={uniqueValues(all, "Property_Area")}
                  onChange={update("propertyArea")}
                />
                <FilterSelect
                  label="Credit History"
                  value={filters.creditHistory}
                  options={uniqueValues(all, "Credit_History")}
                  onChange={update("creditHistory")}
                />
                <FilterSelect
                  label="Loan Status"
                  value={filters.loanStatus}
                  options={["Y", "N"]}
                  labelFor={(v) => (v === "Y" ? "Approved (Y)" : "Rejected (N)")}
                  onChange={update("loanStatus")}
                />
                <Button
                  variant="outline"
                  onClick={() => setFilters(emptyFilters)}
                  className="h-10 gap-2"
                >
                  <RotateCcw className="size-4" /> Reset Filters
                </Button>
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <KpiCard
                label="Total Applications"
                value={formatNumber(kpis.total)}
                icon={FileBarChart}
              />
              <KpiCard
                label="Approved Loans"
                value={formatNumber(kpis.approved)}
                icon={CheckCircle2}
                tone="success"
              />
              <KpiCard
                label="Rejected Loans"
                value={formatNumber(kpis.rejected)}
                icon={XCircle}
                tone="danger"
              />
              <KpiCard
                label="Approval Rate"
                value={`${kpis.approvalRate.toFixed(1)}%`}
                icon={Percent}
                hint="Approved ÷ Total applications"
              />
              <KpiCard
                label="Average Applicant Income"
                value={formatNumber(kpis.avgIncome)}
                icon={BadgeIndianRupee}
              />
              <KpiCard
                label="Average Loan Amount"
                value={formatNumber(kpis.avgLoanAmount)}
                icon={Wallet}
                hint="In thousands, as recorded in the dataset"
              />
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Loan Approval Distribution" subtitle="Approved vs rejected share">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="55%"
                    outerRadius="80%"
                    paddingAngle={3}
                  >
                    {statusData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                </PieChart>
              </ChartCard>

              <ChartCard title="Approval by Credit History" subtitle="Credit History 1 vs 0">
                <BarChart data={byCredit}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" fontSize={12} stroke="var(--muted-foreground)" />
                  <YAxis fontSize={12} stroke="var(--muted-foreground)" />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--muted)" }} />
                  <Legend />
                  <Bar dataKey="approved" name="Approved" fill={APPROVED} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="rejected" name="Rejected" fill={REJECTED} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ChartCard>

              <ChartCard title="Approval by Property Area" subtitle="Urban · Semiurban · Rural">
                <BarChart data={byArea}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" fontSize={12} stroke="var(--muted-foreground)" />
                  <YAxis fontSize={12} stroke="var(--muted-foreground)" />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--muted)" }} />
                  <Legend />
                  <Bar dataKey="approved" name="Approved" fill={APPROVED} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="rejected" name="Rejected" fill={REJECTED} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ChartCard>

              <ChartCard title="Approval by Education" subtitle="Graduate vs Not Graduate">
                <BarChart data={byEducation}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" fontSize={12} stroke="var(--muted-foreground)" />
                  <YAxis fontSize={12} stroke="var(--muted-foreground)" />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--muted)" }} />
                  <Legend />
                  <Bar dataKey="approved" name="Approved" fill={APPROVED} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="rejected" name="Rejected" fill={REJECTED} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ChartCard>

              <ChartCard title="Gender-wise Approval" subtitle="Approved vs rejected by gender">
                <BarChart data={byGender}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" fontSize={12} stroke="var(--muted-foreground)" />
                  <YAxis fontSize={12} stroke="var(--muted-foreground)" />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--muted)" }} />
                  <Legend />
                  <Bar dataKey="approved" name="Approved" fill={APPROVED} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="rejected" name="Rejected" fill={REJECTED} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ChartCard>

              <ChartCard
                title="Income vs Loan Amount"
                subtitle="Applicant income (X) against loan amount (Y)"
              >
                <ScatterChart margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    type="number"
                    dataKey="income"
                    name="Applicant Income"
                    fontSize={12}
                    stroke="var(--muted-foreground)"
                  />
                  <YAxis
                    type="number"
                    dataKey="amount"
                    name="Loan Amount"
                    fontSize={12}
                    stroke="var(--muted-foreground)"
                  />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ strokeDasharray: "3 3" }} />
                  <Legend />
                  <Scatter
                    name="Approved"
                    data={scatter.filter((d) => d.s === "Y")}
                    fill={APPROVED}
                  />
                  <Scatter
                    name="Rejected"
                    data={scatter.filter((d) => d.s === "N")}
                    fill={REJECTED}
                  />
                </ScatterChart>
              </ChartCard>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}