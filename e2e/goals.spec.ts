import { createGoal, expect, signUp, test } from "./helpers";

test("cria, filtra, edita, muda status e exclui metas", async ({ page }) => {
  await signUp(page, "Ana");
  await createGoal(page, "Conhecer Lisboa", "Viagem");
  await createGoal(page, "Reformar a cozinha", "Casa");
  const lisboa = page.getByRole("heading", { name: "Conhecer Lisboa" });
  const cozinha = page.getByRole("heading", { name: "Reformar a cozinha" });

  await page.getByLabel("Categoria").selectOption("Casa");
  await expect(page).toHaveURL("/metas?categoria=CASA");
  await expect(lisboa).toBeHidden();
  await page.getByLabel("Categoria").selectOption("");
  await expect(lisboa).toBeVisible();

  await page.getByLabel("Status da meta Conhecer Lisboa").selectOption("Concluída");
  await expect(page.getByLabel("Status da meta Conhecer Lisboa")).toBeEnabled();
  await page.reload();
  await expect(page.getByLabel("Status da meta Conhecer Lisboa")).toHaveValue("CONCLUIDA");
  await page.getByLabel("Status", { exact: true }).selectOption("Pendente");
  await expect(lisboa).toBeHidden();
  await expect(cozinha).toBeVisible();

  await page.getByRole("button", { name: "Editar meta Reformar a cozinha" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Data-alvo").fill("2028-01-01");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(dialog.getByText("A data precisa ser em 2027")).toBeVisible();
  await dialog.getByLabel("Data-alvo").fill("2027-03-01");
  await dialog.getByLabel("Título").fill("Cozinha nova");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("heading", { name: "Cozinha nova" })).toBeVisible();
  await expect(page.getByText("Casa, até 01 mar 2027")).toBeVisible();

  await page.getByRole("button", { name: "Excluir meta Cozinha nova" }).click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByRole("heading", { name: "Cozinha nova" })).toBeVisible();
  await page.getByRole("button", { name: "Excluir meta Cozinha nova" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Excluir meta" }).click();
  await expect(page.getByText("Nenhuma meta com esses filtros")).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("1 de 1 concluída")).toBeVisible();
});
