import { choose, createGoal, expect, signUp, test } from "./helpers";

test("cria, filtra, edita, muda status e exclui metas", async ({ page }) => {
  await signUp(page, "Ana");
  await createGoal(page, "Conhecer Lisboa", "Viagem");
  await createGoal(page, "Reformar a cozinha", "Casa");
  const lisboa = page.getByRole("heading", { name: "Conhecer Lisboa" });
  const cozinha = page.getByRole("heading", { name: "Reformar a cozinha" });

  await choose(page, "Categoria", "Casa");
  await expect(page).toHaveURL("/metas?categoria=CASA");
  await expect(lisboa).toBeHidden();
  await choose(page, "Categoria", "Todas");
  await expect(lisboa).toBeVisible();

  await choose(page, "Status da meta Conhecer Lisboa", "Concluída");
  await expect(page.getByLabel("Status da meta Conhecer Lisboa")).toHaveAttribute("aria-busy", "false");
  await page.reload();
  await expect(page.getByLabel("Status da meta Conhecer Lisboa")).toHaveText("Concluída");
  await choose(page, "Status", "Pendente");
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

test("seletor funciona pelo teclado dentro do modal", async ({ page }) => {
  await signUp(page, "Ana");
  await page.goto("/metas");
  await page.getByRole("button", { name: "Nova meta" }).click();
  const dialog = page.getByRole("dialog");
  const category = dialog.getByRole("combobox", { name: "Categoria" });
  await category.focus();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog.getByRole("listbox")).toBeHidden();
  await expect(dialog).toBeVisible();

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(category).toHaveText("Casa");
  await page.keyboard.type("sa");
  await page.keyboard.press("Enter");
  await expect(category).toHaveText("Saúde");
  await expect(category).toBeFocused();

  await dialog.getByLabel("Título").fill("Correr 10 km");
  await dialog.getByRole("button", { name: "Criar meta" }).click();
  await expect(page.getByText("Saúde, até 31 dez 2027")).toBeVisible();
});
