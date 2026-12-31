import { randomUUID } from "node:crypto";
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { Pool } from "pg";

export const PASSWORD = "senha-segura-2027";

export const test = base.extend<object, { sql: Pool }>({
  sql: [
    async ({}, use) => {
      const host = new URL(process.env.DATABASE_URL ?? "").hostname;
      // Os testes escrevem no banco: nunca devem apontar para o de produção.
      if (!["localhost", "127.0.0.1"].includes(host)) throw new Error("Use um banco local para os testes e2e");
      const pool = new Pool({ connectionString: process.env.DATABASE_URL });
      await use(pool);
      await pool.end();
    },
    { scope: "worker" },
  ],
});

export { expect };

export async function signUp(page: Page, name: string, path = "/cadastro") {
  const email = `${randomUUID()}@teste.local`;
  await page.goto(path);
  await page.getByLabel("Seu nome").fill(name);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await page.waitForURL((url) => url.pathname !== "/cadastro");
  return email;
}

/** Escolhe uma opção no seletor estilizado. */
export async function choose(scope: Page | Locator, label: string, option: string) {
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await scope.getByRole("option", { name: option, exact: true }).click();
}

export async function createGoal(page: Page, title: string, category = "Viagem") {
  await page.goto("/metas");
  await page.getByRole("button", { name: "Nova meta" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título").fill(title);
  await choose(dialog, "Categoria", category);
  await dialog.getByRole("button", { name: "Criar meta" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

export async function setFinancialGoal(page: Page, value: string) {
  await page.goto("/financeiro");
  await page.getByRole("button", { name: "Definir meta financeira" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título").fill("Entrada do apartamento");
  await dialog.getByLabel("Valor da meta").fill(value);
  await dialog.getByRole("button", { name: "Salvar meta" }).click();
  await expect(dialog).toBeHidden();
}

export async function addContribution(page: Page, amount: string, note = "") {
  await page.getByRole("button", { name: "Novo aporte" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Valor").fill(amount);
  await dialog.getByLabel("Observação").fill(note);
  await dialog.getByRole("button", { name: "Registrar aporte" }).click();
  await expect(dialog).toBeHidden();
}
