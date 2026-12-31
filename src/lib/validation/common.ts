import { z } from "zod";

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres`)
    .optional()
    .transform((value) => value || null);

export const requiredText = (message: string, max: number) =>
  z.string(message).trim().min(1, message).max(max, `Use no máximo ${max} caracteres`);

export const id = z.string().min(1).max(64);
