import { useRef, useState } from 'react';
import type { SubmitEvent } from 'react';

import { HABIT_KINDS, HabitDetailsSchema } from '@flashcards/core';
import type { HabitDay, HabitDetails, HabitKind } from '@flashcards/core';

import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';

const KIND_LABELS: Record<HabitKind, string> = { video: 'Vídeo', podcast: 'Podcast' };

type HabitDetailsFormProps = {
  day: HabitDay;
  source: string;
  isBusy: boolean;
  onSourceChange: (source: string) => void;
  onKindChange: (kind: HabitKind) => void;
  /** Devolve se gravou. */
  onSave: (details: HabitDetails) => Promise<boolean>;
};

/** O tipo é gravado no clique; o título, em Salvar. */
export function HabitDetailsForm({
  day,
  source,
  isBusy,
  onSourceChange,
  onKindChange,
  onSave,
}: HabitDetailsFormProps) {
  const [sourceError, setSourceError] = useState<string>();
  const [isSaved, setIsSaved] = useState(false);
  const sourceRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setIsSaved(false);
    const { data, error } = HabitDetailsSchema.safeParse({ kind: day.kind, source });
    setSourceError(error?.issues[0]?.message);
    if (data) setIsSaved(await onSave(data));
    else sourceRef.current?.focus();
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="flex flex-col items-start gap-3"
    >
      <div role="group" aria-label="O que você consumiu" className="flex gap-2">
        {HABIT_KINDS.map((kind) => (
          <Button
            key={kind}
            variant={kind === day.kind ? 'primary' : 'outline'}
            className="border-primary min-h-11 border-[1.5px] px-4.5"
            aria-pressed={kind === day.kind}
            onClick={() => {
              onKindChange(kind);
            }}
          >
            {KIND_LABELS[kind]}
          </Button>
        ))}
      </div>
      <div className="w-full">
        <TextField
          ref={sourceRef}
          label="Título ou link (opcional)"
          autoComplete="off"
          value={source}
          error={sourceError}
          onChange={(event) => {
            onSourceChange(event.target.value);
            setIsSaved(false);
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant="outline" className="min-h-11" aria-busy={isBusy}>
          Salvar
        </Button>
        <span role="status">{isSaved && source.trim() === day.source && 'Salvo.'}</span>
      </div>
    </form>
  );
}
