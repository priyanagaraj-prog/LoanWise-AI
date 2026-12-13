import { createFileRoute } from "@tanstack/react-router";

import { EmiCalculator } from "@/components/aies/EmiCalculator";
import { AppLayout } from "@/components/AppLayout";

export const Route = createFileRoute("/emi")({
  head: () => ({
    meta: [
      { title: "EMI Calculator | AIES 2.0" },
      {
        name: "description",
        content:
          "Estimate your monthly EMI, total repayment and total interest using the standard reducing-balance formula.",
      },
      { property: "og:title", content: "EMI Calculator" },
      {
        property: "og:description",
        content: "Estimate monthly EMI, total repayment and total interest.",
      },
    ],
  }),
  component: EmiPage,
});

function EmiPage() {
  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            EMI calculator
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter the amount, an annual interest rate and the tenure. Use the rate quoted by your
            lender – this tool does not supply rates.
          </p>
        </header>
        <EmiCalculator heading="Estimate your EMI" />
      </div>
    </AppLayout>
  );
}
