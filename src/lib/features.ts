import "server-only";

/** Recursos que dependem de chaves externas somem da interface quando não configurados. */
export const features = {
  get google() {
    return Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
  },
  get uploads() {
    return Boolean(process.env.UPLOADTHING_TOKEN);
  },
};
