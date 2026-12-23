import { useRef, useState } from 'react';
import type { SubmitEvent } from 'react';

import { MAX_NEW_CARDS_PER_DAY, MIN_NEW_CARDS_PER_DAY, SettingsSchema } from '@flashcards/core';
import type { Settings } from '@flashcards/core';

import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { TextField } from '@/components/ui/TextField';
import { request } from '@/lib/api/client';
import { useAction } from '@/lib/api/useAction';

export function NewCardsForm({ settings }: { settings: Settings }) {
  const [limit, setLimit] = useState(String(settings.newCardsPerDay));
  const [limitError, setLimitError] = useState<string>();
  const [isSaved, setIsSaved] = useState(false);
  const limitRef = useRef<HTMLInputElement>(null);
  const { run, isRunning, error } = useAction();

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setIsSaved(false);
    const { data, error: invalid } = SettingsSchema.safeParse({
      newCardsPerDay: limit.trim() ? Number(limit) : null,
    });
    setLimitError(invalid?.issues[0]?.message);
    if (!data) {
      limitRef.current?.focus();
      return;
    }
    void run(async () => {
      await request('/ajustes', { schema: SettingsSchema, method: 'PUT', body: data });
      setIsSaved(true);
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="panel flex flex-col items-start gap-4 p-5">
      <h2 className="text-[21px] font-bold">Cartões novos</h2>
      <p className="max-w-[65ch]">
        Quantos cartões ainda não vistos entram na revisão a cada dia. Menos cartões novos deixam as
        próximas revisões mais curtas.
      </p>
      <TextField
        ref={limitRef}
        label="Limite por dia"
        type="number"
        inputMode="numeric"
        min={MIN_NEW_CARDS_PER_DAY}
        max={MAX_NEW_CARDS_PER_DAY}
        className="w-30"
        value={limit}
        error={limitError}
        onChange={(event) => {
          setLimit(event.target.value);
          setIsSaved(false);
        }}
      />
      {error && <ErrorMessage message={error} />}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" aria-busy={isRunning}>
          {isRunning ? 'Salvando…' : 'Salvar limite'}
        </Button>
        <span role="status">{isSaved && 'Limite salvo.'}</span>
      </div>
    </form>
  );
}
