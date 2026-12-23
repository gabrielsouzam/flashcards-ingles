export type SentenceParts = { before: string; target: string; after: string };

/** Separa a frase em volta do trecho entre asteriscos; `null` se não houver exatamente um trecho. */
export function splitSentence(sentence: string): SentenceParts | null {
  const [before, target, after, ...rest] = sentence.split('*');
  if (before === undefined || !target?.trim() || after === undefined || rest.length > 0) {
    return null;
  }
  return { before, target, after };
}
