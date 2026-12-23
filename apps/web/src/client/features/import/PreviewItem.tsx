import { formatLesson } from '@flashcards/core';
import type { ImportPreviewItem } from '@flashcards/core';

import { MarkedSentence } from '@/components/MarkedSentence';
import { cn } from '@/lib/cn';

import { DuplicateChoice } from './DuplicateChoice';

const STATUS = {
  new: { label: 'Nova', className: 'text-success' },
  duplicate: { label: 'Você já tem esta palavra', className: 'text-fg' },
  invalid: { label: 'Não será importada', className: 'text-danger' },
};

type PreviewItemProps = {
  item: ImportPreviewItem;
  onTargetChange: (targetId: number | null) => void;
};

export function PreviewItem({ item, onTargetChange }: PreviewItemProps) {
  const { word, status, isRepeated } = item;
  const { label, className } = STATUS[status];

  return (
    <li className="flex flex-col gap-2 px-5 py-4">
      <div className="flex flex-wrap justify-between gap-x-4">
        {word.term ? (
          <strong lang="en" className="text-[19px]">
            {word.term}
          </strong>
        ) : (
          <strong className="text-[19px]">Bloco sem palavra</strong>
        )}
        <span className={cn('font-bold', className)}>{label}</span>
      </div>
      {status === 'invalid' ? (
        <p>
          Bloco da linha {word.line}: {word.errors.join('; ')}.
        </p>
      ) : (
        <div>
          <p>{word.translation}</p>
          <MarkedSentence sentence={word.sentence} />
          <p>{word.sentenceTranslation}</p>
          {word.note && <p className="text-fg-muted">Nota: {word.note}</p>}
          <p className="text-fg-muted text-[15px]">{formatLesson(word)}</p>
        </div>
      )}
      {isRepeated && <p className="font-bold">Esta palavra aparece mais de uma vez no texto.</p>}
      {status === 'duplicate' && <DuplicateChoice item={item} onChange={onTargetChange} />}
    </li>
  );
}
