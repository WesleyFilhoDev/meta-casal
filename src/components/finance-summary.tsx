import { formatBRL } from "@/lib/money";
import { computeProgress, formatPercent } from "@/lib/progress";
import { ProgressBar } from "./ui/progress-bar";

export function FinanceSummary({ totalCents, targetCents }: { totalCents: number; targetCents: number }) {
  const { percent, barPercent, remainingCents, reached } = computeProgress(totalCents, targetCents);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <p>
          <span className="text-muted mb-1.5 block text-sm">Acumulado</span>
          <span className="font-display text-4xl tabular-nums md:text-5xl">{formatBRL(totalCents)}</span>
        </p>
        <p className="text-primary-text text-2xl font-semibold tabular-nums">{formatPercent(percent)}</p>
      </div>
      <ProgressBar percent={barPercent} label="Progresso da meta financeira" />
      <dl className="mt-4 flex flex-wrap justify-between gap-x-6 gap-y-2">
        <div>
          <dt className="text-muted text-sm">Falta</dt>
          <dd className="font-semibold tabular-nums">{formatBRL(remainingCents)}</dd>
        </div>
        <div className="sm:text-right">
          <dt className="text-muted text-sm">Meta</dt>
          <dd className="font-semibold tabular-nums">{formatBRL(targetCents)}</dd>
        </div>
      </dl>
      {reached && (
        <p className="bg-accent text-on-accent mt-4 rounded-lg px-4 py-3 font-medium">
          Vocês chegaram lá! Meta alcançada, hora de comemorar juntos.
        </p>
      )}
    </div>
  );
}
