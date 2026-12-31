import { addContribution, expect, setFinancialGoal, signUp, test } from "./helpers";

test("aportes atualizam total, restante, percentual e histórico", async ({ page }) => {
  await signUp(page, "Ana");
  await setFinancialGoal(page, "20.000,00");
  const summary = page.getByRole("region", { name: "Resumo" });
  await expect(summary).toContainText("0%");

  await addContribution(page, "1.500,50", "Décimo terceiro");
  await addContribution(page, "3500");
  await expect(summary).toContainText(/R\$\s5\.000,50/);
  await expect(summary).toContainText(/R\$\s14\.999,50/);
  await expect(summary).toContainText("25%");

  await page.getByRole("button", { name: /Editar aporte de R\$\s3\.500,00/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Valor").fill("abc");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(dialog.getByText("Informe um valor como 1.500,00")).toBeVisible();
  await dialog.getByLabel("Valor").fill("8.499,50");
  await dialog.getByLabel("Quem fez").selectOption("Nós dois");
  await dialog.getByLabel("Data do aporte").fill("2026-11-05");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(summary).toContainText("50%");
  await expect(page.getByRole("listitem").filter({ hasText: "05 nov 2026, Nós dois" })).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
  await page.getByRole("button", { name: /Excluir aporte de R\$\s1\.500,50/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Excluir aporte" }).click();
  await expect(page.getByText("42,4%")).toBeVisible();

  await addContribution(page, "15.000");
  await expect(page.getByText("117,4%")).toBeVisible();
  await expect(page.getByText("Vocês chegaram lá!")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
});
