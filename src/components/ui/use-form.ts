"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { z } from "zod";
import { fail, invalid, type ActionResult } from "@/lib/action-result";

/**
 * Valida com o mesmo schema do servidor e só então chama a action.
 * Os campos não são limpos quando há erro.
 */
export function useForm(
  schema: z.ZodType,
  action: (input: Record<string, unknown>) => Promise<ActionResult>,
  onSuccess?: () => void,
) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const input = Object.fromEntries(new FormData(form));
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      const failure = invalid(parsed.error);
      setResult(failure);
      const first = Object.keys(failure.errors ?? {})[0];
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setResult(null);
    startTransition(async () => {
      const response = await runAction(() => action(input));
      if (!response) return;
      setResult(response);
      if (response.ok) onSuccess?.();
    });
  }

  return { onSubmit, pending, result, errors: result?.errors ?? {} };
}

/** Executa uma action e transforma falha de rede em mensagem. */
export async function runAction(action: () => Promise<ActionResult>): Promise<ActionResult | undefined> {
  try {
    return await action();
  } catch (error) {
    // Redirecionamentos do Next também são exceções e precisam seguir adiante.
    if (error instanceof Error && "digest" in error && String(error.digest).startsWith("NEXT_")) throw error;
    return fail("Não foi possível concluir. Verifique a conexão e tente de novo.");
  }
}
