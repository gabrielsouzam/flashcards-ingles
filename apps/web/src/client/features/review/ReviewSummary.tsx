import type { CardKind } from '@flashcards/core';

import { ButtonLink } from '@/components/ui/ButtonLink';
import { PATHS } from '@/lib/paths';
import { useFocusOnMount } from '@/lib/useFocusOnMount';

import type { AnsweredCard } from './useReviewSession';

const KIND_LABELS: Record<CardKind, string> = { recognize: 'entender', produce: 'produzir' };

/** Um cartão errado é respondido mais de uma vez; vale o último prazo. */
function getLastAnswers(answeredCards: AnsweredCard[]): AnsweredCard[] {
  const answersByCard = new Map(
    answeredCards.map((card) => [`${String(card.wordId)}:${card.kind}`, card]),
  );
  return [...answersByCard.values()];
}

export function ReviewSummary({ answeredCards }: { answeredCards: AnsweredCard[] }) {
  const titleRef = useFocusOnMount<HTMLHeadingElement>();
  const hasAnswers = answeredCards.length > 0;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="desktop:text-[34px] text-[28px] leading-tight font-extrabold outline-none"
        >
          {hasAnswers ? 'Revisão de hoje concluída' : 'Nada para revisar agora'}
        </h1>
        {hasAnswers && <p className="text-fg-muted">Quando cada cartão volta:</p>}
      </div>
      {hasAnswers && (
        <ul role="list" className="panel divide-border-subtle divide-y-[1.5px]">
          {getLastAnswers(answeredCards).map(({ reviewId, term, kind, interval }) => (
            <li key={reviewId} className="flex items-baseline justify-between gap-4 px-5 py-3.5">
              <span>
                <strong lang="en">{term}</strong>{' '}
                <span className="text-fg-muted">{KIND_LABELS[kind]}</span>
              </span>
              <span className="whitespace-nowrap tabular-nums">em {interval}</span>
            </li>
          ))}
        </ul>
      )}
      <ButtonLink href={PATHS.today} className="min-h-14 text-lg">
        Voltar para Hoje
      </ButtonLink>
    </>
  );
}
