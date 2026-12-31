"use client";

import { ArrowLeft, ArrowRight, ImagePlus, ImageUp, Pencil, Trash2 } from "lucide-react";
import { generateReactHelpers } from "@uploadthing/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deletePhoto, movePhoto, setCover, updateCaption } from "@/actions/photos";
import type { UploadRouter } from "@/app/api/uploadthing/core";
import type { ActionResult } from "@/lib/action-result";
import { MAX_PHOTO_MB } from "@/lib/constants";
import { captionSchema } from "@/lib/validation/photos";
import { Button, IconButton } from "./ui/button";
import { Field, FormMessage } from "./ui/field";
import { ConfirmModal, Modal } from "./ui/modal";
import { runAction, useForm } from "./ui/use-form";

type PhotoView = { id: string; url: string; caption: string | null };

const { useUploadThing } = generateReactHelpers<UploadRouter>();
const MAX_FILES = 10;

export function UploadButton() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string>();
  const { startUpload, isUploading } = useUploadThing("couplePhoto", {
    onUploadProgress: setProgress,
    onUploadError: () => setError("Não foi possível enviar as fotos. Tente de novo."),
    onClientUploadComplete: () => router.refresh(),
  });

  async function upload(files: File[]) {
    setError(undefined);
    setProgress(0);
    if (files.length === 0) return;
    if (files.length > MAX_FILES) return setError(`Envie até ${MAX_FILES} fotos por vez.`);
    if (files.some((file) => !file.type.startsWith("image/"))) return setError("Escolha apenas imagens.");
    const heavy = files.find((file) => file.size > MAX_PHOTO_MB * 1024 * 1024);
    if (heavy) return setError(`“${heavy.name}” passa de ${MAX_PHOTO_MB} MB. Escolha uma versão menor.`);
    await startUpload(files);
  }

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label="Escolher fotos"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          void upload(files);
        }}
      />
      <Button disabled={isUploading} onClick={() => input.current?.click()}>
        <ImagePlus size={18} aria-hidden />
        {!isUploading ? "Adicionar fotos" : progress < 100 ? `Enviando… ${progress}%` : "Salvando na galeria…"}
      </Button>
      <FormMessage>{error}</FormMessage>
    </div>
  );
}

function CaptionForm({ photo, onDone }: { photo: PhotoView; onDone: () => void }) {
  const form = useForm(captionSchema, (input) => updateCaption(photo.id, input), onDone);
  return (
    <form onSubmit={form.onSubmit} noValidate className="space-y-4">
      <Field label="Legenda" hint="Deixe em branco para remover" errors={form.errors.caption}>
        {(props) => (
          <input {...props} name="caption" defaultValue={photo.caption ?? ""} maxLength={140} autoFocus />
        )}
      </Field>
      <FormMessage>{form.result?.message}</FormMessage>
      <div className="flex justify-end">
        <Button type="submit" disabled={form.pending}>
          {form.pending ? "Salvando…" : "Salvar legenda"}
        </Button>
      </div>
    </form>
  );
}

function PhotoCard({
  photo,
  index,
  total,
  isCover,
}: {
  photo: PhotoView;
  index: number;
  total: number;
  isCover: boolean;
}) {
  const [dialog, setDialog] = useState<"caption" | "delete">();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();
  const name = photo.caption ?? `foto ${index + 1}`;

  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => setMessage((await runAction(action))?.message));

  return (
    <li className="card flex flex-col overflow-hidden">
      <div className="bg-soft relative aspect-4/3">
        <Image
          src={photo.url}
          alt={photo.caption ?? `Foto ${index + 1} do casal`}
          fill
          sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <p className={`flex-1 px-1 break-words ${photo.caption ? "" : "text-muted"}`}>
          {photo.caption ?? "Sem legenda"}
        </p>
        <Button
          variant={isCover ? "primary" : "outline"}
          aria-pressed={isCover}
          disabled={pending}
          onClick={() => run(() => setCover(isCover ? null : photo.id))}
        >
          <ImageUp size={18} aria-hidden />
          {isCover ? "Remover da capa" : "Usar como capa"}
        </Button>
        <div className="flex justify-between">
          <IconButton
            label={`Mover ${name} para trás`}
            disabled={pending || index === 0}
            onClick={() => run(() => movePhoto(photo.id, "up"))}
          >
            <ArrowLeft size={18} aria-hidden />
          </IconButton>
          <IconButton
            label={`Mover ${name} para a frente`}
            disabled={pending || index === total - 1}
            onClick={() => run(() => movePhoto(photo.id, "down"))}
          >
            <ArrowRight size={18} aria-hidden />
          </IconButton>
          <IconButton label={`Editar legenda de ${name}`} onClick={() => setDialog("caption")}>
            <Pencil size={18} aria-hidden />
          </IconButton>
          <IconButton label={`Excluir ${name}`} onClick={() => setDialog("delete")}>
            <Trash2 size={18} aria-hidden />
          </IconButton>
        </div>
        <FormMessage>{message}</FormMessage>
      </div>

      {dialog === "caption" && (
        <Modal title="Editar legenda" onClose={() => setDialog(undefined)}>
          <CaptionForm photo={photo} onDone={() => setDialog(undefined)} />
        </Modal>
      )}
      {dialog === "delete" && (
        <ConfirmModal
          title="Excluir esta foto?"
          description={`${isCover ? "Ela é a capa atual, que voltará ao fundo padrão. " : ""}Não dá para desfazer.`}
          confirmLabel="Excluir foto"
          action={() => deletePhoto(photo.id)}
          onClose={() => setDialog(undefined)}
        />
      )}
    </li>
  );
}

export function Gallery({ photos, coverId }: { photos: PhotoView[]; coverId: string | null }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {photos.map((photo, index) => (
        <PhotoCard
          key={photo.id}
          photo={photo}
          index={index}
          total={photos.length}
          isCover={photo.id === coverId}
        />
      ))}
    </ul>
  );
}
