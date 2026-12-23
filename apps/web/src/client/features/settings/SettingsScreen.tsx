import { SettingsSchema } from '@flashcards/core';

import { Page } from '@/components/layout/Page';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { useRequest } from '@/lib/api/useRequest';

import { BackupPanel } from './BackupPanel';
import { NewCardsForm } from './NewCardsForm';

export function SettingsScreen() {
  const { data: settings, error, isLoading, reload } = useRequest('/ajustes', SettingsSchema);

  return (
    <Page title="Ajustes e backup">
      {isLoading && <p role="status">Carregando…</p>}
      {error && <ErrorMessage message={error} onRetry={reload} />}
      {settings && <NewCardsForm settings={settings} />}
      {/* A restauração também muda o limite. */}
      <BackupPanel onRestore={reload} />
    </Page>
  );
}
