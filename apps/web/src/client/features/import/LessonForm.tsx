import type { ChangeEvent, SubmitEvent } from 'react';

import { Button } from '@/components/ui/Button';

type LessonFormProps = {
  text: string;
  isLoading: boolean;
  isLocked: boolean;
  onTextChange: (text: string) => void;
  onFileSelect: (file: File) => void;
  onSubmit: () => void;
};

export function LessonForm({
  text,
  isLoading,
  isLocked,
  onTextChange,
  onFileSelect,
  onSubmit,
}: LessonFormProps) {
  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Limpar permite escolher de novo o mesmo arquivo depois de corrigi-lo.
    event.target.value = '';
    if (file) onFileSelect(file);
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={isLocked} className="flex min-w-0 flex-col gap-3">
        <h2 className="text-[21px] font-bold">Traga o TXT para cá</h2>
        <label className="flex flex-col gap-1.5 font-bold">
          Escolher arquivo
          <input
            type="file"
            accept=".txt,text/plain"
            onChange={handleFileChange}
            className="field cursor-pointer border-dashed"
          />
        </label>
        <label className="flex flex-col gap-1.5 font-bold">
          Ou colar o texto
          <textarea
            value={text}
            onChange={(event) => {
              onTextChange(event.target.value);
            }}
            spellCheck={false}
            placeholder="palavra: gathering"
            className="field h-43"
          />
        </label>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Carregando…' : 'Ver prévia'}
        </Button>
      </fieldset>
    </form>
  );
}
