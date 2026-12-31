import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-forms";
import { features } from "@/lib/features";
import { safePath } from "@/lib/redirects";

export const metadata: Metadata = { title: "Entrar" };

function errorNotice(error: unknown) {
  if (!error) return undefined;
  if (error === "OAuthAccountNotLinked")
    return "Este e-mail já tem uma conta com senha. Entre com e-mail e senha.";
  return "Não foi possível entrar com o Google. Tente de novo ou use e-mail e senha.";
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { callbackUrl, error } = await searchParams;
  return (
    <>
      <h1 className="mb-6 text-3xl">Que bom ter vocês aqui</h1>
      <AuthForm
        mode="login"
        google={features.google}
        callbackUrl={safePath(callbackUrl)}
        notice={errorNotice(error)}
      />
    </>
  );
}
