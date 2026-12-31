import { expect, PASSWORD, signUp, test } from "./helpers";

test("protege rotas e volta ao destino depois do login", async ({ page }) => {
  await page.goto("/metas?status=PENDENTE");
  await expect(page).toHaveURL(/\/login\?callbackUrl=/);

  const email = await signUp(page, "Wesley Filho");
  await expect(page).toHaveURL("/");
  await page.goto("/login");
  await expect(page).toHaveURL("/");

  await page.goto("/configuracoes");
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await expect(page).toHaveURL("/login");

  await page.goto("/metas?status=PENDENTE");
  await page.getByLabel("E-mail").fill(email.toUpperCase());
  await page.getByLabel("Senha").fill("senha-errada");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("E-mail ou senha incorretos")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue(email.toUpperCase());

  await page.getByLabel("Senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/metas?status=PENDENTE");
});

test("recusa e-mail repetido e guarda só o hash da senha", async ({ page, browser, sql }) => {
  const email = await signUp(page, "Ana");
  const { rows } = await sql.query('SELECT "passwordHash" FROM "User" WHERE email = $1', [email]);
  expect(rows[0].passwordHash).toMatch(/^\$2[aby]\$12\$/);

  const other = await (await browser.newContext()).newPage();
  await other.goto("/cadastro");
  await other.getByLabel("Seu nome").fill("Outra Ana");
  await other.getByLabel("E-mail").fill(email);
  await other.getByLabel("Senha").fill(PASSWORD);
  await other.getByRole("button", { name: "Criar conta" }).click();
  await expect(other.getByText("Já existe uma conta com este e-mail")).toBeVisible();
});

test("sessão de conta removida volta ao login sem laço", async ({ page, sql }) => {
  const email = await signUp(page, "Ana");
  await sql.query('DELETE FROM "User" WHERE email = $1', [email]);
  await page.goto("/");
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
});

test("não aceita callbackUrl para outro site", async ({ page }) => {
  await signUp(page, "Ana", "/cadastro?callbackUrl=https://example.com/x");
  await expect(page).toHaveURL("/");
});
