import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // Migrações usam a conexão direta (sem pool). `prisma generate` não precisa de banco,
    // por isso a ausência da variável não é tratada como erro aqui.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || "",
  },
});
