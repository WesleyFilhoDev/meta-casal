export function computeProgress(totalCents: number, targetCents: number) {
  // Arredonda para baixo: 99,99% não pode aparecer como 100%.
  const percent = targetCents > 0 ? Math.floor((totalCents * 1000) / targetCents) / 10 : 0;
  return {
    percent,
    barPercent: Math.min(100, percent),
    remainingCents: Math.max(0, targetCents - totalCents),
    reached: targetCents > 0 && totalCents >= targetCents,
  };
}

export function formatPercent(percent: number) {
  return `${percent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}
