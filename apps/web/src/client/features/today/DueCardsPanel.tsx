import { formatCount } from '@flashcards/core';
import type { ReviewCard, ReviewSession } from '@flashcards/core';

import { MarkedSentence } from '@/components/MarkedSentence';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { PATHS } from '@/lib/paths';

function describeQueue({ newCount, reviewCount, newCardsPerDay }: ReviewSession): string {
  const counts = [
    reviewCount > 0 && formatCount(reviewCount, 'revisão', 'revisões'),
    newCount > 0 && formatCount(newCount, 'novo', 'novos'),
  ].filter(Boolean);
  const limit = formatCount(newCardsPerDay, 'novo', 'novos');
  return `${counts.join(' e ')}. Limite de ${limit} por dia.`;
}

type DueCardsPanelProps = { session: ReviewSession; card: ReviewCard };

/** Chamada para a revisão, com a frase do primeiro cartão. */
export function DueCardsPanel({ session, card }: DueCardsPanelProps) {
  return (
    <section
      aria-label="Revisão de hoje"
      className="bg-highlight-recognize desktop:min-h-75 desktop:p-10 flex flex-col justify-between gap-7 rounded-[20px] p-5"
    >
      <MarkedSentence
        sentence={card.sentence}
        className="desktop:text-[46px] max-w-[32ch] text-[30px] leading-tight font-medium text-balance wrap-break-word"
        markClassName="bg-surface"
        gap={
          card.kind === 'produce' ? (
            <span className="mark bg-surface inline-block w-[4em]">
              <span lang="pt-BR" className="sr-only">
                lacuna
              </span>
              &nbsp;
            </span>
          ) : undefined
        }
      />
      <div className="flex flex-wrap items-center gap-x-5.5 gap-y-3.5">
        <ButtonLink href={PATHS.review} className="desktop:w-auto min-h-14 w-full px-7 text-lg">
          Começar revisão
        </ButtonLink>
        <span>{describeQueue(session)}</span>
      </div>
    </section>
  );
}
