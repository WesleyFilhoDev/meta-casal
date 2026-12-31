import { createHmac } from "node:crypto";
import { createServer, type ServerResponse } from "node:http";

export const FAKE_API_KEY = "sk_test_ficticio";
export const FAKE_INGEST_PORT = 3199;
export const FAKE_INGEST_URL = `http://localhost:${FAKE_INGEST_PORT}`;
export const FAKE_TOKEN = Buffer.from(
  JSON.stringify({ apiKey: FAKE_API_KEY, appId: "ficticio", regions: ["sea1"] }),
).toString("base64");

type Metadata = { fileKeys: string[]; metadata: object; isDev: boolean; callbackUrl: string; callbackSlug: string };

/**
 * Imita o servidor de envio do UploadThing: recebe o arquivo e avisa o app, que então grava a foto.
 * Em produção o aviso é uma requisição ao app; em desenvolvimento, desce pela resposta de /route-metadata.
 */
export async function startFakeUploadThing() {
  const registered = new Map<string, { info: Metadata; stream?: ServerResponse }>();
  const finished = new Map<string, () => void>();

  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", FAKE_INGEST_URL);
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.setHeader("Access-Control-Allow-Headers", "*");
    response.setHeader("Access-Control-Allow-Methods", "*");
    response.setHeader("Access-Control-Expose-Headers", "*");
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    const json = (body: object) => {
      response.setHeader("Content-Type", "application/json");
      response.end(JSON.stringify(body));
    };

    if (url.pathname === "/route-metadata") {
      const info: Metadata = JSON.parse(Buffer.concat(chunks).toString());
      for (const key of info.fileKeys) registered.set(key, { info, stream: info.isDev ? response : undefined });
      if (info.isDev) response.flushHeaders();
      else json({ ok: true });
      return;
    }
    if (url.pathname === "/callback-result") {
      finished.get(JSON.parse(Buffer.concat(chunks).toString()).fileKey)?.();
      return json({ ok: true });
    }
    if (request.method !== "PUT") {
      response.setHeader("x-ut-range-start", "0");
      return response.end();
    }

    const key = url.pathname.slice(1);
    // O navegador pode terminar o envio antes de o app registrar os metadados.
    for (let i = 0; i < 100 && !registered.has(key); i++) await new Promise((resolve) => setTimeout(resolve, 20));
    const { info, stream } = registered.get(key)!;
    const ufsUrl = `https://ficticio.ufs.sh/f/${key}`;
    const urls = { url: ufsUrl, appUrl: ufsUrl, ufsUrl, fileHash: "hash" };
    const payload = JSON.stringify({
      status: "uploaded",
      metadata: info.metadata,
      origin: FAKE_INGEST_URL,
      file: {
        ...urls,
        key,
        name: url.searchParams.get("x-ut-file-name"),
        size: Number(url.searchParams.get("x-ut-file-size")),
        type: url.searchParams.get("x-ut-file-type"),
        lastModified: 0,
        customId: null,
      },
    });
    const signature = `hmac-sha256=${createHmac("sha256", FAKE_API_KEY).update(payload).digest("hex")}`;
    const done = new Promise<void>((resolve) => {
      finished.set(key, resolve);
      setTimeout(resolve, 5000).unref();
    });
    if (stream) stream.write(JSON.stringify({ payload, signature, hook: "callback" }) + "\n");
    else
      await fetch(`${info.callbackUrl}?slug=${info.callbackSlug}`, {
        method: "POST",
        headers: { "uploadthing-hook": "callback", "x-uploadthing-signature": signature },
        body: payload,
      });
    await done;
    json({ ...urls, serverData: null });
  });

  await new Promise<void>((resolve) => server.listen(FAKE_INGEST_PORT, resolve));
  return async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  };
}
