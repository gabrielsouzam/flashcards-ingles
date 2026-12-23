import type { Word } from './schemas/words';

/** "Reunião" e "reuniao" são a mesma busca. */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/** Palavras com o texto buscado em inglês ou na tradução. Busca vazia devolve todas. */
export function searchWords<T extends Pick<Word, 'term' | 'translation'>>(
  words: readonly T[],
  query: string,
): T[] {
  const target = normalize(query);
  return words.filter(({ term, translation }) =>
    [term, translation].some((text) => normalize(text).includes(target)),
  );
}
