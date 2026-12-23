import { useRef, useState } from 'react';

import { ReviewAnswerResultSchema, ReviewSessionSchema } from '@flashcards/core';
import type { ReviewCard, ReviewRating, ReviewSession } from '@flashcards/core';

import { ApiError, request } from '@/lib/api/client';
import { getErrorMessage, useRequest } from '@/lib/api/useRequest';

export type AnsweredCard = Pick<ReviewCard, 'wordId' | 'kind' | 'term'> & {
  reviewId: number;
  /** Prazo que a nota deu ao cartão: "3 dias". */
  interval: string;
};

/** O servidor já está em outro estado: repetir o pedido não adianta. */
function isOutdated(cause: unknown): boolean {
  return cause instanceof ApiError && (cause.status === 404 || cause.status === 409);
}

/** Fila do servidor, uma resposta por vez, com as respostas desta sessão para desfazer. */
export function useReviewSession() {
  const initial = useRequest('/revisao', ReviewSessionSchema);
  const [updatedSession, setUpdatedSession] = useState<ReviewSession | null>(null);
  const [answeredCards, setAnsweredCards] = useState<AnsweredCard[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  /** Evita gravar duas vezes com um clique duplo. */
  const isLocked = useRef(false);
  const [isSending, setIsSending] = useState(false);

  const session = updatedSession ?? initial.data;
  const remainingCount = session ? session.newCount + session.reviewCount : 0;

  async function send(action: () => Promise<void>) {
    if (isLocked.current) return;
    isLocked.current = true;
    setIsSending(true);
    setActionError(null);
    try {
      await action();
    } catch (cause) {
      setActionError(getErrorMessage(cause));
      if (isOutdated(cause)) {
        setUpdatedSession(null);
        initial.reload();
      }
    } finally {
      isLocked.current = false;
      setIsSending(false);
    }
  }

  const answer = (card: ReviewCard, rating: ReviewRating) =>
    send(async () => {
      const { wordId, kind, term, reps, intervals } = card;
      const { reviewId, session: nextSession } = await request('/revisao/respostas', {
        schema: ReviewAnswerResultSchema,
        method: 'POST',
        body: { wordId, kind, reps, rating },
      });
      setUpdatedSession(nextSession);
      setAnsweredCards((cards) => [
        ...cards,
        { reviewId, wordId, kind, term, interval: intervals[rating] },
      ]);
    });

  const undo = () =>
    send(async () => {
      const last = answeredCards.at(-1);
      if (!last) return;
      const removeLast = () => {
        setAnsweredCards((cards) => cards.filter(({ reviewId }) => reviewId !== last.reviewId));
      };
      try {
        const previousSession = await request(`/revisao/respostas/${String(last.reviewId)}`, {
          schema: ReviewSessionSchema,
          method: 'DELETE',
        });
        setUpdatedSession(previousSession);
        removeLast();
      } catch (cause) {
        if (isOutdated(cause)) removeLast();
        throw cause;
      }
    });

  return {
    session,
    answeredCards,
    remainingCount,
    loadError: session ? null : initial.error,
    actionError,
    isSending,
    reload: initial.reload,
    answer,
    undo,
  };
}
