export type SentenceParts = { before: string; target: string; after: string };

/** Separa a frase em volta do trecho entre asteriscos; `null` se não houver exatamente um trecho. */
export function splitSentence(sentence: string): SentenceParts | null {
  const [before, target, after, ...rest] = sentence.split('*');
  if (before === undefined || !target?.trim() || after === undefined || rest.length > 0) {
    return null;
  }
  return { before, target, after };
}

/** O que impede a frase de virar cartão, em português; `null` se ela estiver certa. */
export function findSentenceError(sentence: string): string | null {
  const parts = splitSentence(sentence);
  if (!parts) return 'a frase precisa de exatamente um trecho entre *asteriscos*';
  if (!/\p{L}/u.test(parts.before + parts.after)) {
    return 'a frase precisa de texto além do trecho entre *asteriscos*';
  }
  return null;
}
