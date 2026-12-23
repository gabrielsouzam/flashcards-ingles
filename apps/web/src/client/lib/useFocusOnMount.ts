import { useLayoutEffect, useRef } from 'react';

/** Leva o foco ao que acabou de aparecer. O elemento precisa de `tabIndex={-1}`. */
export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  // Antes da pintura, para nenhuma tecla cair fora do lugar.
  useLayoutEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
