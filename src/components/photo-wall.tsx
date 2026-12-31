"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";

type PhotoView = { id: string; url: string; caption: string | null };

const VISIBLE = 5;

/** Espaço de cada foto na grade de 4 colunas (telas maiores), conforme a quantidade; nunca sobra buraco. */
const DESKTOP_SPANS: Record<number, string[]> = {
  1: ["md:col-span-4 md:row-span-2"],
  2: ["md:col-span-2 md:row-span-2", "md:col-span-2 md:row-span-2"],
  3: ["md:col-span-2 md:row-span-2", "md:col-span-2", "md:col-span-2"],
  4: ["md:col-span-2 md:row-span-2", "md:col-span-2", "md:col-span-1", "md:col-span-1"],
  5: ["md:col-span-2 md:row-span-2", "md:col-span-1", "md:col-span-1", "md:col-span-1", "md:col-span-1"],
};

const photoLabel = (photo: PhotoView, index: number) => photo.caption ?? `Foto ${index + 1} do casal`;

export function PhotoWall({ photos }: { photos: PhotoView[] }) {
  const [openIndex, setOpenIndex] = useState<number>();
  const visible = photos.slice(0, VISIBLE);
  const hidden = photos.length - visible.length;

  return (
    <>
      <ul className="grid auto-rows-[8.5rem] grid-cols-2 gap-2 md:auto-rows-[10.5rem] md:grid-cols-4 md:gap-3">
        {visible.map((photo, index) => {
          const first = index === 0;
          // No celular são 2 colunas: a primeira ocupa a linha, e a última também quando ficaria sozinha.
          const wide = first || (index === visible.length - 1 && visible.length % 2 === 0);
          const more = hidden > 0 && index === visible.length - 1;
          return (
            <li
              key={photo.id}
              className={`${wide ? "col-span-2" : ""} ${first ? "row-span-2" : ""} ${DESKTOP_SPANS[visible.length][index]}`}
            >
              <button
                type="button"
                aria-label={`Ampliar ${photoLabel(photo, index)}${more ? ` e ver mais ${hidden}` : ""}`}
                onClick={() => setOpenIndex(index)}
                className="group bg-soft relative block size-full overflow-hidden rounded-2xl"
              >
                <Image
                  src={photo.url}
                  alt=""
                  fill
                  sizes={first ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 33vw, 50vw"}
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {more ? (
                  <span className="absolute inset-0 grid place-items-center bg-black/55 text-2xl font-semibold text-white">
                    +{hidden}
                  </span>
                ) : (
                  photo.caption && (
                    <span className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-black/75 to-transparent px-3 pt-8 pb-2.5 text-left text-sm text-white">
                      {photo.caption}
                    </span>
                  )
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {openIndex !== undefined && (
        <Lightbox photos={photos} initial={openIndex} onClose={() => setOpenIndex(undefined)} />
      )}
    </>
  );
}

function LightboxButton({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={`inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/80 focus-visible:outline-white disabled:opacity-30 ${className}`}
      {...props}
    />
  );
}

function Lightbox({ photos, initial, onClose }: { photos: PhotoView[]; initial: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(initial);
  const photo = photos[index];
  const last = photos.length - 1;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") setIndex(Math.max(0, index - 1));
    if (event.key === "ArrowRight") setIndex(Math.min(last, index + 1));
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Fotos do casal"
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-black text-white"
    >
      <div className="flex h-full flex-col">
        <div className="relative min-h-0 flex-1">
          <Image
            key={photo.id}
            src={photo.url}
            alt={photoLabel(photo, index)}
            fill
            sizes="100vw"
            className="object-contain"
          />
          <LightboxButton aria-label="Fechar" onClick={onClose} className="absolute top-3 right-3">
            <X size={22} aria-hidden />
          </LightboxButton>
        </div>
        <div className="flex items-center justify-between gap-3 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <LightboxButton
            aria-label="Foto anterior"
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
          >
            <ChevronLeft size={24} aria-hidden />
          </LightboxButton>
          <p aria-live="polite" className="min-w-0 text-center break-words">
            {photo.caption}
            <span className="block text-sm text-white/75">
              {index + 1} de {photos.length}
            </span>
          </p>
          <LightboxButton
            aria-label="Próxima foto"
            disabled={index === last}
            onClick={() => setIndex(index + 1)}
          >
            <ChevronRight size={24} aria-hidden />
          </LightboxButton>
        </div>
      </div>
    </dialog>
  );
}
