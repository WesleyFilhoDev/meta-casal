/** Datas de calendário trafegam como "YYYY-MM-DD" e são gravadas à meia-noite UTC. */

const formatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function isoToDate(iso: string) {
  return new Date(`${iso}T00:00:00.000Z`);
}

export function dateToIso(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function formatDate(iso: string) {
  return formatter.format(isoToDate(iso)).replaceAll(" de ", " ").replace(".", "");
}

/** Dia atual no Brasil, independentemente do fuso do servidor. */
export function todayIso(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function daysBetween(fromIso: string, toIso: string) {
  return Math.round((isoToDate(toIso).getTime() - isoToDate(fromIso).getTime()) / 86_400_000);
}

/** Frase curta sobre onde estamos em relação ao ano das metas. */
export function yearCountdown(today: string, year: number) {
  const toStart = daysBetween(today, `${year}-01-01`);
  if (toStart > 0) return toStart === 1 ? `Falta 1 dia para ${year}` : `Faltam ${toStart} dias para ${year}`;
  const left = daysBetween(today, `${year}-12-31`);
  if (left < 0) return `${year} já ficou na história de vocês`;
  if (left === 0) return `Hoje é o último dia de ${year}`;
  return left === 1 ? `Resta 1 dia de ${year}` : `Restam ${left} dias de ${year}`;
}
