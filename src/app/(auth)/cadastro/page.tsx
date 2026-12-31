import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-forms";
import { features } from "@/lib/features";
import { safePath } from "@/lib/redirects";

export const metadata: Metadata = { title: "Criar conta" };

export default async function RegisterPage({ searchParams }: PageProps<"/cadastro">) {
  const { callbackUrl } = await searchParams;
  return (
    <>
      <h1 className="mb-6 text-3xl">Comecem 2027 juntos</h1>
      <AuthForm mode="register" google={features.google} callbackUrl={safePath(callbackUrl)} />
    </>
  );
}
