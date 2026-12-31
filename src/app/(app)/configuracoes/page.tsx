import type { Metadata } from "next";
import { logout } from "@/actions/auth";
import { InviteCodeForm, InvitePanel, SpaceNameForm, ThemeForm } from "@/components/settings-forms";
import { Button } from "@/components/ui/button";
import { MAX_MEMBERS } from "@/lib/constants";
import { formatDate, todayIso } from "@/lib/dates";
import { getSpace } from "@/lib/space";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const { user, space } = await getSpace();
  const inviteActive = space.inviteCode && space.inviteExpiresAt && space.inviteExpiresAt > new Date();
  const { primaryColor, secondaryColor, accentColor } = space;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl md:text-4xl">Ajustes</h1>

      <section className="card p-5 sm:p-6">
        <h2 className="mb-4 text-2xl">Vocês</h2>
        <SpaceNameForm name={space.name} />
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="mb-4 text-2xl">Quem participa</h2>
        <ul className="mb-5 space-y-2">
          {space.members.map((member) => (
            <li key={member.id} className="break-words">
              {member.name ?? member.email}
              {member.id === user.id && <span className="text-muted"> (você)</span>}
            </li>
          ))}
        </ul>
        {space.members.length < MAX_MEMBERS && (
          <div className="space-y-6">
            <InvitePanel
              key={space.inviteCode}
              code={inviteActive ? space.inviteCode : null}
              expiresAt={inviteActive ? formatDate(todayIso(space.inviteExpiresAt!)) : null}
            />
            <InviteCodeForm />
          </div>
        )}
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="mb-4 text-2xl">Cores</h2>
        <ThemeForm colors={{ primaryColor, secondaryColor, accentColor }} />
      </section>

      <form action={logout}>
        <Button type="submit" variant="outline">
          Sair da conta
        </Button>
      </form>
    </div>
  );
}
