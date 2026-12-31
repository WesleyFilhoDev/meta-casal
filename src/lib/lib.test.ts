import { describe, expect, it } from "vitest";
import { dateToIso, formatDate, isoToDate, todayIso, yearCountdown } from "./dates";
import { centsToInput, formatBRL, parseBRL } from "./money";
import { computeProgress } from "./progress";
import { safePath } from "./redirects";
import { contrast, ensureContrast, PALETTES, readableOn, themeVariables } from "./theme";
import { registerSchema } from "./validation/auth";
import { contributionSchema } from "./validation/finance";
import { goalSchema } from "./validation/goals";
import { themeSchema } from "./validation/space";

describe("dinheiro", () => {
  it.each([
    ["20000", 2_000_000],
    ["20.000", 2_000_000],
    ["R$ 20.000,00", 2_000_000],
    ["1.234,5", 123_450],
    ["1234.56", 123_456],
    ["0,07", 7],
    ["19,99", 1999],
  ])("lê %s", (text, cents) => expect(parseBRL(text)).toBe(cents));

  it.each(["", "abc", "-10", "1,234,56", "1.23.456", "10,999", ",50", "1e5"])("recusa %j", (text) =>
    expect(parseBRL(text)).toBeNull(),
  );

  it("o valor do campo de edição volta igual", () => {
    for (const cents of [1, 99, 100, 123_456, 2_000_000_000]) expect(parseBRL(centsToInput(cents))).toBe(cents);
    expect(formatBRL(2_000_000).replace(/\s/g, " ")).toBe("R$ 20.000,00");
  });
});

describe("datas", () => {
  it("não muda de dia por causa do fuso", () => {
    expect(dateToIso(isoToDate("2027-03-01"))).toBe("2027-03-01");
    expect(formatDate("2027-03-01")).toBe("01 mar 2027");
    expect(todayIso(new Date("2027-01-01T01:00:00Z"))).toBe("2026-12-31");
  });

  it("conta os dias em torno de 2027", () => {
    expect(yearCountdown("2026-12-31", 2027)).toBe("Falta 1 dia para 2027");
    expect(yearCountdown("2027-12-30", 2027)).toBe("Resta 1 dia de 2027");
    expect(yearCountdown("2027-12-31", 2027)).toBe("Hoje é o último dia de 2027");
    expect(yearCountdown("2028-01-01", 2027)).toContain("história");
  });
});

describe("progresso", () => {
  it("cobre zero, parcial, quase lá e acima da meta", () => {
    expect(computeProgress(0, 1000)).toEqual({ percent: 0, barPercent: 0, remainingCents: 1000, reached: false });
    expect(computeProgress(255, 1000)).toMatchObject({ percent: 25.5, remainingCents: 745 });
    expect(computeProgress(99_999, 100_000)).toMatchObject({ percent: 99.9, reached: false });
    expect(computeProgress(1500, 1000)).toEqual({ percent: 150, barPercent: 100, remainingCents: 0, reached: true });
  });
});

describe("tema", () => {
  it("mantém o texto legível com qualquer cor", () => {
    const colors = ["#ffffff", "#000000", "#ffff00", "#777777", "#ff0000", "#0000ff"];
    const themes = [
      ...PALETTES.map((p) => p.colors),
      ...colors.flatMap((a) => colors.map((b) => ({ primaryColor: a, secondaryColor: b, accentColor: a }))),
    ];
    for (const theme of themes) {
      const v = themeVariables(theme);
      expect(contrast(v["--primary"], v["--on-primary"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v["--primary-text"], v["--soft"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v["--muted"], v["--soft"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(v["--ink"], v["--page"])).toBeGreaterThanOrEqual(7);
    }
    expect(readableOn("#ffffff")).not.toBe("#ffffff");
    expect(ensureContrast("#55705a", "#ffffff", 4.5)).toBe("#55705a");
  });

  it("só aceita hex completo", () => {
    const ok = { primaryColor: "#AABBCC", secondaryColor: "#000000", accentColor: "#123456" };
    expect(themeSchema.parse(ok).primaryColor).toBe("#aabbcc");
    expect(themeSchema.safeParse({ ...ok, accentColor: "red;}" }).success).toBe(false);
  });
});

describe("redirecionamento", () => {
  it("aceita caminhos internos e recusa outros sites", () => {
    expect(safePath("/convite/ABC?x=1")).toBe("/convite/ABC?x=1");
    for (const bad of ["//mal.com", "/\\mal.com", "https://mal.com", "javascript:x", undefined, "/.//mal.com"])
      expect(safePath(bad)).toBe("/");
  });
});

describe("schemas", () => {
  const goal = { title: " Viajar ", category: "VIAGEM", status: "PENDENTE", targetDate: "2027-07-10" };

  it("meta: limpa texto e exige data de 2027", () => {
    expect(goalSchema.parse(goal)).toMatchObject({ title: "Viajar", description: null });
    for (const bad of [{ targetDate: "2028-01-01" }, { targetDate: "2027-02-30" }, { title: "  " }, { category: "X" }])
      expect(goalSchema.safeParse({ ...goal, ...bad }).success).toBe(false);
  });

  it("aporte: aceita data anterior a 2027 e recusa zero", () => {
    const base = { amount: "150,00", date: "2026-12-20", contributorId: "", note: "" };
    expect(contributionSchema.parse(base)).toEqual({
      amount: 15_000,
      date: "2026-12-20",
      contributorId: null,
      note: null,
    });
    for (const amount of ["0", "x", "30.000.000"])
      expect(contributionSchema.safeParse({ ...base, amount }).success).toBe(false);
  });

  it("cadastro: normaliza e-mail e limita a senha a 72 bytes", () => {
    const user = { name: "Ana", email: " ANA@Exemplo.com ", password: "12345678" };
    expect(registerSchema.parse(user).email).toBe("ana@exemplo.com");
    expect(registerSchema.safeParse({ ...user, password: "é".repeat(40) }).success).toBe(false);
  });
});
