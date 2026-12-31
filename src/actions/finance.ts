"use server";

import { revalidatePath } from "next/cache";
import { fail, invalid, OK, type ActionResult } from "@/lib/action-result";
import { GOAL_YEAR } from "@/lib/constants";
import { isoToDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { requireSpace } from "@/lib/space";
import { id as idSchema } from "@/lib/validation/common";
import { contributionSchema, financialGoalSchema } from "@/lib/validation/finance";

function refresh() {
  revalidatePath("/");
  revalidatePath("/financeiro");
}

export async function saveFinancialGoal(input: Record<string, unknown>): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  const parsed = financialGoalSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { target, ...rest } = parsed.data;
  const data = { ...rest, targetCents: target };
  await db.financialGoal.upsert({
    where: { coupleSpaceId_year: { coupleSpaceId: spaceId, year: GOAL_YEAR } },
    create: { ...data, coupleSpaceId: spaceId, year: GOAL_YEAR },
    update: data,
  });
  refresh();
  return OK;
}

/** Registra o aporte, ou edita quando `contributionId` é informado. */
export async function saveContribution(
  contributionId: string | null,
  input: Record<string, unknown>,
): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  const parsed = contributionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { amount, date, contributorId, note } = parsed.data;

  if (contributorId) {
    const member = await db.user.count({ where: { id: contributorId, coupleSpaceId: spaceId } });
    if (!member) return { ok: false, errors: { contributorId: ["Escolha alguém do espaço de vocês"] } };
  }

  const data = { amountCents: amount, date: isoToDate(date), contributorId, note };
  if (contributionId === null) {
    const goal = await db.financialGoal.findUnique({
      where: { coupleSpaceId_year: { coupleSpaceId: spaceId, year: GOAL_YEAR } },
      select: { id: true },
    });
    if (!goal) return fail("Defina a meta financeira antes de registrar aportes.");
    await db.contribution.create({ data: { ...data, financialGoalId: goal.id } });
  } else {
    const { count } = await db.contribution.updateMany({
      where: { id: idSchema.parse(contributionId), financialGoal: { coupleSpaceId: spaceId } },
      data,
    });
    if (!count) return fail("Este aporte não existe mais. Recarregue a página.");
  }
  refresh();
  return OK;
}

export async function deleteContribution(contributionId: string): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  await db.contribution.deleteMany({
    where: { id: idSchema.parse(contributionId), financialGoal: { coupleSpaceId: spaceId } },
  });
  refresh();
  return OK;
}
