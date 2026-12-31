import { createRouteHandler } from "uploadthing/next";
import { uploadRouter } from "./core";

export const { GET, POST } = createRouteHandler({
  router: uploadRouter,
  config: {
    // Em desenvolvimento é o próprio app que se chama para gravar a foto. Atrás de um túnel (Codespaces),
    // o endereço deduzido dos cabeçalhos é inacessível, e a foto subiria sem nunca aparecer na galeria.
    callbackUrl:
      process.env.NODE_ENV === "development"
        ? `http://localhost:${process.env.PORT ?? 3000}/api/uploadthing`
        : undefined,
  },
});
