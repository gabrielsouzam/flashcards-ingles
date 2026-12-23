import type { ReactNode } from 'react';

import { splitSentence } from '@flashcards/core';

import { cn } from '@/lib/cn';

type MarkedSentenceProps = {
  sentence: string;
  id?: string;
  className?: string;
  markClassName?: string;
  /** Entra no lugar do trecho estudado, para não entregar a resposta. */
  gap?: ReactNode;
};

/** Frase em inglês com o trecho estudado em marca-texto. */
export function MarkedSentence({
  sentence,
  id,
  className,
  markClassName,
  gap,
}: MarkedSentenceProps) {
  const parts = splitSentence(sentence);
  if (!parts) return null;

  return (
    <p id={id} lang="en" className={className}>
      {parts.before}
      {gap ?? (
        <mark className={cn('mark bg-highlight-recognize text-fg font-bold', markClassName)}>
          {parts.target}
        </mark>
      )}
      {parts.after}
    </p>
  );
}
