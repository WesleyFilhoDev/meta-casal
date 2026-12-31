import type { Metadata } from "next";
import { ContributionList, FinancialGoalButton, NewContributionButton } from "@/components/finance";
import { FinanceSummary } from "@/components/finance-summary";
import { getContributionOptions } from "@/lib/contribution-options";
import { getFinance } from "@/lib/queries";

export const metadata: Metadata = { title: "Finanças" };

export default async function FinancePage() {
  const [finance, options] = await Promise.all([getFinance(), getContributionOptions()]);

  if (!finance)
    return (
      <div className="space-y-6">
        <h1 className="text-3xl md:text-4xl">Meta financeira</h1>
        <div className="card px-5 py-12 text-center">
          <h2 className="text-2xl">Quanto vocês querem juntar em 2027?</h2>
          <p className="text-muted mt-2 mb-6">Definam um valor e registrem cada aporte para ver a barra crescer.</p>
          <FinancialGoalButton />
        </div>
      </div>
    );

  const { goal, totalCents, contributions } = finance;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl break-words md:text-4xl">{goal.title}</h1>
          {goal.description && <p className="text-muted mt-1 break-words whitespace-pre-line">{goal.description}</p>}
        </div>
        <FinancialGoalButton goal={goal} />
      </div>
      <section className="card p-5 sm:p-6" aria-label="Resumo">
        <FinanceSummary totalCents={totalCents} targetCents={goal.targetCents} />
      </section>
      <section className="card p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl">Aportes</h2>
          <NewContributionButton options={options} />
        </div>
        <ContributionList contributions={contributions} options={options} />
      </section>
    </div>
  );
}
