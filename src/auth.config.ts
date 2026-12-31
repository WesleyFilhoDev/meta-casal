import type { NextAuthConfig } from "next-auth";

/** Parte leve da configuração, usada pelo proxy: sem banco e sem bcrypt. */
export const authConfig = {
  pages: { signIn: "/login", error: "/login" },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
