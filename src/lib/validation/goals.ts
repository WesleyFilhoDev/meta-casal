import { z } from "zod";
import { GOAL_YEAR } from "../constants";
import { optionalText, requiredText } from "./common";

export const GOAL_STATUSES = ["PENDENTE", "EM_ANDAMENTO", "CONCLUIDA"] as const;
export const GOAL_CATEGORIES = ["VIAGEM", "CASA", "CARREIRA", "SAUDE", "LAZER", "OUTRO"] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];
export type GoalCategory = (typeof GOAL_CATEGORIES)[number];

export const STATUS_LABEL: Record<GoalStatus, string> = {
  PENDENTE: "Pendente",
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDA: "Concluída",
};

export const CATEGORY_LABEL: Record<GoalCategory, string> = {
  VIAGEM: "Viagem",
  CASA: "Casa",
  CARREIRA: "Carreira",
  SAUDE: "Saúde",
  LAZER: "Lazer",
  OUTRO: "Outro",
};

export const statusSchema = z.enum(GOAL_STATUSES, "Escolha um status");
export const categorySchema = z.enum(GOAL_CATEGORIES, "Escolha uma categoria");

export const goalSchema = z.object({
  title: requiredText("Dê um título para a meta", 120),
  description: optionalText(1000),
  category: categorySchema,
  status: statusSchema,
  targetDate: z.iso
    .date("Informe uma data válida")
    .refine((iso) => iso.startsWith(`${GOAL_YEAR}-`), `A data precisa ser em ${GOAL_YEAR}`),
});
