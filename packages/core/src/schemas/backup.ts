import { z } from 'zod';

import { CARD_KINDS, CardScheduleSchema, REVIEW_RATINGS } from './cards';
import { HABIT_KINDS } from './habit';
import { SettingsSchema } from './settings';

const BackupReviewSchema = z.object({
  kind: z.enum(CARD_KINDS),
  rating: z.enum(REVIEW_RATINGS),
  reviewedAt: z.iso.datetime(),
  previousSchedule: CardScheduleSchema.nullable(),
});

/** Só confere a forma do conteúdo: uma regra de edição nova não pode inutilizar um backup antigo. */
const BackupWordSchema = z.object({
  term: z.string(),
  translation: z.string(),
  sentence: z.string(),
  sentenceTranslation: z.string(),
  note: z.string(),
  lessonDate: z.iso.date().nullable(),
  lessonTopic: z.string(),
  createdAt: z.string(),
  recognize: CardScheduleSchema.nullable(),
  produce: CardScheduleSchema.nullable(),
  /** Na ordem em que foram dadas. */
  reviews: z.array(BackupReviewSchema),
});
export type BackupWord = z.infer<typeof BackupWordSchema>;

/** Tudo do usuário, sem ids: a restauração cria outros. */
export const BackupSchema = z.object({
  /** Muda se o formato mudar de um jeito que impeça ler os arquivos antigos. */
  version: z.literal(1),
  exportedAt: z.iso.datetime(),
  settings: SettingsSchema,
  words: z.array(BackupWordSchema),
  habitDays: z.array(
    z.object({ date: z.iso.date(), kind: z.enum(HABIT_KINDS), source: z.string() }),
  ),
});
export type Backup = z.infer<typeof BackupSchema>;

export const RestoreResultSchema = z.object({ wordCount: z.number().int() });
export type RestoreResult = z.infer<typeof RestoreResultSchema>;
