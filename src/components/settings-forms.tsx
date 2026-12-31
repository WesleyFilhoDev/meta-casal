"use client";

import { Check, Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type CSSProperties } from "react";
import { acceptInvite, createInvite, revokeInvite, updateSpaceName, updateTheme } from "@/actions/space";
import type { ActionResult } from "@/lib/action-result";
import { PALETTES, themeVariables, type ThemeColors } from "@/lib/theme";
import { inviteCodeSchema, spaceNameSchema, themeSchema } from "@/lib/validation/space";
import { Button } from "./ui/button";
import { Field, FormMessage } from "./ui/field";
import { ProgressBar } from "./ui/progress-bar";
import { runAction, useForm } from "./ui/use-form";

export function SpaceNameForm({ name }: { name: string }) {
  const form = useForm(spaceNameSchema, updateSpaceName);
  return (
    <form onSubmit={form.onSubmit} noValidate className="space-y-4">
      <Field label="Nome ou apelido do casal" errors={form.errors.name}>
        {(props) => <input {...props} name="name" defaultValue={name} maxLength={60} />}
      </Field>
      <FormMessage ok={form.result?.ok}>{form.result?.message}</FormMessage>
      <Button type="submit" disabled={form.pending}>
        {form.pending ? "Salvando…" : "Salvar nome"}
      </Button>
    </form>
  );
}

const COLOR_FIELDS = [
  ["primaryColor", "Primária", "Botões e links"],
  ["secondaryColor", "Secundária", "Fundos"],
  ["accentColor", "Destaque", "Progresso"],
] as const;

export function ThemeForm({ colors: saved }: { colors: ThemeColors }) {
  const [colors, setColors] = useState(saved);
  const form = useForm(themeSchema, updateTheme);
  const isActive = (palette: ThemeColors) => COLOR_FIELDS.every(([key]) => palette[key] === colors[key]);

  return (
    <form onSubmit={form.onSubmit} noValidate className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Paletas prontas</legend>
        <div className="flex flex-wrap gap-2">
          {PALETTES.map((palette) => (
            <button
              key={palette.name}
              type="button"
              aria-pressed={isActive(palette.colors)}
              onClick={() => setColors(palette.colors)}
              className="border-line aria-pressed:border-ink aria-pressed:ring-ink inline-flex min-h-11 items-center gap-2 rounded-lg border bg-white px-3 aria-pressed:ring-1"
            >
              <span className="flex" aria-hidden>
                {COLOR_FIELDS.map(([key]) => (
                  <span
                    key={key}
                    className="-ml-1.5 size-5 rounded-full border border-white first:ml-0"
                    style={{ background: palette.colors[key] }}
                  />
                ))}
              </span>
              {palette.name}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        {COLOR_FIELDS.map(([key, label, hint]) => (
          <Field key={key} label={label} hint={hint} errors={form.errors[key]}>
            {(props) => (
              <input
                {...props}
                type="color"
                name={key}
                value={colors[key]}
                onChange={(event) => setColors({ ...colors, [key]: event.target.value })}
                className="border-line h-12 w-full cursor-pointer rounded-lg border bg-white p-1"
              />
            )}
          </Field>
        ))}
      </div>

      <div
        style={themeVariables(colors) as CSSProperties}
        className="border-line bg-page text-ink rounded-xl border p-4"
      >
        <p className="text-muted mb-3 text-sm">Prévia</p>
        <p className="font-display mb-3 text-xl">Nossa viagem dos sonhos</p>
        <ProgressBar percent={62} label="Exemplo de progresso" />
        <div className="mt-4 flex items-center gap-4">
          <span className="bg-primary text-on-primary rounded-lg px-4 py-2 font-medium">Botão</span>
          <span className="text-primary-text font-medium underline underline-offset-4">Link</span>
        </div>
      </div>

      <FormMessage ok={form.result?.ok}>{form.result?.message}</FormMessage>
      <Button type="submit" disabled={form.pending}>
        {form.pending ? "Salvando…" : "Salvar cores"}
      </Button>
    </form>
  );
}

function useResult() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult>();
  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => setResult(await runAction(action)));
  return { pending, result, run };
}

export function InvitePanel({ code, expiresAt }: { code: string | null; expiresAt: string | null }) {
  const { pending, result, run } = useResult();
  const [copied, setCopied] = useState<"ok" | "failed">();

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/convite/${code}`);
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <div className="space-y-4">
      {code ? (
        <>
          <p>
            Código: <strong className="font-mono text-lg tracking-wider">{code}</strong>
            <span className="text-muted block text-sm">Vale até {expiresAt} e só pode ser usado uma vez.</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={copyLink}>
              {copied === "ok" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
              {copied === "ok" ? "Link copiado" : "Copiar link"}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => run(revokeInvite)}>
              Cancelar convite
            </Button>
          </div>
          {copied === "failed" && (
            <FormMessage>Não foi possível copiar. Envie o código acima para o seu par.</FormMessage>
          )}
        </>
      ) : (
        <Button disabled={pending} onClick={() => run(createInvite)}>
          {pending ? "Gerando…" : "Gerar convite"}
        </Button>
      )}
      <FormMessage>{result?.message}</FormMessage>
    </div>
  );
}

export function InviteCodeForm() {
  const router = useRouter();
  const form = useForm(inviteCodeSchema, async (input) => {
    router.push(`/convite/${String(input.code).trim().toUpperCase()}`);
    return { ok: true };
  });
  return (
    <form onSubmit={form.onSubmit} noValidate className="flex flex-wrap items-end gap-2">
      <div className="min-w-48 flex-1">
        <Field label="Recebeu um código?" errors={form.errors.code}>
          {(props) => <input {...props} name="code" autoComplete="off" autoCapitalize="characters" />}
        </Field>
      </div>
      <Button type="submit" variant="outline">
        Usar código
      </Button>
    </form>
  );
}

export function AcceptInviteButton({ code }: { code: string }) {
  const { pending, result, run } = useResult();
  return (
    <div className="space-y-4">
      <FormMessage>{result?.message}</FormMessage>
      <Button className="w-full" disabled={pending} onClick={() => run(() => acceptInvite(code))}>
        {pending ? "Entrando…" : "Entrar neste espaço"}
      </Button>
    </div>
  );
}
