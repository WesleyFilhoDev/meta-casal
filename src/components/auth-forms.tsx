"use client";

import Link from "next/link";
import { useTransition } from "react";
import { login, loginWithGoogle, register } from "@/actions/auth";
import { loginSchema, registerSchema } from "@/lib/validation/auth";
import { Button } from "./ui/button";
import { Field, FormMessage } from "./ui/field";
import { useForm } from "./ui/use-form";

export function AuthForm({
  mode,
  callbackUrl,
  google,
  notice,
}: {
  mode: "login" | "register";
  callbackUrl: string;
  google: boolean;
  notice?: string;
}) {
  const isLogin = mode === "login";
  const form = useForm(isLogin ? loginSchema : registerSchema, (input) =>
    (isLogin ? login : register)({ ...input, callbackUrl }),
  );
  const [googlePending, startGoogle] = useTransition();
  const query = callbackUrl === "/" ? "" : `?callbackUrl=${encodeURIComponent(callbackUrl)}`;

  return (
    <div className="space-y-5">
      <FormMessage>{notice}</FormMessage>
      {google && (
        <>
          <Button
            variant="outline"
            className="w-full"
            disabled={googlePending}
            onClick={() => startGoogle(() => loginWithGoogle(callbackUrl))}
          >
            Continuar com o Google
          </Button>
          <p className="text-muted text-center text-sm">ou use seu e-mail</p>
        </>
      )}
      <form onSubmit={form.onSubmit} noValidate className="space-y-4">
        {!isLogin && (
          <Field label="Seu nome" errors={form.errors.name}>
            {(props) => <input {...props} name="name" autoComplete="name" />}
          </Field>
        )}
        <Field label="E-mail" errors={form.errors.email}>
          {(props) => <input {...props} name="email" type="email" autoComplete="email" />}
        </Field>
        <Field label="Senha" hint={isLogin ? undefined : "Pelo menos 8 caracteres"} errors={form.errors.password}>
          {(props) => (
            <input
              {...props}
              name="password"
              type="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
          )}
        </Field>
        <FormMessage>{form.result?.message}</FormMessage>
        <Button type="submit" className="w-full" disabled={form.pending}>
          {isLogin ? (form.pending ? "Entrando…" : "Entrar") : form.pending ? "Criando conta…" : "Criar conta"}
        </Button>
      </form>
      <p className="text-muted text-center">
        {isLogin ? "Ainda não tem conta? " : "Já tem conta? "}
        <Link
          href={(isLogin ? "/cadastro" : "/login") + query}
          className="text-primary-text font-medium underline underline-offset-4"
        >
          {isLogin ? "Criar conta" : "Entrar"}
        </Link>
      </p>
    </div>
  );
}
