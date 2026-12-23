import { SessionSchema } from '@flashcards/core';

import { Page } from '@/components/layout/Page';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { useRequest } from '@/lib/api/useRequest';

export function TodayScreen() {
  const { data: session, error, isLoading, reload } = useRequest('/sessao', SessionSchema);

  return (
    <Page title="Hoje">
      {isLoading && <p role="status">Carregando…</p>}
      {session && <p>Tudo pronto, {session.name}.</p>}
      {error && <ErrorMessage message={error} onRetry={reload} />}
    </Page>
  );
}
