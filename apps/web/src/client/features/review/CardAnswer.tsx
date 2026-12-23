import type { ReactNode } from 'react';

import type { ReviewCard } from '@flashcards/core';

import { cn } from '@/lib/cn';

import type { RevealResult } from './ReviewCardForm';

function describeResult(result: RevealResult, typedAnswer: string): ReactNode {
  const typed = (
    <>
      Você escreveu “<span lang="en">{typedAnswer.trim()}</span>”. Compare com a frase.
    </>
  );
  switch (result) {
    case 'seen':
      return null;
    case 'correct':
      return 'Certo.';
    case 'almost':
      return <>Quase. {typed}</>;
    case 'wrong':
      return typed;
    case 'skipped':
      return 'Você pulou este. A resposta está na frase.';
  }
}

type CardAnswerProps = { card: ReviewCard; result: RevealResult; typedAnswer: string };

export function CardAnswer({ card, result, typedAnswer }: CardAnswerProps) {
  const verdict = describeResult(result, typedAnswer);

  return (
    <div className="border-border flex flex-col gap-2.5 border-t-[1.5px] pt-5.5">
      {verdict && (
        <p
          className={cn(
            'text-[19px] font-bold',
            result === 'correct' ? 'text-success' : 'text-danger',
          )}
        >
          {verdict}
        </p>
      )}
      <p className="text-[26px] leading-tight font-extrabold text-balance">{card.translation}</p>
      <p className="text-[19px]">{card.sentenceTranslation}</p>
      {card.note && <p className="text-fg-muted max-w-[65ch]">{card.note}</p>}
    </div>
  );
}
