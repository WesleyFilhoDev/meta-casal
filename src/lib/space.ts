import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/auth";
import { DEFAULT_SPACE_NAME } from "./constants";
import { db, type Tx } from "./db";
import { DEFAULT_THEME } from "./theme";

export const newSpaceData = { name: DEFAULT_SPACE_NAME, ...DEFAULT_THEME };

/** Usuário da sessão, conferido no banco (o JWT pode sobreviver a uma conta removida). */
export const getCurrentUser = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) return null;
  return db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, coupleSpaceId: true },
  });
});

/** Garante um espaço para o usuário; a trava na linha evita criar dois em acessos simultâneos. */
export async function ensureSpaceId(userId: string) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.coupleSpaceId) return user.coupleSpaceId;
    const space = await tx.coupleSpace.create({ data: { ...newSpaceData, members: { connect: { id: userId } } } });
    return space.id;
  });
}

/**
 * Porta de entrada de toda página e action: devolve o usuário e o espaço dele,
 * ou redireciona para o login. Toda consulta deve filtrar por `spaceId`.
 */
export const requireSpace = cache(async () => {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return { user, spaceId: user.coupleSpaceId ?? (await ensureSpaceId(user.id)) };
});

export const getSpace = cache(async () => {
  const { user, spaceId } = await requireSpace();
  const space = await db.coupleSpace.findUniqueOrThrow({
    where: { id: spaceId },
    include: {
      coverPhoto: true,
      members: { select: { id: true, name: true, email: true }, orderBy: { createdAt: "asc" } },
    },
  });
  return { user, space };
});

/** Serializa operações que dependem do conjunto de registros do espaço. */
export async function lockSpaces(tx: Tx, ids: string[]) {
  await tx.$queryRaw`SELECT id FROM "CoupleSpace" WHERE id = ANY(${ids}) ORDER BY id FOR UPDATE`;
}
