import type { NextConfig } from "next";

// No GitHub Codespaces, o túnel troca o host, mas mantém `localhost` como origem, e o Next
// recusaria todos os formulários. A liberação vale só ali e só em desenvolvimento.
const inCodespacesDev = process.env.NODE_ENV === "development" && process.env.CODESPACES === "true";

const nextConfig: NextConfig = {
  // O terminal de desenvolvimento mostraria os argumentos das actions, incluindo e-mail e senha.
  logging: { serverFunctions: false },
  ...(inCodespacesDev && {
    allowedDevOrigins: ["*.app.github.dev"],
    experimental: { serverActions: { allowedOrigins: ["localhost:3000"] } },
  }),
  images: {
    // Fotos servidas pela CDN do UploadThing.
    remotePatterns: [{ protocol: "https", hostname: "*.ufs.sh", pathname: "/f/**" }],
  },
};

export default nextConfig;
