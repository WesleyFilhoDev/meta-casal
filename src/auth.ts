import "server-only";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { compare } from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { authConfig } from "@/auth.config";
import { db } from "@/lib/db";
import { features } from "@/lib/features";
import { loginSchema } from "@/lib/validation/auth";

// Comparar sempre com algum hash evita revelar, pelo tempo de resposta, se o e-mail existe.
const DUMMY_HASH = "$2b$12$ZhiQZBmTo0GGlXPbcV/Y.OMbRpQqQ6GR7QOb6Xcx7ew/IuGMO0m1a";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(db),
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const user = await db.user.findUnique({ where: { email: parsed.data.email } });
        const valid = await compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
        if (!user?.passwordHash || !valid) return null;
        return { id: user.id, name: user.name, email: user.email, image: user.image };
      },
    }),
    // Contas com o mesmo e-mail não são vinculadas automaticamente: o e-mail do cadastro
    // com senha não é verificado, e o vínculo permitiria tomar a conta de outra pessoa.
    ...(features.google ? [Google] : []),
  ],
});
