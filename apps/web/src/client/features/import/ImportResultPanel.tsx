import { Link } from 'wouter';

import { formatCount } from '@flashcards/core';
import type { ImportResult } from '@flashcards/core';

import { PATHS } from '@/lib/paths';
import { useFocusOnMount } from '@/lib/useFocusOnMount';

function describeResult({ createdCount, updatedCount }: ImportResult): string {
  const created = formatCount(createdCount, 'palavra criada', 'palavras criadas');
  if (updatedCount === 0) return `${created}.`;
  const updated = formatCount(updatedCount, 'palavra atualizada', 'palavras atualizadas');
  const summary = createdCount === 0 ? updated : `${created} e ${updated}`;
  return `${summary}. Seu progresso foi mantido.`;
}

export function ImportResultPanel({ result }: { result: ImportResult }) {
  const panelRef = useFocusOnMount<HTMLDivElement>();

  return (
    <div ref={panelRef} tabIndex={-1} className="panel px-5 py-4">
      <p>{describeResult(result)}</p>
      <Link
        href={PATHS.words}
        className="text-primary inline-flex min-h-11 items-center font-bold underline"
      >
        Ver palavras
      </Link>
    </div>
  );
}
