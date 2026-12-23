import { useEffect, useLayoutEffect, useRef } from 'react';

import { REVIEW_RATINGS } from '@flashcards/core';
import type { ReviewCard, ReviewRating } from '@flashcards/core';

import { Button } from '@/components/ui/Button';

const RATING_LABELS: Record<ReviewRating, string> = {
  again: 'Errei',
  hard: 'Difícil',
  good: 'Bom',
  easy: 'Fácil',
};

/** Um toque duplo em "Mostrar resposta" cairia numa nota, que aparece no mesmo lugar. */
const DOUBLE_TAP_IN_MS = 300;

type RatingButtonsProps = {
  intervals: ReviewCard['intervals'];
  suggested: ReviewRating;
  isSending: boolean;
  onRate: (rating: ReviewRating) => void;
};

/** As quatro notas. A sugerida recebe o foco; as teclas de 1 a 4 também respondem. */
export function RatingButtons({ intervals, suggested, isSending, onRate }: RatingButtonsProps) {
  const suggestedRef = useRef<HTMLButtonElement>(null);

  const shownAt = useRef(0);

  useLayoutEffect(() => {
    shownAt.current = performance.now();
    suggestedRef.current?.focus();
  }, []);

  useEffect(() => {
    function rateByKey(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const rating = REVIEW_RATINGS[Number(event.key) - 1];
      if (rating) onRate(rating);
    }
    window.addEventListener('keydown', rateByKey);
    return () => {
      window.removeEventListener('keydown', rateByKey);
    };
  }, [onRate]);

  return (
    <div className="flex flex-col gap-2.5">
      <span className="font-bold" aria-hidden="true">
        Como foi lembrar?
      </span>
      <div
        role="group"
        aria-label="Como foi lembrar?"
        // Sem `disabled`, para o botão não perder o foco.
        aria-busy={isSending}
        className="grid grid-cols-4 gap-2 aria-busy:opacity-50"
      >
        {REVIEW_RATINGS.map((rating, index) => (
          <Button
            key={rating}
            ref={rating === suggested ? suggestedRef : undefined}
            variant={rating === suggested ? 'primary' : 'outline'}
            aria-keyshortcuts={String(index + 1)}
            className="border-primary min-h-16 flex-col gap-0 border-[1.5px] px-0.5 leading-snug"
            onClick={(event) => {
              // `detail` é zero quando o clique vem do teclado.
              const isDoubleTap =
                event.detail > 0 && performance.now() - shownAt.current < DOUBLE_TAP_IN_MS;
              if (!isDoubleTap) onRate(rating);
            }}
          >
            {RATING_LABELS[rating]} <span className="text-sm font-normal">{intervals[rating]}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
