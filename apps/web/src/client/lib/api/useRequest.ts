import { useCallback, useEffect, useState } from 'react';
import type { z } from 'zod';

import { request } from './client';

type RequestState<T> = { data: T | null; error: string | null };

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Erro inesperado.';
}

/** Busca um dado ao abrir a tela. O `schema` precisa ser uma constante de módulo. */
export function useRequest<T>(path: string, schema: z.ZodType<T>) {
  const [state, setState] = useState<RequestState<T>>({ data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    request(path, { schema }).then(
      (data) => {
        if (isCurrent) setState({ data, error: null });
      },
      (error: unknown) => {
        if (isCurrent) setState({ data: null, error: getErrorMessage(error) });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [path, schema, attempt]);

  function reload() {
    setState({ data: null, error: null });
    setAttempt((current) => current + 1);
  }

  /** Busca de novo sem tirar da tela o que já está nela. */
  const refresh = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  return { ...state, isLoading: state.data === null && state.error === null, reload, refresh };
}
