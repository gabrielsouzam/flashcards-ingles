import { z } from 'zod';

import { findSentenceError } from '../sentence';

/** Bem acima de uma aula: só barra um arquivo errado. */
export const MAX_WORDS_PER_IMPORT = 200;

const SentenceSchema = z
  .string()
  .trim()
  .min(1, 'Preencha a frase em inglês.')
  .superRefine((sentence, context) => {
    const error = sentence ? findSentenceError(sentence) : null;
    if (error)
      context.addIssue({
        code: 'custom',
        message: `${error.charAt(0).toUpperCase()}${error.slice(1)}.`,
      });
  });

/** O que o Gabriel pode editar numa palavra. */
export const WordContentSchema = z.object({
  term: z.string().trim().min(1, 'Preencha a palavra.'),
  translation: z.string().trim().min(1, 'Preencha a tradução.'),
  sentence: SentenceSchema,
  sentenceTranslation: z.string().trim().min(1, 'Preencha a frase em português.'),
  note: z.string().trim(),
});
export type WordContent = z.infer<typeof WordContentSchema>;

const LessonSchema = z.object({
  lessonDate: z.iso.date('A data da aula é inválida.').nullable(),
  lessonTopic: z.string().trim(),
});

const WordIdSchema = z.number().int().positive();

/**
 * Resposta da API. Só confere a forma: se uma regra de edição mudar, uma palavra antiga não pode
 * impedir a lista de abrir.
 */
export const WordSchema = z.object({
  id: WordIdSchema,
  term: z.string(),
  translation: z.string(),
  sentence: z.string(),
  sentenceTranslation: z.string(),
  note: z.string(),
  lessonDate: z.string().nullable(),
  lessonTopic: z.string(),
  /** Vencimento de cada cartão, em UTC; `null` se ele ainda é novo. */
  recognizeDueAt: z.iso.datetime().nullable(),
  produceDueAt: z.iso.datetime().nullable(),
});
export type Word = z.infer<typeof WordSchema>;

export const WordListSchema = z.array(WordSchema);

export const ImportedWordSchema = z.object({
  ...WordContentSchema.shape,
  ...LessonSchema.shape,
  /** Palavra repetida a atualizar, mantendo o progresso; `null` cria uma palavra. */
  existingWordId: WordIdSchema.nullable(),
});
export type ImportedWord = z.infer<typeof ImportedWordSchema>;

function hasUniqueTargets(words: ImportedWord[]): boolean {
  const ids = words.flatMap(({ existingWordId }) => existingWordId ?? []);
  return new Set(ids).size === ids.length;
}

export const ImportRequestSchema = z.object({
  words: z
    .array(ImportedWordSchema)
    .min(1, 'Não há palavra para importar.')
    .max(MAX_WORDS_PER_IMPORT, `Importe até ${String(MAX_WORDS_PER_IMPORT)} palavras por vez.`)
    .refine(hasUniqueTargets, 'A mesma palavra seria atualizada duas vezes.'),
});
export type ImportRequest = z.infer<typeof ImportRequestSchema>;

export const ImportResultSchema = z.object({
  createdCount: z.number().int(),
  updatedCount: z.number().int(),
});
export type ImportResult = z.infer<typeof ImportResultSchema>;
