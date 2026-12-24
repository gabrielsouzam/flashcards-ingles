import { useState } from 'react';

import { HabitWeekSchema } from '@flashcards/core';
import type { HabitDetails, HabitKind } from '@flashcards/core';

import { ApiError, request } from '@/lib/api/client';
import { useAction } from '@/lib/api/useAction';
import { useRequest } from '@/lib/api/useRequest';
import { useDailyRefresh } from '@/lib/useDailyRefresh';

/** A semana do hábito e as mudanças no dia de hoje. */
export function useHabit() {
  const { data: week, error, reload, refresh, setData } = useRequest('/habito', HabitWeekSchema);
  const { run, isRunning, error: actionError } = useAction();
  /** O que o checkbox mostra enquanto a gravação não termina. */
  const [pendingIsDone, setPendingIsDone] = useState<boolean | null>(null);
  /**
   * Título ainda não salvo. Fica aqui para sobreviver a desmarcar sem querer, e leva a data para não
   * passar para o dia seguinte. Sem ele, vale o título que veio do servidor.
   */
  const [draft, setDraft] = useState<{ date: string; source: string } | null>(null);
  const [lastKind, setLastKind] = useState<HabitKind>('video');
  useDailyRefresh(refresh, week?.today);

  const today = week?.days.find(({ date }) => date === week.today) ?? null;
  const source = draft && draft.date === week?.today ? draft.source : (today?.source ?? '');

  function changeSource(newSource: string) {
    if (week) setDraft({ date: week.today, source: newSource });
  }

  const send = (method: 'PUT' | 'DELETE', details?: HabitDetails) =>
    run(async () => {
      if (!week) return;
      try {
        const updatedWeek = await request(`/habito/${week.today}`, {
          schema: HabitWeekSchema,
          method,
          body: details,
        });
        setData(updatedWeek);
      } catch (cause) {
        // O dia virou com a tela aberta.
        if (cause instanceof ApiError && cause.status === 409) refresh();
        throw cause;
      }
    });

  async function saveDetails(details: HabitDetails): Promise<boolean> {
    const isSaved = await send('PUT', details);
    // O que foi digitado durante a gravação continua como rascunho.
    if (isSaved) setDraft((current) => (current?.source === source ? null : current));
    return isSaved;
  }

  async function setIsDone(isDone: boolean) {
    if (isRunning) return;
    setPendingIsDone(isDone);
    if (isDone) {
      await saveDetails({ kind: lastKind, source });
    } else {
      changeSource(source);
      setLastKind(today?.kind ?? 'video');
      await send('DELETE');
    }
    setPendingIsDone(null);
  }

  return {
    week,
    today,
    source,
    isDone: pendingIsDone ?? today !== null,
    loadError: error,
    actionError,
    isRunning,
    reload,
    refresh,
    setIsDone,
    changeSource,
    /** Só o tipo: o título digitado espera o Salvar. */
    changeKind: (kind: HabitKind) => send('PUT', { kind, source: today?.source ?? '' }),
    saveDetails,
  };
}
