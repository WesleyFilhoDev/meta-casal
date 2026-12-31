import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
// Token fictício: ativa a interface de upload sem alcançar nenhuma conta real.
const FAKE_UPLOADTHING_TOKEN = Buffer.from(
  JSON.stringify({ apiKey: "sk_test_ficticio", appId: "ficticio", regions: ["sea1"] }),
).toString("base64");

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
    env: { AUTH_TRUST_HOST: "true", UPLOADTHING_TOKEN: FAKE_UPLOADTHING_TOKEN },
    reuseExistingServer: false,
  },
});
