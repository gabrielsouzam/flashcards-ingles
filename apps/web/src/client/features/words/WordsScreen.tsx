import { Link } from 'wouter';

import { formatLesson, WordListSchema } from '@flashcards/core';

import { Page } from '@/components/layout/Page';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { useRequest } from '@/lib/api/useRequest';
import { PATHS } from '@/lib/paths';

export function WordsScreen() {
  const { data: words, error, isLoading, reload } = useRequest('/palavras', WordListSchema);

  return (
    <Page title="Palavras">
      {isLoading && <p role="status">Carregando…</p>}
      {error && <ErrorMessage message={error} onRetry={reload} />}
      {words?.length === 0 && (
        <p>
          Você ainda não tem palavras.{' '}
          <Link href={PATHS.import} className="text-primary font-bold underline">
            Importe uma aula
          </Link>
          .
        </p>
      )}
      {words && words.length > 0 && (
        <ul role="list" className="panel divide-border-subtle divide-y-[1.5px]">
          {words.map((word) => (
            <li key={word.id} className="px-5 py-3.5">
              <strong lang="en" className="text-[19px]">
                {word.term}
              </strong>
              <p>{word.translation}</p>
              <p className="text-fg-muted text-[15px]">{formatLesson(word)}</p>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
