"use server";

import { revalidatePath } from "next/cache";
import { fail, invalid, OK, type ActionResult } from "@/lib/action-result";
import { isoToDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { requireSpace } from "@/lib/space";
import { goalSchema, statusSchema } from "@/lib/validation/goals";
import { id as idSchema } from "@/lib/validation/common";

const NOT_FOUND = "Esta meta não existe mais. Recarregue a página.";

function refresh() {
  revalidatePath("/");
  revalidatePath("/metas");
}

/** Cria a meta, ou edita quando `goalId` é informado. */
export async function saveGoal(goalId: string | null, input: Record<string, unknown>): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = { ...parsed.data, targetDate: isoToDate(parsed.data.targetDate) };
  if (goalId === null) {
    await db.goal.create({ data: { ...data, coupleSpaceId: spaceId } });
  } else {
    const { count } = await db.goal.updateMany({
      where: { id: idSchema.parse(goalId), coupleSpaceId: spaceId },
      data,
    });
    if (!count) return fail(NOT_FOUND);
  }
  refresh();
  return OK;
}

export async function setGoalStatus(goalId: string, status: string): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  const parsed = statusSchema.safeParse(status);
  if (!parsed.success) return fail("Escolha um status válido.");
  const { count } = await db.goal.updateMany({
    where: { id: idSchema.parse(goalId), coupleSpaceId: spaceId },
    data: { status: parsed.data },
  });
  if (!count) return fail(NOT_FOUND);
  refresh();
  return OK;
}

export async function deleteGoal(goalId: string): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  await db.goal.deleteMany({ where: { id: idSchema.parse(goalId), coupleSpaceId: spaceId } });
  refresh();
  return OK;
}
