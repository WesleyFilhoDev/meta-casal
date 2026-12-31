import { z } from "zod";
import { requiredText } from "./common";

const email = z.string("Informe o e-mail").trim().toLowerCase().max(254).pipe(z.email("Informe um e-mail válido"));

export const loginSchema = z.object({
  email,
  password: z.string("Informe a senha").min(1, "Informe a senha").max(200),
});

export const registerSchema = z.object({
  name: requiredText("Informe seu nome", 60),
  email,
  password: z
    .string("Crie uma senha")
    .min(8, "Use pelo menos 8 caracteres")
    // O bcrypt ignora tudo depois de 72 bytes.
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Use uma senha mais curta"),
});
