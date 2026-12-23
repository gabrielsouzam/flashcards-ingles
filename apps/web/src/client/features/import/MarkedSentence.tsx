import { splitSentence } from '@flashcards/core';

/** Frase em inglês com o trecho estudado em marca-texto. */
export function MarkedSentence({ sentence }: { sentence: string }) {
  const parts = splitSentence(sentence);
  if (!parts) return null;

  return (
    <p lang="en">
      {parts.before}
      <mark className="mark bg-highlight-recognize text-fg font-bold">{parts.target}</mark>
      {parts.after}
    </p>
  );
}
