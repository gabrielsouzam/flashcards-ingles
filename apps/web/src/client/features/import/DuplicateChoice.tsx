import type { ImportPreviewItem } from '@flashcards/core';

import { MarkedSentence } from '@/components/MarkedSentence';
import { Button } from '@/components/ui/Button';

type DuplicateChoiceProps = {
  item: ImportPreviewItem;
  onChange: (targetId: number | null) => void;
};

/** Para uma palavra repetida: atualizar uma das que existem ou criar outro sentido. */
export function DuplicateChoice({ item, onChange }: DuplicateChoiceProps) {
  const { word, existingWords, targetId } = item;
  const replacedWord = existingWords.find(({ id }) => id === targetId);
  const options = [
    ...existingWords.map(({ id, translation }) => ({
      id,
      label: `Atualizar “${translation}”`,
    })),
    { id: null, label: 'Criar outro sentido' },
  ];

  return (
    <div className="flex flex-col gap-2">
      <div
        role="group"
        aria-label={`Palavra repetida: ${word.term}`}
        className="flex flex-wrap gap-2"
      >
        {options.map(({ id, label }) => (
          <Button
            key={id}
            variant={id === targetId ? 'primary' : 'outline'}
            aria-pressed={id === targetId}
            className="min-h-11 px-3.5 text-[15px]"
            onClick={() => {
              onChange(id);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {replacedWord && (
        <div className="text-fg-muted text-[15px]">
          <p>O conteúdo novo substitui este, e o progresso continua:</p>
          <MarkedSentence sentence={replacedWord.sentence} />
        </div>
      )}
    </div>
  );
}
