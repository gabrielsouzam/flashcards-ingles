import { useRef, useState } from 'react';

import { getErrorMessage } from './useRequest';

/** Gravação disparada por quem usa: uma por vez, com o erro pronto para a tela. */
export function useAction() {
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  /** O estado só muda na próxima renderização; um clique duplo chega antes. */
  const isLocked = useRef(false);

  /** Devolve se a ação deu certo. */
  async function run(action: () => Promise<void>): Promise<boolean> {
    if (isLocked.current) return false;
    isLocked.current = true;
    setIsRunning(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (cause) {
      setError(getErrorMessage(cause));
      return false;
    } finally {
      isLocked.current = false;
      setIsRunning(false);
    }
  }

  function clearError() {
    setError(null);
  }

  return { run, isRunning, error, clearError };
}
