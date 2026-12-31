import { z } from "zod";
import { MAX_CENTS, parseBRL } from "../money";
import { optionalText, requiredText } from "./common";

const cents = z.string("Informe um valor").transform((value, ctx) => {
  const parsed = parseBRL(value);
  const message =
    parsed === null
      ? "Informe um valor como 1.500,00"
      : parsed <= 0
        ? "O valor precisa ser maior que zero"
        : parsed > MAX_CENTS
          ? "O limite é R$ 20.000.000,00"
          : null;
  if (parsed === null || message) {
    ctx.addIssue({ code: "custom", message: message ?? "Valor inválido" });
    return z.NEVER;
  }
  return parsed;
});

export const financialGoalSchema = z.object({
  title: requiredText("Dê um título para a meta", 120),
  description: optionalText(500),
  target: cents,
});

export const contributionSchema = z.object({
  amount: cents,
  date: z.iso
    .date("Informe uma data válida")
    .refine((iso) => iso >= "2000-01-01" && iso <= "2099-12-31", "Confira o ano da data"),
  // Vazio significa "Nós dois".
  contributorId: z.string().max(64).optional().transform((value) => value || null),
  note: optionalText(300),
});
