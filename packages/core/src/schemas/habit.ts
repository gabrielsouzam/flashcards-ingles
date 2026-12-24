import { z } from 'zod';

export const HABIT_KINDS = ['video', 'podcast'] as const;
export type HabitKind = (typeof HABIT_KINDS)[number];

const MAX_SOURCE_LENGTH = 500;

/** O que o Gabriel conta sobre o vídeo ou podcast do dia. */
export const HabitDetailsSchema = z.object({
  kind: z.enum(HABIT_KINDS),
  /** Título ou link; vazio se ele não quis dizer. */
  source: z
    .string()
    .trim()
    .max(MAX_SOURCE_LENGTH, `Use até ${String(MAX_SOURCE_LENGTH)} caracteres no título ou link.`),
});
export type HabitDetails = z.infer<typeof HabitDetailsSchema>;

/** Um dia cumprido; dia sem hábito não tem registro. */
export const HabitDaySchema = z.object({
  date: z.iso.date(),
  kind: z.enum(HABIT_KINDS),
  source: z.string(),
});
export type HabitDay = z.infer<typeof HabitDaySchema>;

export const HabitWeekSchema = z.object({
  /** O dia que vale para o servidor. */
  today: z.iso.date(),
  /** Dias cumpridos na semana de `today`, em ordem. */
  days: z.array(HabitDaySchema),
});
export type HabitWeek = z.infer<typeof HabitWeekSchema>;
