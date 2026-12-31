import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-3xl">Página não encontrada</h1>
      <p className="text-muted mt-2 mb-6">O endereço pode ter mudado ou estar incompleto.</p>
      <Link href="/" className={buttonClass()}>
        Ir para o início
      </Link>
    </main>
  );
}
