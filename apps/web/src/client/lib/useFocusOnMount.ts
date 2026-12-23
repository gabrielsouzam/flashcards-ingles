import { useEffect, useRef } from 'react';

/** Leva o foco ao que acabou de aparecer. O elemento precisa de `tabIndex={-1}`. */
export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
