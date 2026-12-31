import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/space";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  // Confere no banco, e não só no JWT, para não entrar em laço com `requireSpace()`.
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <p className="font-display text-primary-text mb-8 text-center text-2xl">Metas do Casal 2027</p>
      <div className="card p-6 sm:p-8">{children}</div>
    </main>
  );
}
