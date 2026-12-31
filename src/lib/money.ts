/** Teto de R$ 20 milhões: mantém qualquer valor dentro de um INTEGER do Postgres. */
export const MAX_CENTS = 2_000_000_000;

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(cents: number) {
  return brl.format(cents / 100);
}

/** Formato para preencher um campo de edição: 123456 -> "1.234,56". */
export function centsToInput(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Converte um valor digitado em centavos, sem passar por ponto flutuante.
 * Aceita "1.234,56", "R$ 1234,5", "20.000", "20000" e "1234.56". Retorna null se inválido.
 */
export function parseBRL(input: string): number | null {
  const text = input.replace(/R\$|\s/g, "");
  let match = /^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(text);
  // Ponto só é decimal quando não pode ser separador de milhar.
  match ??= /^(\d+)\.(\d{1,2})$/.exec(text);
  if (!match) return null;
  const cents = Number(match[1].replaceAll(".", "")) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}
