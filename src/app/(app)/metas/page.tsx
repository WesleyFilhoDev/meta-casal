import type { Metadata } from "next";
import Link from "next/link";
import { GoalFilters, GoalItem, NewGoalButton } from "@/components/goals";
import { getGoals } from "@/lib/queries";
import { categorySchema, statusSchema } from "@/lib/validation/goals";

export const metadata: Metadata = { title: "Metas" };

export default async function GoalsPage({ searchParams }: PageProps<"/metas">) {
  const params = await searchParams;
  const status = statusSchema.safeParse(params.status).data;
  const category = categorySchema.safeParse(params.categoria).data;
  const goals = await getGoals({ status, category });
  const filtered = Boolean(status || category);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl md:text-4xl">Metas de 2027</h1>
        <NewGoalButton />
      </div>
      <GoalFilters status={status} category={category} />
      {goals.length > 0 ? (
        <ul className="card divide-line divide-y">
          {goals.map((goal) => (
            <GoalItem key={goal.id} goal={goal} />
          ))}
        </ul>
      ) : (
        <div className="card px-5 py-12 text-center">
          <h2 className="text-2xl">{filtered ? "Nenhuma meta com esses filtros" : "O que vocês querem viver em 2027?"}</h2>
          <p className="text-muted mt-2">
            {filtered ? (
              <Link href="/metas" className="text-primary-text font-medium underline underline-offset-4">
                Ver todas as metas
              </Link>
            ) : (
              "Uma viagem, a casa nova, uma mudança de carreira. Criem a primeira meta."
            )}
          </p>
        </div>
      )}
    </div>
  );
}
