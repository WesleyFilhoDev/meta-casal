import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-primary text-on-primary hover:brightness-110",
  outline: "border border-line bg-white text-ink hover:bg-soft",
  ghost: "text-primary-text hover:bg-soft",
  danger: "bg-danger text-white hover:brightness-110",
};

export type ButtonVariant = keyof typeof VARIANTS;

export function buttonClass(variant: ButtonVariant = "primary", extra = "") {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-medium transition disabled:opacity-55 ${VARIANTS[variant]} ${extra}`;
}

export function Button({
  variant,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

/** Botão só com ícone; `label` é lido por leitores de tela e aparece ao passar o mouse. */
export function IconButton({ label, className = "", ...props }: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`text-muted hover:bg-soft hover:text-ink inline-flex size-11 shrink-0 items-center justify-center rounded-lg transition disabled:opacity-35 ${className}`}
      {...props}
    />
  );
}
