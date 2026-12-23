import { useRef } from 'react';

import { formatDueDate, formatLesson } from '@flashcards/core';
import type { Word, WordContent } from '@flashcards/core';

import { Button } from '@/components/ui/Button';

import { WordForm } from './WordForm';

type WordItemProps = {
  word: Word;
  today: string;
  isOpen: boolean;
  isBusy: boolean;
  error: string | null;
  onToggle: () => void;
  /** Devolve se gravou. */
  onSave: (content: WordContent) => Promise<boolean>;
  onRemove: () => void;
};

export function WordItem({
  word,
  today,
  isOpen,
  isBusy,
  error,
  onToggle,
  onSave,
  onRemove,
}: WordItemProps) {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const action = isOpen ? 'Fechar' : 'Editar';
  const dueDates = [
    { label: 'Entender', dueAt: word.recognizeDueAt },
    { label: 'Produzir', dueAt: word.produceDueAt },
  ];

  return (
    <li>
      <div className="desktop:grid-cols-[minmax(0,1fr)_auto_auto] grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-3.5">
        <div>
          <strong lang="en" className="text-[19px]">
            {word.term}
          </strong>
          <p>{word.translation}</p>
          <p className="text-fg-muted text-[15px]">{formatLesson(word)}</p>
        </div>
        <dl className="desktop:order-none desktop:col-span-1 order-last col-span-2 flex text-[15px]">
          {dueDates.map(({ label, dueAt }) => (
            <div key={label} className="w-27.5">
              <dt className="text-fg-muted">{label}</dt>
              <dd className="font-bold tabular-nums">{formatDueDate(dueAt, today)}</dd>
            </div>
          ))}
        </dl>
        <Button
          ref={toggleRef}
          variant="outline"
          className="min-h-11 w-22 border-transparent px-3"
          aria-expanded={isOpen}
          aria-label={`${action} ${word.term}`}
          onClick={onToggle}
        >
          {action}
        </Button>
      </div>
      {isOpen && (
        <WordForm
          word={word}
          onSave={async (content) => {
            if (await onSave(content)) toggleRef.current?.focus();
          }}
          isBusy={isBusy}
          error={error}
          onRemove={onRemove}
        />
      )}
    </li>
  );
}
