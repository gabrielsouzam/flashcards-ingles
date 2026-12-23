import { useEffect, useState } from 'react';

import { SessionSchema } from '@flashcards/core';
import type { Session } from '@flashcards/core';

import { request } from './client';

type SessionState = { session: Session | null; error: string | null };

const INITIAL_STATE: SessionState = { session: null, error: null };

export function useSession() {
  const [state, setState] = useState(INITIAL_STATE);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    request('/sessao', { schema: SessionSchema }).then(
      (session) => {
        if (isCurrent) setState({ session, error: null });
      },
      (error: unknown) => {
        const message = error instanceof Error ? error.message : 'Erro inesperado.';
        if (isCurrent) setState({ session: null, error: message });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  function reload() {
    setState(INITIAL_STATE);
    setAttempt((current) => current + 1);
  }

  return { ...state, isLoading: state.session === null && state.error === null, reload };
}
