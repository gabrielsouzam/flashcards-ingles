import { z } from 'zod';

export const DEFAULT_NEW_CARDS_PER_DAY = 10;
export const MIN_NEW_CARDS_PER_DAY = 1;
export const MAX_NEW_CARDS_PER_DAY = 100;

const LIMIT_MESSAGE = `Escolha um número de ${String(MIN_NEW_CARDS_PER_DAY)} a ${String(MAX_NEW_CARDS_PER_DAY)}.`;

export const SettingsSchema = z.object({
  newCardsPerDay: z
    .number(LIMIT_MESSAGE)
    .int(LIMIT_MESSAGE)
    .min(MIN_NEW_CARDS_PER_DAY, LIMIT_MESSAGE)
    .max(MAX_NEW_CARDS_PER_DAY, LIMIT_MESSAGE),
});
export type Settings = z.infer<typeof SettingsSchema>;
