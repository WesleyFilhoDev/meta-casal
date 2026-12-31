import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { db } from "@/lib/db";
import { ensureSpaceId, getCurrentUser, lockSpaces } from "@/lib/space";

const f = createUploadthing();

export const uploadRouter = {
  // O tamanho repete MAX_PHOTO_MB, porque o UploadThing exige um literal.
  couplePhoto: f({ image: { maxFileSize: "4MB", maxFileCount: 10 } })
    .middleware(async () => {
      const user = await getCurrentUser();
      if (!user) throw new UploadThingError("Entre na sua conta para enviar fotos");
      return { spaceId: user.coupleSpaceId ?? (await ensureSpaceId(user.id)) };
    })
    .onUploadComplete(async ({ metadata: { spaceId }, file }) => {
      await db.$transaction(async (tx) => {
        await lockSpaces(tx, [spaceId]);
        const last = await tx.photo.aggregate({ where: { coupleSpaceId: spaceId }, _max: { position: true } });
        await tx.photo.create({
          data: {
            url: file.ufsUrl,
            fileKey: file.key,
            position: (last._max.position ?? -1) + 1,
            coupleSpaceId: spaceId,
          },
        });
      });
    }),
} satisfies FileRouter;

export type UploadRouter = typeof uploadRouter;
