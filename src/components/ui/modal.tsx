"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/lib/action-result";
import { Button, IconButton } from "./button";
import { FormMessage } from "./field";
import { runAction } from "./use-form";

/** Monte apenas enquanto aberto: assim o formulário sempre começa limpo. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="text-ink m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-5 sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id={titleId} className="pt-1.5 text-2xl leading-tight">
          {title}
        </h2>
        <IconButton label="Fechar" onClick={onClose} className="-mt-1 -mr-2">
          <X size={20} aria-hidden />
        </IconButton>
      </div>
      {children}
    </dialog>
  );
}

export function ConfirmModal({
  title,
  description,
  confirmLabel,
  action,
  onClose,
}: {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  action: () => Promise<ActionResult>;
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();

  function confirm() {
    startTransition(async () => {
      const result = await runAction(action);
      if (result?.ok) onClose();
      else setMessage(result?.message);
    });
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-muted mb-5 break-words">{description}</p>
      <FormMessage>{message}</FormMessage>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="danger" onClick={confirm} disabled={pending}>
          {pending ? "Excluindo…" : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
