import Image from "next/image";
import Link from "next/link";
import { ContributionList, FinancialGoalButton, NewContributionButton } from "@/components/finance";
import { FinanceSummary } from "@/components/finance-summary";
import { GoalItem, NewGoalButton } from "@/components/goals";
import { PhotoWall } from "@/components/photo-wall";
import { buttonClass } from "@/components/ui/button";
import { GOAL_YEAR } from "@/lib/constants";
import { getContributionOptions } from "@/lib/contribution-options";
import { yearCountdown } from "@/lib/dates";
import { features } from "@/lib/features";
import { getFinance, getGoalCounts, getGoals, getPhotos } from "@/lib/queries";
import { getSpace } from "@/lib/space";

const RECENT = 5;
const linkClass = "text-primary-text inline-block py-2 font-medium underline underline-offset-4";

export default async function DashboardPage() {
  const [{ space }, finance, goals, counts, options, photos] = await Promise.all([
    getSpace(),
    getFinance(RECENT),
    getGoals({}, RECENT),
    getGoalCounts(),
    getContributionOptions(),
    getPhotos(),
  ]);
  const cover = space.coverPhoto;
  // A capa já aparece logo acima do mural.
  const wall = photos.filter((photo) => photo.id !== cover?.id);

  return (
    <div className="space-y-6">
      <section
        className={`relative isolate flex flex-col justify-end overflow-hidden rounded-2xl p-6 md:p-10 ${
          cover ? "min-h-72 text-white md:min-h-96" : "bg-primary text-on-primary min-h-48"
        }`}
      >
        {cover && (
          <>
            <Image
              src={cover.url}
              alt={cover.caption ?? `Foto de capa de ${space.name}`}
              fill
              priority
              sizes="(min-width: 1024px) 992px, 100vw"
              className="-z-20 object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 to-black/10" />
          </>
        )}
        <h1 className="text-4xl break-words md:text-6xl">{space.name}</h1>
        <p className="mt-2 text-lg">{yearCountdown(options.today, GOAL_YEAR)}</p>
      </section>

      {wall.length > 0 ? (
        <section aria-labelledby="mural">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="mural" className="text-2xl">
              Nossos momentos
            </h2>
            <Link href="/galeria" className={linkClass}>
              Ver galeria
            </Link>
          </div>
          <PhotoWall photos={wall} />
        </section>
      ) : (
        features.uploads && (
          <section className="card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div>
              <h2 className="text-2xl">Nossos momentos</h2>
              <p className="text-muted">Adicionem fotos à galeria para montar o mural de vocês aqui.</p>
            </div>
            <Link href="/galeria" className={buttonClass("outline")}>
              Adicionar fotos
            </Link>
          </section>
        )
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 text-2xl break-words">{finance?.goal.title ?? "Meta financeira"}</h2>
          {finance ? (
            <>
              <FinanceSummary totalCents={finance.totalCents} targetCents={finance.goal.targetCents} />
              <div className="mt-8 mb-2 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl">Últimos aportes</h3>
                <NewContributionButton options={options} />
              </div>
              <ContributionList contributions={finance.contributions} options={options} />
              {finance.count > RECENT && (
                <Link href="/financeiro" className={linkClass}>
                  Ver os {finance.count} aportes
                </Link>
              )}
            </>
          ) : (
            <>
              <p className="text-muted mb-5">Definam quanto querem juntar em 2027 e acompanhem cada aporte.</p>
              <FinancialGoalButton />
            </>
          )}
        </section>

        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
            <div>
              <h2 className="text-2xl">Metas de 2027</h2>
              {counts.total > 0 && (
                <p className="text-muted">
                  {counts.done} de {counts.total} {counts.done === 1 ? "concluída" : "concluídas"}
                </p>
              )}
            </div>
            <NewGoalButton />
          </div>
          {goals.length > 0 ? (
            <ul className="divide-line border-line divide-y border-t">
              {goals.map((goal) => (
                <GoalItem key={goal.id} goal={goal} />
              ))}
            </ul>
          ) : (
            <p className="text-muted px-5 pb-6 sm:px-6">Nenhuma meta ainda. O que vocês querem viver juntos?</p>
          )}
          {counts.total > RECENT && (
            <div className="border-line border-t px-5 py-2">
              <Link href="/metas" className={linkClass}>
                Ver as {counts.total} metas
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
