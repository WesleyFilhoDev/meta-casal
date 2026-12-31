export type ThemeColors = { primaryColor: string; secondaryColor: string; accentColor: string };

export const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export const PALETTES: { name: string; colors: ThemeColors }[] = [
  { name: "Sálvia", colors: { primaryColor: "#55705a", secondaryColor: "#e6dcc8", accentColor: "#c79a4b" } },
  { name: "Terracota", colors: { primaryColor: "#a5523a", secondaryColor: "#f0dccf", accentColor: "#d99a6c" } },
  { name: "Mar", colors: { primaryColor: "#2f6277", secondaryColor: "#d5e4e6", accentColor: "#e0a458" } },
  { name: "Lavanda", colors: { primaryColor: "#6a5a8c", secondaryColor: "#e3dcec", accentColor: "#c9809b" } },
  { name: "Noite", colors: { primaryColor: "#2c3547", secondaryColor: "#dfe1e6", accentColor: "#bf8f3c" } },
];

export const DEFAULT_THEME = PALETTES[0].colors;

const INK = "#26302a";
const WHITE = "#ffffff";

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
}

/** Mistura `amount` (0 a 1) de `b` em `a`. */
function mix(a: string, b: string, amount: number) {
  const [x, y] = [toRgb(a), toRgb(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * amount).toString(16).padStart(2, "0")).join("");
}

function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Cor de texto legível sobre um fundo escolhido pelo casal. */
export function readableOn(background: string) {
  if (contrast(background, WHITE) >= 4.5) return WHITE;
  return contrast(background, INK) >= 4.5 ? INK : "#000000";
}

/** Escurece `color` só o necessário para atingir o contraste pedido sobre `background` claro. */
export function ensureContrast(color: string, background: string, ratio: number) {
  for (let amount = 0; amount < 1; amount += 0.05) {
    const candidate = mix(color, "#000000", amount);
    if (contrast(candidate, background) >= ratio) return candidate;
  }
  return "#000000";
}

export function themeVariables({ primaryColor, secondaryColor, accentColor }: ThemeColors) {
  // Fundos ficam sempre claros, qualquer que seja a cor secundária.
  const page = mix(WHITE, secondaryColor, 0.3);
  const soft = mix(WHITE, secondaryColor, 0.6);
  // Em cores secundárias escuras, o tom suave cede até o texto ficar legível.
  const safeSoft = contrast(soft, INK) >= 7 ? soft : mix(WHITE, secondaryColor, 0.2);
  const safePage = contrast(page, INK) >= 8 ? page : mix(WHITE, secondaryColor, 0.1);
  return {
    "--primary": primaryColor,
    "--on-primary": readableOn(primaryColor),
    "--primary-text": ensureContrast(primaryColor, safeSoft, 4.5),
    "--accent": accentColor,
    "--on-accent": readableOn(accentColor),
    "--accent-bar": ensureContrast(accentColor, WHITE, 2.4),
    "--page": safePage,
    "--soft": safeSoft,
    "--line": mix(safeSoft, INK, 0.12),
    "--ink": INK,
    "--muted": ensureContrast("#667068", safeSoft, 4.5),
  };
}

export function themeCss(colors: ThemeColors) {
  return Object.entries(themeVariables(colors))
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
}
