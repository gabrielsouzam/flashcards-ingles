import { useEffect, useRef } from 'react';

import { toLocalDate } from '@flashcards/core';

const CHECK_INTERVAL_IN_MS = 30_000;

/**
 * Atualiza ao voltar à página, que pode ter ficado aberta desde ontem, e quando o dia vira com ela
 * na tela. Com `shownDay`, o dia que o servidor mandou, insiste até os dois baterem: o relógio do
 * aparelho pode estar adiantado.
 */
export function useDailyRefresh(refresh: () => void, shownDay?: string) {
  const lastDay = useRef(toLocalDate(new Date()));

  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState === 'visible') refresh();
    }
    function checkDay() {
      const currentDay = toLocalDate(new Date());
      const isStale = currentDay !== (shownDay ?? lastDay.current);
      lastDay.current = currentDay;
      if (isStale) refresh();
    }
    document.addEventListener('visibilitychange', handleVisibility);
    const timer = setInterval(checkDay, CHECK_INTERVAL_IN_MS);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(timer);
    };
  }, [refresh, shownDay]);
}
