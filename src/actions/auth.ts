"use server";

import { hash } from "bcryptjs";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { Prisma } from "@/generated/prisma/client";
import { fail, invalid, type ActionResult } from "@/lib/action-result";
import { db } from "@/lib/db";
import { safePath } from "@/lib/redirects";
import { newSpaceData } from "@/lib/space";
import { loginSchema, registerSchema } from "@/lib/validation/auth";

async function passwordSignIn(email: string, password: string, callbackUrl: unknown): Promise<ActionResult> {
  try {
    await signIn("credentials", { email, password, redirectTo: safePath(callbackUrl) });
    return { ok: true };
  } catch (error) {
    // O redirecionamento de sucesso também chega como exceção e precisa seguir adiante.
    if (!(error instanceof AuthError)) throw error;
    if (error.type === "CredentialsSignin")
      return fail("E-mail ou senha incorretos. Se você criou a conta com o Google, entre pelo Google.");
    console.error(error);
    return fail("Não foi possível entrar agora. Tente de novo em instantes.");
  }
}

export async function login(input: Record<string, unknown>): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return passwordSignIn(parsed.data.email, parsed.data.password, input.callbackUrl);
}

export async function register(input: Record<string, unknown>): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { name, email, password } = parsed.data;
  try {
    await db.user.create({
      data: { name, email, passwordHash: await hash(password, 12), coupleSpace: { create: newSpaceData } },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      return { ok: false, errors: { email: ["Já existe uma conta com este e-mail"] } };
    throw error;
  }
  return passwordSignIn(email, password, input.callbackUrl);
}

export async function loginWithGoogle(callbackUrl: string) {
  await signIn("google", { redirectTo: safePath(callbackUrl) });
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
