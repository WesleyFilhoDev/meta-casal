import { randomUUID } from "node:crypto";
import { startFakeUploadThing } from "./fake-uploadthing";
import { expect, signUp, test } from "./helpers";

test("nome e cores valem para o app inteiro", async ({ page }) => {
  await signUp(page, "Ana");
  await page.goto("/configuracoes");
  await page.getByLabel("Nome ou apelido do casal").fill("Wesley & Ana");
  await page.getByRole("button", { name: "Salvar nome" }).click();
  await expect(page.getByText("Nome atualizado")).toBeVisible();

  await page.getByRole("button", { name: "Mar" }).click();
  await page.getByLabel("Destaque").fill("#ff0000");
  await page.getByRole("button", { name: "Salvar cores" }).click();
  await expect(page.getByText("Cores atualizadas")).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Wesley & Ana", level: 1 })).toBeVisible();
  const root = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return [style.getPropertyValue("--primary"), style.getPropertyValue("--accent")];
  });
  expect(root).toEqual(["#2f6277", "#ff0000"]);
});

test("galeria: legenda, capa, ordem e remoção", async ({ page, sql }) => {
  await page.route("**/_next/image**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#8a9"/></svg>',
    }),
  );
  const email = await signUp(page, "Ana");
  for (const [position, caption] of ["Praia", "Serra", "Casa"].entries()) {
    const key = randomUUID();
    await sql.query(
      `INSERT INTO "Photo" (id, url, "fileKey", caption, position, "coupleSpaceId")
       SELECT $1, $2, $1, $3, $4, "coupleSpaceId" FROM "User" WHERE email = $5`,
      [key, `https://teste.ufs.sh/f/${key}`, caption, position, email],
    );
  }
  await page.goto("/galeria");
  const captions = page.locator("main li p");
  await expect(captions).toHaveText(["Praia", "Serra", "Casa"]);

  await page.getByRole("button", { name: "Mover Casa para trás" }).click();
  await expect(captions).toHaveText(["Praia", "Casa", "Serra"]);

  await page.getByRole("button", { name: "Editar legenda de Praia" }).click();
  await page.getByRole("textbox", { name: "Legenda" }).fill("Fernando de Noronha");
  await page.getByRole("button", { name: "Salvar legenda" }).click();
  await expect(captions).toHaveText(["Fernando de Noronha", "Casa", "Serra"]);

  await page.getByRole("button", { name: "Usar como capa" }).first().click();
  await expect(page.getByRole("button", { name: "Remover da capa" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("img", { name: "Fernando de Noronha" })).toBeVisible();

  await page.goto("/galeria");
  await page.getByRole("button", { name: "Excluir Fernando de Noronha" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Excluir foto" }).click();
  await expect(captions).toHaveText(["Casa", "Serra"]);
  await page.goto("/");
  // Sem capa, sobram só as duas fotos do mural.
  await expect(page.locator("main section img")).toHaveCount(2);
});

test("mural mostra a galeria sem a capa e amplia as fotos", async ({ page, sql }) => {
  await page.route("**/_next/image**", (route) =>
    route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"/>' }),
  );
  const email = await signUp(page, "Ana");
  await expect(page.getByText("Adicionem fotos à galeria")).toBeVisible();
  for (let position = 0; position < 8; position++) {
    const key = randomUUID();
    await sql.query(
      `INSERT INTO "Photo" (id, url, "fileKey", caption, position, "coupleSpaceId")
       SELECT $1, $2, $1, $3, $4, "coupleSpaceId" FROM "User" WHERE email = $5`,
      [key, `https://teste.ufs.sh/f/${key}`, `Foto ${"ABCDEFGH"[position]}`, position, email],
    );
    if (position === 0)
      await sql.query(
        'UPDATE "CoupleSpace" SET "coverPhotoId" = $1 WHERE id = (SELECT "coupleSpaceId" FROM "User" WHERE email = $2)',
        [key, email],
      );
  }
  await page.goto("/");
  const wall = page.getByRole("region", { name: "Nossos momentos" });
  await expect(wall.getByRole("button")).toHaveCount(5);
  await expect(wall.getByRole("button", { name: "Ampliar Foto A" })).toHaveCount(0);

  // As 7 fotos fora a capa ficam acessíveis, mesmo as que não cabem no mural.
  await wall.getByRole("button", { name: "Ampliar Foto F e ver mais 2" }).click();
  const viewer = page.getByRole("dialog", { name: "Fotos do casal" });
  await expect(viewer.getByText("5 de 7")).toBeVisible();
  await viewer.getByRole("button", { name: "Próxima foto" }).click();
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByRole("img", { name: "Foto H" })).toBeVisible();
  await expect(viewer.getByRole("button", { name: "Próxima foto" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
});

test("fotos enviadas aparecem na galeria sem recarregar", async ({ page }) => {
  const stop = await startFakeUploadThing();
  try {
    await signUp(page, "Ana");
    await page.goto("/galeria");
    const photo = (name: string) => ({ name, mimeType: "image/png", buffer: Buffer.alloc(64, 1) });
    await page.getByLabel("Escolher fotos").setInputFiles([photo("a.png"), photo("b.png")]);
    await expect(page.getByRole("button", { name: "Usar como capa" })).toHaveCount(2);
    await expect(page.getByRole("button", { name: "Adicionar fotos" })).toBeEnabled();

    await page
      .getByLabel("Escolher fotos")
      .setInputFiles({ name: "grande.png", mimeType: "image/png", buffer: Buffer.alloc(5 * 1024 * 1024) });
    await expect(page.getByText("“grande.png” passa de 4 MB")).toBeVisible();
  } finally {
    await stop();
  }
});

test("envio de fotos exige sessão", async ({ request }) => {
  const response = await request.post("/api/uploadthing?slug=couplePhoto&actionType=upload", {
    data: { files: [{ name: "a.png", size: 10, type: "image/png" }], input: null },
  });
  expect(response.ok()).toBe(false);
  // Garante que a recusa vem da nossa verificação, e não de falta de configuração.
  expect(await response.text()).toContain("Entre na sua conta para enviar fotos");
});
