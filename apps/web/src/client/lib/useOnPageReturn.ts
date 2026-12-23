import { useEffect } from 'react';

/** Avisa quando a pessoa volta à página, que pode ter ficado aberta desde ontem. */
export function useOnPageReturn(onReturn: () => void) {
  useEffect(() => {
    function handleChange() {
      if (document.visibilityState === 'visible') onReturn();
    }
    document.addEventListener('visibilitychange', handleChange);
    return () => {
      document.removeEventListener('visibilitychange', handleChange);
    };
  }, [onReturn]);
}
