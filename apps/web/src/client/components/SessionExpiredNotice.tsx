import { useEffect, useState } from 'react';

import { SESSION_EXPIRED_EVENT } from '@/lib/api/client';

import { Button } from './ui/Button';

/** O app instalado não tem botão de recarregar, e é ao recarregar que o Access pede o login. */
export function SessionExpiredNotice() {
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    function handleExpired() {
      setIsExpired(true);
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    };
  }, []);

  if (!isExpired) return null;
  return (
    <div
      role="alert"
      className="panel desktop:bottom-4 fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 p-4 shadow-lg"
    >
      <p>Sua sessão terminou. Copie o que não foi salvo antes de entrar de novo.</p>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            window.location.reload();
          }}
        >
          Entrar de novo
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setIsExpired(false);
          }}
        >
          Fechar
        </Button>
      </div>
    </div>
  );
}
