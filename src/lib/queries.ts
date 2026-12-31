import "server-only";
import { GOAL_YEAR } from "./constants";
import { dateToIso } from "./dates";
import { db } from "./db";
import { requireSpace } from "./space";
import type { GoalCategory, GoalStatus } from "./validation/goals";

export type GoalView = {
  id: string;
  title: string;
  description: string | null;
  category: GoalCategory;
  status: GoalStatus;
  targetDate: string;
};

export type ContributionView = {
  id: string;
  amountCents: number;
  date: string;
  note: string | null;
  contributorId: string | null;
  contributorName: string;
};

export async function getGoals(
  filter: { status?: GoalStatus; category?: GoalCategory } = {},
  take?: number,
): Promise<GoalView[]> {
  const { spaceId } = await requireSpace();
  const goals = await db.goal.findMany({
    where: { coupleSpaceId: spaceId, ...filter },
    orderBy: [{ status: "asc" }, { targetDate: "asc" }, { createdAt: "asc" }],
    take,
  });
  return goals.map(({ id, title, description, category, status, targetDate }) => ({
    id,
    title,
    description,
    category,
    status,
    targetDate: dateToIso(targetDate),
  }));
}

export async function getGoalCounts() {
  const { spaceId } = await requireSpace();
  const groups = await db.goal.groupBy({ by: ["status"], where: { coupleSpaceId: spaceId }, _count: true });
  const done = groups.find((group) => group.status === "CONCLUIDA")?._count ?? 0;
  return { done, total: groups.reduce((sum, group) => sum + group._count, 0) };
}

export async function getFinance(take?: number) {
  const { spaceId } = await requireSpace();
  const goal = await db.financialGoal.findUnique({
    where: { coupleSpaceId_year: { coupleSpaceId: spaceId, year: GOAL_YEAR } },
  });
  if (!goal) return null;
  const [totals, contributions] = await Promise.all([
    db.contribution.aggregate({
      where: { financialGoalId: goal.id },
      _sum: { amountCents: true },
      _count: true,
    }),
    db.contribution.findMany({
      where: { financialGoalId: goal.id },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: { contributor: { select: { name: true, email: true } } },
      take,
    }),
  ]);
  return {
    goal: { title: goal.title, description: goal.description, targetCents: goal.targetCents },
    totalCents: Number(totals._sum.amountCents ?? 0),
    count: totals._count,
    contributions: contributions.map(
      ({ id, amountCents, date, note, contributorId, contributor }): ContributionView => ({
        id,
        amountCents,
        date: dateToIso(date),
        note,
        contributorId,
        contributorName: contributor ? (contributor.name ?? contributor.email) : "Nós dois",
      }),
    ),
  };
}

export async function getPhotos() {
  const { spaceId } = await requireSpace();
  return db.photo.findMany({
    where: { coupleSpaceId: spaceId },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true, url: true, caption: true },
  });
}
