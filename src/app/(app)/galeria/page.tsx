import type { Metadata } from "next";
import { Gallery, UploadButton } from "@/components/gallery";
import { MAX_PHOTO_MB } from "@/lib/constants";
import { features } from "@/lib/features";
import { getPhotos } from "@/lib/queries";
import { getSpace } from "@/lib/space";

export const metadata: Metadata = { title: "Fotos" };

export default async function GalleryPage() {
  const [{ space }, photos] = await Promise.all([getSpace(), getPhotos()]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-3xl md:text-4xl">Fotos de vocês</h1>
        {features.uploads && <UploadButton />}
      </div>
      {photos.length > 0 ? (
        <Gallery photos={photos} coverId={space.coverPhotoId} />
      ) : (
        <div className="card px-5 py-12 text-center">
          <h2 className="text-2xl">Nenhuma foto ainda</h2>
          <p className="text-muted mt-2">
            {features.uploads
              ? `Adicionem fotos de até ${MAX_PHOTO_MB} MB e escolham uma para a capa.`
              : "O envio de fotos ainda não foi configurado neste site."}
          </p>
        </div>
      )}
    </div>
  );
}
