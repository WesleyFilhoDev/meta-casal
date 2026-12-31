import { z } from "zod";
import { HEX_COLOR } from "../theme";
import { requiredText } from "./common";

const color = z.string().regex(HEX_COLOR, "Escolha uma cor válida").toLowerCase();

export const spaceNameSchema = z.object({ name: requiredText("Informe o nome do casal", 60) });

export const themeSchema = z.object({ primaryColor: color, secondaryColor: color, accentColor: color });

export const inviteCodeSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{10}$/, "O código tem 10 letras e números"),
});
