import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { SubmitEvent } from 'react';

import { checkAnswer, splitSentence, suggestRating } from '@flashcards/core';
import type { AnswerResult, ReviewCard, ReviewRating } from '@flashcards/core';

import { MarkedSentence } from '@/components/MarkedSentence';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';

import { AnswerInput } from './AnswerInput';
import { CardAnswer } from './CardAnswer';
import { ListenButtons } from './ListenButtons';
import { RatingButtons } from './RatingButtons';

/** `seen` é o cartão de entender, que não tem resposta digitada. */
export type RevealResult = AnswerResult | 'skipped' | 'seen';

type ReviewCardFormProps = {
  card: ReviewCard;
  error: string | null;
  isSending: boolean;
  onRate: (rating: ReviewRating) => void;
};

/** Segurar Enter mostraria a resposta e já daria a nota. */
function ignoreHeldEnter(event: KeyboardEvent) {
  if (event.key === 'Enter' && event.repeat) event.preventDefault();
}

export function ReviewCardForm({ card, error, isSending, onRate }: ReviewCardFormProps) {
  const [typedAnswer, setTypedAnswer] = useState('');
  const [result, setResult] = useState<RevealResult | null>(null);
  const [isAnswerMissing, setIsAnswerMissing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const revealRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const sentenceId = useId();
  const hintId = useId();

  const isProduce = card.kind === 'produce';
  const isTyping = isProduce && result === null;

  // Antes da pintura, para nenhuma tecla cair fora do lugar.
  useLayoutEffect(() => {
    (inputRef.current ?? revealRef.current)?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    window.addEventListener('keydown', ignoreHeldEnter);
    return () => {
      window.removeEventListener('keydown', ignoreHeldEnter);
    };
  }, []);

  function reveal(event: SubmitEvent) {
    event.preventDefault();
    if (result !== null) return;
    if (!isProduce) {
      setResult('seen');
      return;
    }
    if (!typedAnswer.trim()) {
      setIsAnswerMissing(true);
      inputRef.current?.focus();
      return;
    }
    setResult(checkAnswer(typedAnswer, splitSentence(card.sentence)?.target ?? card.term));
  }

  return (
    <form onSubmit={reveal} className="flex flex-1 flex-col gap-6" noValidate>
      <h1 id={titleId} className="text-fg-muted text-[19px] font-bold">
        {isProduce ? 'Complete a frase em inglês.' : 'O que significa o trecho marcado?'}
      </h1>

      <MarkedSentence
        id={sentenceId}
        sentence={card.sentence}
        className="desktop:text-[44px] text-[30px] leading-[1.35] font-medium wrap-break-word"
        markClassName={isProduce ? 'mark-drawn bg-highlight-produce' : 'mark-drawn'}
        gap={
          isTyping ? (
            <AnswerInput
              ref={inputRef}
              value={typedAnswer}
              labelledBy={titleId}
              describedBy={hintId}
              onChange={(value) => {
                setTypedAnswer(value);
                setIsAnswerMissing(false);
              }}
            />
          ) : undefined
        }
      />

      {isTyping && (
        <div id={hintId} className="flex flex-col gap-0.5 text-[19px]">
          <strong>{card.translation}</strong>
          <span className="text-fg-muted">{card.sentenceTranslation}</span>
        </div>
      )}
      {/* Em produzir, o áudio antes da hora entregaria a resposta. */}
      {!isTyping && <ListenButtons sentence={card.sentence} />}

      {/* Sempre na página, para o leitor de tela anunciar o que entra. */}
      <div aria-live="polite">
        {result !== null && <CardAnswer card={card} result={result} typedAnswer={typedAnswer} />}
        {isAnswerMissing && <p className="font-bold">Digite a resposta ou use Pular.</p>}
      </div>

      <div className="mt-auto flex flex-col gap-3 pt-3">
        {/* Junto dos botões: no alto, ficaria fora da vista num cartão longo. */}
        {error && <ErrorMessage message={error} />}
        {result !== null && (
          <RatingButtons
            intervals={card.intervals}
            suggested={suggestRating(result)}
            isSending={isSending}
            onRate={onRate}
          />
        )}
        {result === null && (
          <div className="flex gap-2.5">
            <Button
              ref={revealRef}
              type="submit"
              aria-describedby={isProduce ? undefined : sentenceId}
              className="min-h-14 flex-1 text-lg"
            >
              {isProduce ? 'Conferir' : 'Mostrar resposta'}
            </Button>
            {isProduce && (
              <Button
                variant="outline"
                className="min-h-14 px-6"
                onClick={() => {
                  setIsAnswerMissing(false);
                  setResult('skipped');
                }}
              >
                Pular
              </Button>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
