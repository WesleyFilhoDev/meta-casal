import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AcceptInviteButton } from "@/components/settings-forms";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/space";

export const metadata: Metadata = { title: "Convite" };

export default async function InvitePage({ params }: PageProps<"/convite/[code]">) {
  const code = (await params).code.toUpperCase();
  if (!(await getCurrentUser())) redirect(`/login?callbackUrl=${encodeURIComponent(`/convite/${code}`)}`);
  const space = await db.coupleSpace.findFirst({
    where: { inviteCode: code, inviteExpiresAt: { gt: new Date() } },
    select: { name: true, members: { select: { name: true } } },
  });

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="card space-y-5 p-6 sm:p-8">
        {space ? (
          <>
            <h1 className="text-3xl">Convite para “{space.name}”</h1>
            <p className="text-muted">
              {space.members[0]?.name ?? "Seu par"} quer dividir as metas de 2027 com você. Ao entrar, vocês dois verão e
              editarão as mesmas metas, aportes e fotos.
            </p>
            <AcceptInviteButton code={code} />
          </>
        ) : (
          <>
            <h1 className="text-3xl">Este convite não vale mais</h1>
            <p className="text-muted">Ele expirou, já foi usado ou o código está incorreto. Peça um novo link.</p>
          </>
        )}
        <Link href="/" className="text-primary-text block text-center font-medium underline underline-offset-4">
          Ir para o meu espaço
        </Link>
      </div>
    </main>
  );
}
