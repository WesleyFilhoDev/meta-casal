import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

const PUBLIC_PATHS = ["/login", "/cadastro"];

/** Redirecionamento de conveniência. A autorização de fato está em `requireSpace()`. */
export default auth((request) => {
  const { pathname, search } = request.nextUrl;
  if (request.auth || PUBLIC_PATHS.includes(pathname)) return;
  const login = new URL("/login", request.nextUrl);
  if (pathname !== "/") login.searchParams.set("callbackUrl", pathname + search);
  return NextResponse.redirect(login);
});

export const config = {
  // As rotas de API ficam de fora: Auth.js e UploadThing fazem a própria verificação.
  matcher: ["/((?!api/|_next/|.*\\.(?:ico|png|svg|jpg|webp|txt)$).*)"],
};
