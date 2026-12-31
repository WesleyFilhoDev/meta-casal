import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";
import { FAKE_INGEST_URL, FAKE_TOKEN } from "./e2e/fake-uploadthing";

const PORT = 3100;

/** Roda sobre o build (`npm run build`) e o banco de DATABASE_URL. Cada teste cria as próprias contas. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  use: { baseURL: `http://localhost:${PORT}`, locale: "pt-BR", trace: "off" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    // Chaves fictícias: o envio de fotos vai para o servidor de e2e/fake-uploadthing.ts.
    env: { AUTH_TRUST_HOST: "true", UPLOADTHING_TOKEN: FAKE_TOKEN, UPLOADTHING_INGEST_URL: FAKE_INGEST_URL },
    reuseExistingServer: false,
  },
});
