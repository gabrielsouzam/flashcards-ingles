import type { ReviewRating } from './schemas/cards';

export type AnswerResult = 'correct' | 'almost' | 'wrong';

const MAX_LENGTH_WITHOUT_TOLERANCE = 3;

function normalizeAnswer(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^\p{L}\p{N}' -]/gu, '')
    .replace(/[-\s]+/g, ' ')
    .trim();
}

/** Para textos diferentes: uma letra trocada, a mais ou a menos. */
function isOneEditApart(a: string, b: string): boolean {
  let start = 0;
  while (start < a.length && a[start] === b[start]) start += 1;

  const isReplaced = a.slice(start + 1) === b.slice(start + 1);
  const isMissing = a.slice(start) === b.slice(start + 1);
  const isExtra = a.slice(start + 1) === b.slice(start);
  return isReplaced || isMissing || isExtra;
}

export function checkAnswer(answer: string, target: string): AnswerResult {
  const given = normalizeAnswer(answer);
  const expected = normalizeAnswer(target);

  if (given === expected) return 'correct';
  // Em palavra curta, uma letra diferente costuma ser outra palavra: "in" e "on".
  if (expected.length <= MAX_LENGTH_WITHOUT_TOLERANCE) return 'wrong';
  return isOneEditApart(given, expected) ? 'almost' : 'wrong';
}

/** Nota que a tela sugere. `seen` é o cartão de entender, sem resposta digitada. */
export function suggestRating(result: AnswerResult | 'skipped' | 'seen'): ReviewRating {
  if (result === 'correct' || result === 'seen') return 'good';
  return result === 'almost' ? 'hard' : 'again';
}
