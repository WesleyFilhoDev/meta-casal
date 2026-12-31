import { z } from "zod";
import { optionalText } from "./common";

export const captionSchema = z.object({ caption: optionalText(140) });
export const directionSchema = z.enum(["up", "down"]);
