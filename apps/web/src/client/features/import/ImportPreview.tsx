import { formatCount } from '@flashcards/core';

import { Button } from '@/components/ui/Button';
import { useFocusOnMount } from '@/lib/useFocusOnMount';

import { PreviewItem } from './PreviewItem';
import type { LessonPreview } from './useLessonImport';

type ImportPreviewProps = {
  preview: LessonPreview;
  isImporting: boolean;
  onTargetChange: (index: number, targetId: number | null) => void;
  onConfirm: () => void;
};

export function ImportPreview({
  preview,
  isImporting,
  onTargetChange,
  onConfirm,
}: ImportPreviewProps) {
  const { items, strayLines } = preview;
  // A prévia abre abaixo do formulário; no celular, fora da tela.
  const headingRef = useFocusOnMount<HTMLHeadingElement>();

  const count = (status: string) => items.filter((item) => item.status === status).length;
  const invalidCount = count('invalid');
  const readyCount = items.length - invalidCount;
  const summary = [
    formatCount(count('new'), 'nova', 'novas'),
    formatCount(count('duplicate'), 'repetida', 'repetidas'),
    `${String(invalidCount)} com erro`,
  ].join(', ');

  return (
    <section>
      <fieldset disabled={isImporting} className="flex min-w-0 flex-col gap-3.5">
        <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-20 text-[21px] font-bold">
          {items.length > 0 ? `Prévia: ${summary}` : 'Nenhuma palavra encontrada no texto'}
        </h2>
        {items.length > 0 && (
          <ul role="list" className="panel divide-border-subtle divide-y-[1.5px]">
            {items.map((item, index) => (
              <PreviewItem
                key={item.word.line}
                item={item}
                onTargetChange={(targetId) => {
                  onTargetChange(index, targetId);
                }}
              />
            ))}
          </ul>
        )}
        {strayLines.length > 0 && (
          <div className="panel px-5 py-4">
            <h3 className="font-bold">Linhas que não entendi e serão ignoradas</h3>
            <ul role="list" className="text-fg-muted wrap-anywhere">
              {strayLines.map(({ line, text }) => (
                <li key={line}>
                  Linha {line}: {text}
                </li>
              ))}
            </ul>
          </div>
        )}
        {readyCount > 0 && (
          <Button onClick={onConfirm} className="desktop:self-start min-h-14 px-7 text-lg">
            {isImporting
              ? 'Importando…'
              : `Importar ${formatCount(readyCount, 'palavra', 'palavras')}`}
          </Button>
        )}
      </fieldset>
    </section>
  );
}
