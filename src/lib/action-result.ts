import { z } from "zod";

export type ActionResult = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string[] | undefined>;
};

export const OK: ActionResult = { ok: true };

export function fail(message: string): ActionResult {
  return { ok: false, message };
}

export function invalid(error: z.ZodError): ActionResult {
  return { ok: false, errors: z.flattenError(error).fieldErrors as ActionResult["errors"] };
}
