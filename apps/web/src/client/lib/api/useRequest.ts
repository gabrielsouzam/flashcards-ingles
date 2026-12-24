import { useCallback, useEffect, useRef, useState } from 'react';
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
  const cancelPending = useRef<() => void>(() => undefined);

  useEffect(() => {
    let isCurrent = true;
    const cancel = () => {
      isCurrent = false;
    };
    cancelPending.current = cancel;
    request(path, { schema }).then(
      (data) => {
        if (isCurrent) setState({ data, error: null });
      },
      (error: unknown) => {
        // Se já havia dado, ele continua na tela, com o que a pessoa estiver digitando.
        if (isCurrent) setState(({ data }) => ({ data, error: getErrorMessage(error) }));
      },
    );
    return cancel;
  }, [path, schema, attempt]);

  function reload() {
    setState({ data: null, error: null });
    setAttempt((current) => current + 1);
  }

  /** Busca de novo sem tirar da tela o que já está nela. */
  const refresh = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  /** Troca o dado pelo que uma gravação devolveu e ignora uma busca que ainda não terminou. */
  function setData(data: T) {
    cancelPending.current();
    setState({ data, error: null });
  }

  return {
    ...state,
    isLoading: state.data === null && state.error === null,
    reload,
    refresh,
    setData,
  };
}
