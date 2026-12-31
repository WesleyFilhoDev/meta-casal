"use server";

import { revalidatePath } from "next/cache";
import { UTApi } from "uploadthing/server";
import { fail, invalid, OK, type ActionResult } from "@/lib/action-result";
import { db } from "@/lib/db";
import { features } from "@/lib/features";
import { lockSpaces, requireSpace } from "@/lib/space";
import { id as idSchema } from "@/lib/validation/common";
import { captionSchema, directionSchema } from "@/lib/validation/photos";

const NOT_FOUND = "Esta foto não existe mais. Recarregue a página.";

function refresh() {
  revalidatePath("/");
  revalidatePath("/galeria");
}

export async function updateCaption(photoId: string, input: Record<string, unknown>): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  const parsed = captionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { count } = await db.photo.updateMany({
    where: { id: idSchema.parse(photoId), coupleSpaceId: spaceId },
    data: parsed.data,
  });
  if (!count) return fail(NOT_FOUND);
  refresh();
  return OK;
}

/** Define a capa; `null` volta ao fundo padrão do tema. */
export async function setCover(photoId: string | null): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  if (photoId !== null) {
    const owned = await db.photo.count({ where: { id: idSchema.parse(photoId), coupleSpaceId: spaceId } });
    if (!owned) return fail(NOT_FOUND);
  }
  await db.coupleSpace.update({ where: { id: spaceId }, data: { coverPhotoId: photoId } });
  refresh();
  return OK;
}

export async function movePhoto(photoId: string, direction: "up" | "down"): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  const step = directionSchema.parse(direction) === "up" ? -1 : 1;
  const found = await db.$transaction(async (tx) => {
    await lockSpaces(tx, [spaceId]);
    const photos = await tx.photo.findMany({
      where: { coupleSpaceId: spaceId },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: { id: true, position: true },
    });
    const from = photos.findIndex((photo) => photo.id === photoId);
    if (from < 0) return false;
    const to = from + step;
    if (to < 0 || to >= photos.length) return true;
    [photos[from], photos[to]] = [photos[to], photos[from]];
    // Regrava só o que saiu do lugar; também corrige posições repetidas.
    for (const [position, photo] of photos.entries()) {
      if (photo.position !== position) await tx.photo.update({ where: { id: photo.id }, data: { position } });
    }
    return true;
  });
  if (!found) return fail(NOT_FOUND);
  refresh();
  return OK;
}

export async function deletePhoto(photoId: string): Promise<ActionResult> {
  const { spaceId } = await requireSpace();
  const photo = await db.photo.findFirst({ where: { id: idSchema.parse(photoId), coupleSpaceId: spaceId } });
  if (photo) {
    // A chave estrangeira limpa a capa sozinha (onDelete: SetNull).
    await db.photo.deleteMany({ where: { id: photo.id } });
    if (features.uploads) {
      try {
        await new UTApi().deleteFiles(photo.fileKey);
      } catch (error) {
        // A foto já saiu da galeria; o arquivo órfão pode ser apagado no painel do UploadThing.
        // Só a mensagem: o objeto de erro completo carrega a chave da API nos cabeçalhos.
        console.error("Falha ao apagar arquivo no UploadThing", photo.fileKey, error instanceof Error ? error.message : "");
      }
    }
  }
  refresh();
  return OK;
}
