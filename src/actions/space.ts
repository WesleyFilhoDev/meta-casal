"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fail, invalid, OK, type ActionResult } from "@/lib/action-result";
import { DEFAULT_SPACE_NAME, INVITE_DAYS, MAX_MEMBERS } from "@/lib/constants";
import { db } from "@/lib/db";
import { lockSpaces, requireSpace } from "@/lib/space";
import { inviteCodeSchema, spaceNameSchema, themeSchema } from "@/lib/validation/space";

export async function updateSpaceName(input: Record<string, unknown>): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  const parsed = spaceNameSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await db.coupleSpace.update({ where: { id: spaceId }, data: parsed.data });
  revalidatePath("/", "layout");
  return { ok: true, message: "Nome atualizado" };
}

export async function updateTheme(input: Record<string, unknown>): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  const parsed = themeSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await db.coupleSpace.update({ where: { id: spaceId }, data: parsed.data });
  revalidatePath("/", "layout");
  return { ok: true, message: "Cores atualizadas" };
}

// Sem 0/O e 1/I, fáceis de confundir ao ditar o código.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function createInvite(): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  const members = await db.user.count({ where: { coupleSpaceId: spaceId } });
  if (members >= MAX_MEMBERS) return fail("O espaço de vocês já está completo.");
  const inviteCode = Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  await db.coupleSpace.update({
    where: { id: spaceId },
    data: { inviteCode, inviteExpiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000) },
  });
  revalidatePath("/configuracoes");
  return OK;
}

export async function revokeInvite(): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  await db.coupleSpace.update({ where: { id: spaceId }, data: { inviteCode: null, inviteExpiresAt: null } });
  revalidatePath("/configuracoes");
  return OK;
}

export async function acceptInvite(rawCode: string): Promise<ActionResult> {
  const { user, spaceId: ownId } = await requireSpace();
  const parsed = inviteCodeSchema.safeParse({ code: rawCode });
  if (!parsed.success) return invalid(parsed.error);
  const { code } = parsed.data;

  const error = await db.$transaction(async (tx) => {
    const found = await tx.coupleSpace.findUnique({ where: { inviteCode: code }, select: { id: true } });
    if (!found) return "Este convite não existe ou já foi usado.";
    if (found.id === ownId) return "Este convite é do seu próprio espaço. Envie o link para o seu par.";
    // Com os dois espaços travados, ninguém entra nem cria conteúdo durante as conferências.
    await lockSpaces(tx, [found.id, ownId]);

    const target = await tx.coupleSpace.findUnique({
      where: { id: found.id },
      include: { members: { select: { name: true } } },
    });
    if (!target || target.inviteCode !== code) return "Este convite não existe ou já foi usado.";
    if (!target.inviteExpiresAt || target.inviteExpiresAt < new Date())
      return "Este convite expirou. Peça um novo link.";
    if (target.members.length >= MAX_MEMBERS) return "Este espaço já está completo.";

    const own = await tx.coupleSpace.findUnique({
      where: { id: ownId },
      select: { _count: { select: { members: true, goals: true, financialGoals: true, photos: true } } },
    });
    if (own) {
      if (own._count.members > 1) return "Você já compartilha um espaço com outra pessoa.";
      if (own._count.goals + own._count.financialGoals + own._count.photos > 0)
        return "Seu espaço atual já tem metas ou fotos. Para não perder nada, exclua esse conteúdo antes de aceitar o convite.";
    }

    const moved = await tx.user.updateMany({
      where: { id: user.id, coupleSpaceId: ownId },
      data: { coupleSpaceId: target.id },
    });
    if (moved.count !== 1) return "Sua conta mudou de espaço. Recarregue a página.";
    if (own) await tx.coupleSpace.delete({ where: { id: ownId } });

    const names = [target.members[0]?.name, user.name].map((name) => name?.trim().split(/\s+/)[0]);
    const canName = target.name === DEFAULT_SPACE_NAME && names.every(Boolean);
    await tx.coupleSpace.update({
      where: { id: target.id },
      data: { inviteCode: null, inviteExpiresAt: null, ...(canName && { name: names.join(" & ").slice(0, 60) }) },
    });
    return null;
  });

  if (error) return fail(error);
  revalidatePath("/", "layout");
  redirect("/");
}
