"use client";

import { useId, type ReactNode } from "react";

type ControlProps = { id: string; className: string; "aria-invalid": boolean; "aria-describedby"?: string };

/** Rótulo, controle e erro, já ligados entre si para leitores de tela. */
export function Field({
  label,
  hint,
  errors,
  children,
}: {
  label: string;
  hint?: string;
  errors?: string[];
  children: (props: ControlProps) => ReactNode;
}) {
  const id = useId();
  const detail = errors?.[0] ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        className: "field",
        "aria-invalid": Boolean(errors?.length),
        "aria-describedby": detail ? `${id}-detail` : undefined,
      })}
      {detail && (
        <p id={`${id}-detail`} className={`mt-1.5 text-sm ${errors?.length ? "text-danger" : "text-muted"}`}>
          {detail}
        </p>
      )}
    </div>
  );
}

export function FormMessage({ ok, children }: { ok?: boolean; children?: ReactNode }) {
  return (
    <div aria-live="polite">
      {children && (
        <p className={`rounded-lg px-3 py-2 text-sm ${ok ? "bg-soft text-ink" : "bg-danger/10 text-danger"}`}>
          {children}
        </p>
      )}
    </div>
  );
}
