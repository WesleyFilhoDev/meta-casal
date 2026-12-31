import type { Page } from "@playwright/test";
import { addContribution, createGoal, expect, setFinancialGoal, signUp, test } from "./helpers";

async function createInvite(page: Page) {
  await page.goto("/configuracoes");
  await page.getByRole("button", { name: "Gerar convite" }).click();
  return (await page.locator("strong.font-mono").innerText()).trim();
}

test("convite une o casal, só vale uma vez e o espaço comporta duas pessoas", async ({ browser, sql }) => {
  const [ana, bia, caio] = await Promise.all(
    [0, 1, 2].map(async () => (await browser.newContext()).newPage()),
  );
  await signUp(ana, "Wesley Filho");
  await createGoal(ana, "Conhecer Lisboa");
  const code = await createInvite(ana);

  // O link sobrevive ao cadastro.
  await bia.goto(`/convite/${code}`);
  await bia.getByRole("link", { name: "Criar conta" }).click();
  await bia.waitForURL(/cadastro/);
  const email = await signUp(bia, "Ana Souza", bia.url());
  await expect(bia).toHaveURL(`/convite/${code}`);
  const before = await sql.query('SELECT "coupleSpaceId" AS id FROM "User" WHERE email = $1', [email]);
  await bia.getByRole("button", { name: "Entrar neste espaço" }).click();
  await expect(bia.getByRole("heading", { name: "Wesley & Ana", level: 1 })).toBeVisible();
  await expect(bia.getByRole("heading", { name: "Conhecer Lisboa" })).toBeVisible();
  const old = await sql.query('SELECT 1 FROM "CoupleSpace" WHERE id = $1', [before.rows[0].id]);
  expect(old.rowCount).toBe(0);

  await setFinancialGoal(bia, "1000");
  await addContribution(bia, "100");
  await ana.goto("/financeiro");
  await expect(ana.getByText("Ana Souza")).toBeVisible();
  await ana.goto("/configuracoes");
  await expect(ana.getByRole("button", { name: "Gerar convite" })).toBeHidden();

  await signUp(caio, "Caio");
  await caio.goto(`/convite/${code}`);
  await expect(caio.getByText("Este convite não vale mais")).toBeVisible();

  // Mesmo com um código ativo, um espaço completo recusa a terceira pessoa.
  await sql.query(
    `UPDATE "CoupleSpace" SET "inviteCode" = $1, "inviteExpiresAt" = now() + interval '1 day'
     WHERE id = (SELECT "coupleSpaceId" FROM "User" WHERE email = $2)`,
    [code, email],
  );
  await caio.goto(`/convite/${code}`);
  await caio.getByRole("button", { name: "Entrar neste espaço" }).click();
  await expect(caio.getByText("Este espaço já está completo.")).toBeVisible();
});

test("convite expirado é recusado e quem já tem conteúdo não perde nada", async ({ browser, sql }) => {
  const [ana, bia] = await Promise.all([0, 1].map(async () => (await browser.newContext()).newPage()));
  await Promise.all([signUp(ana, "Wesley"), signUp(bia, "Ana")]);
  const code = await createInvite(ana);
  await createGoal(bia, "Minha meta");

  await bia.goto(`/convite/${code}`);
  const accept = bia.getByRole("button", { name: "Entrar neste espaço" });
  await accept.click();
  await expect(bia.getByText("Seu espaço atual já tem metas ou fotos")).toBeVisible();

  await sql.query(`UPDATE "CoupleSpace" SET "inviteExpiresAt" = now() - interval '1 day' WHERE "inviteCode" = $1`, [code]);
  await accept.click();
  await expect(bia.getByText("Este convite expirou")).toBeVisible();
  await bia.reload();
  await expect(bia.getByText("Este convite não vale mais")).toBeVisible();
  await bia.goto("/metas");
  await expect(bia.getByRole("heading", { name: "Minha meta" })).toBeVisible();
});

test("outra conta não altera dados alheios, mesmo trocando o id na requisição", async ({ browser, sql }) => {
  const [victim, attacker] = await Promise.all([0, 1].map(async () => (await browser.newContext()).newPage()));
  const [victimEmail, attackerEmail] = await Promise.all([signUp(victim, "Ana"), signUp(attacker, "Caio")]);
  await Promise.all(
    [victim, attacker].map(async (page) => {
      await createGoal(page, "Meta original");
      await setFinancialGoal(page, "1000");
      await addContribution(page, "100");
    }),
  );
  const ids = async (email: string) =>
    (
      await sql.query(
        `SELECT g.id AS goal, c.id AS contribution, u.id AS "user" FROM "User" u
         JOIN "Goal" g ON g."coupleSpaceId" = u."coupleSpaceId"
         JOIN "FinancialGoal" f ON f."coupleSpaceId" = u."coupleSpaceId"
         JOIN "Contribution" c ON c."financialGoalId" = f.id WHERE u.email = $1`,
        [email],
      )
    ).rows[0];
  const [theirs, own] = [await ids(victimEmail), await ids(attackerEmail)];

  let swapped = 0;
  await attacker.route("**/*", async (route) => {
    const body = route.request().postData();
    if (route.request().method() !== "POST" || !body) return route.continue();
    const forged = body
      .replaceAll(own.goal, theirs.goal)
      .replaceAll(own.contribution, theirs.contribution)
      .replaceAll(own.user, theirs.user);
    if (forged !== body) swapped++;
    await route.continue({ postData: forged });
  });

  await attacker.goto("/metas");
  await attacker.getByRole("button", { name: "Editar meta" }).click();
  await attacker.getByLabel("Título").fill("Invadida");
  await attacker.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(attacker.getByText("Esta meta não existe mais")).toBeVisible();
  await attacker.getByRole("button", { name: "Cancelar" }).click();
  await attacker.getByLabel("Status da meta Meta original").selectOption("Concluída");
  await expect(attacker.getByText("Esta meta não existe mais")).toBeVisible();
  await attacker.getByRole("button", { name: "Excluir meta" }).click();
  await attacker.getByRole("dialog").getByRole("button", { name: "Excluir meta" }).click();
  await expect(attacker.getByRole("dialog")).toBeHidden();

  await attacker.goto("/financeiro");
  await attacker.getByRole("button", { name: "Editar aporte" }).click();
  await attacker.getByLabel("Valor").fill("999");
  await attacker.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(attacker.getByText("Escolha alguém do espaço de vocês")).toBeVisible();
  await attacker.getByLabel("Quem fez").selectOption("Nós dois");
  await attacker.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(attacker.getByText("Este aporte não existe mais")).toBeVisible();
  await attacker.getByRole("button", { name: "Cancelar" }).click();
  await attacker.getByRole("button", { name: "Excluir aporte" }).click();
  await attacker.getByRole("dialog").getByRole("button", { name: "Excluir aporte" }).click();
  await expect(attacker.getByRole("dialog")).toBeHidden();

  expect(swapped).toBe(6);
  const { rows } = await sql.query(
    `SELECT g.title, g.status, c."amountCents" FROM "Goal" g, "Contribution" c WHERE g.id = $1 AND c.id = $2`,
    [theirs.goal, theirs.contribution],
  );
  expect(rows).toEqual([{ title: "Meta original", status: "PENDENTE", amountCents: 10_000 }]);
});
