import type { ParsedWord } from './lesson-parser';
import type { ImportedWord, Word } from './schemas/words';

export type ImportPreviewItem = {
  word: ParsedWord;
  status: 'new' | 'duplicate' | 'invalid';
  /** A mesma palavra já apareceu antes neste texto. */
  isRepeated: boolean;
  /** Palavras já cadastradas com o mesmo texto; mais de uma se houver outros sentidos. */
  existingWords: Word[];
  /** Palavra a atualizar; `null` cria uma nova. */
  targetId: number | null;
};

function normalizeTerm(term: string): string {
  return term.normalize('NFC').toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ').trim();
}

function hasSameText(a: string, b: string): boolean {
  return normalizeTerm(a) === normalizeTerm(b);
}

/**
 * Sugere qual cadastro cada palavra atualiza, sem repetir. Os de mesma tradução são reservados
 * antes; só então uma palavra com um único sentido cadastrado recebe esse sentido.
 */
function suggestTargets(items: readonly ImportPreviewItem[]): ImportPreviewItem[] {
  const usedIds = new Set<number>();
  const reserve = (word: Word | undefined): number | null => {
    if (!word) return null;
    usedIds.add(word.id);
    return word.id;
  };

  const withSameSense = items.map((item) => {
    const match = item.existingWords.find(
      ({ id, translation }) => !usedIds.has(id) && hasSameText(translation, item.word.translation),
    );
    return { ...item, targetId: reserve(match) };
  });
  return withSameSense.map((item) => {
    const [onlySense, ...others] = item.existingWords;
    if (item.targetId !== null || !onlySense || others.length > 0) return item;
    return { ...item, targetId: usedIds.has(onlySense.id) ? null : reserve(onlySense) };
  });
}

export function buildImportPreview(
  parsedWords: readonly ParsedWord[],
  knownWords: readonly Word[],
): ImportPreviewItem[] {
  const items = parsedWords.map((word, index): ImportPreviewItem => {
    if (word.errors.length > 0) {
      return { word, status: 'invalid', isRepeated: false, existingWords: [], targetId: null };
    }
    const existingWords = knownWords.filter(({ term }) => hasSameText(term, word.term));
    const isRepeated = parsedWords
      .slice(0, index)
      .some(({ term, errors }) => errors.length === 0 && hasSameText(term, word.term));
    const status = existingWords.length > 0 ? 'duplicate' : 'new';
    return { word, status, isRepeated, existingWords, targetId: null };
  });
  return suggestTargets(items);
}

/** Troca o destino de um item. Se outro item já atualizava essa palavra, ele passa a criar. */
export function changeImportTarget(
  items: readonly ImportPreviewItem[],
  index: number,
  targetId: number | null,
): ImportPreviewItem[] {
  return items.map((item, position) => {
    if (position === index) return { ...item, targetId };
    return targetId !== null && item.targetId === targetId ? { ...item, targetId: null } : item;
  });
}

/** Palavras prontas para enviar, sem as que têm erro. */
export function toImportedWords(items: readonly ImportPreviewItem[]): ImportedWord[] {
  return items
    .filter(({ status }) => status !== 'invalid')
    .map(({ word, targetId }) => ({
      term: word.term,
      translation: word.translation,
      sentence: word.sentence,
      sentenceTranslation: word.sentenceTranslation,
      note: word.note,
      lessonDate: word.lessonDate,
      lessonTopic: word.lessonTopic,
      existingWordId: targetId,
    }));
}
