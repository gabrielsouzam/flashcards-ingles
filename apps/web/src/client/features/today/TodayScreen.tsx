import { formatCount, formatLongDate, ReviewSessionSchema, toLocalDate } from '@flashcards/core';
import type { ReviewSession } from '@flashcards/core';

import { Page } from '@/components/layout/Page';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { useRequest } from '@/lib/api/useRequest';
import { useDailyRefresh } from '@/lib/useDailyRefresh';

import { AllDonePanel } from './AllDonePanel';
import { DueCardsPanel } from './DueCardsPanel';
import { HabitPanel } from './HabitPanel';

function getTitle(session: ReviewSession | null): string {
  if (!session) return 'Hoje';
  const dueCount = session.newCount + session.reviewCount;
  if (dueCount > 0) return formatCount(dueCount, 'cartão para hoje', 'cartões para hoje');
  return session.nextReviewOn ? 'Tudo em dia' : 'Nenhum cartão ainda';
}

export function TodayScreen() {
  const {
    data: session,
    error,
    isLoading,
    reload,
    refresh,
  } = useRequest('/revisao', ReviewSessionSchema);
  useDailyRefresh(refresh);
  const today = toLocalDate(new Date());

  return (
    <Page
      title={getTitle(session)}
      aside={<span className="text-fg-muted">{formatLongDate(today)}</span>}
    >
      {isLoading && <p role="status">Carregando…</p>}
      {error && <ErrorMessage message={error} onRetry={session ? refresh : reload} />}
      {session?.currentCard && <DueCardsPanel session={session} card={session.currentCard} />}
      {session && !session.currentCard && (
        <AllDonePanel nextReviewOn={session.nextReviewOn} today={today} />
      )}
      <HabitPanel />
    </Page>
  );
}
