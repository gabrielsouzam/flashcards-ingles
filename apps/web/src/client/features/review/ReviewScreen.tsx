import { ErrorMessage } from '@/components/ui/ErrorMessage';

import { ReviewCardForm } from './ReviewCardForm';
import { ReviewHeader } from './ReviewHeader';
import { ReviewSummary } from './ReviewSummary';
import { useReviewSession } from './useReviewSession';

export function ReviewScreen() {
  const {
    session,
    answeredCards,
    remainingCount,
    loadError,
    actionError,
    isSending,
    reload,
    answer,
    undo,
  } = useReviewSession();
  const card = session?.currentCard;

  return (
    <div className="bg-surface flex min-h-dvh flex-col">
      <title>Revisão · Flashcards de inglês</title>
      <ReviewHeader
        answeredCount={answeredCards.length}
        remainingCount={remainingCount}
        {...(answeredCards.length > 0 && { onUndo: () => void undo() })}
      />
      <main className="desktop:px-10 desktop:pt-8 desktop:pb-10 mx-auto flex w-full max-w-230 flex-1 flex-col gap-6 px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        {!session && !loadError && <p role="status">Carregando…</p>}
        {loadError && <ErrorMessage message={loadError} onRetry={reload} />}
        {actionError && !card && <ErrorMessage message={actionError} />}
        {card && (
          <ReviewCardForm
            // Um cartão novo começa do zero, mesmo que seja o mesmo voltando.
            key={`${String(card.wordId)}:${card.kind}:${String(card.reps)}`}
            card={card}
            error={actionError}
            isSending={isSending}
            onRate={(rating) => void answer(card, rating)}
          />
        )}
        {session && !card && <ReviewSummary answeredCards={answeredCards} />}
      </main>
    </div>
  );
}
