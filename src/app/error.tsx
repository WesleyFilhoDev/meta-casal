"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-3xl">Algo não funcionou</h1>
      <p className="text-muted mt-2 mb-6">Não conseguimos carregar esta página. Seus dados continuam salvos.</p>
      <Button onClick={reset}>Tentar de novo</Button>
    </main>
  );
}
