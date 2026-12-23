import type { ChangeEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';

import { useBackup } from './useBackup';

export function BackupPanel({ onRestore }: { onRestore: () => void }) {
  const { isRunning, error, notice, exportBackup, restoreBackup } = useBackup(onRestore);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Limpar permite escolher de novo o mesmo arquivo.
    event.target.value = '';
    if (file) void restoreBackup(file);
  }

  return (
    <section aria-labelledby="backup-title" className="panel flex flex-col items-start gap-4 p-5">
      <h2 id="backup-title" className="text-[21px] font-bold">
        Backup
      </h2>
      <p className="max-w-[65ch]">
        O arquivo guarda as palavras, o progresso de cada cartão e os ajustes.
      </p>
      <Button aria-busy={isRunning} onClick={() => void exportBackup()}>
        Exportar backup
      </Button>
      <label className="flex w-full flex-col gap-1.5 font-bold">
        Restaurar um backup
        <span className="font-normal">Só funciona quando você ainda não tem palavras.</span>
        <input
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="field cursor-pointer border-dashed"
        />
      </label>
      {error && <ErrorMessage message={error} />}
      <p role="status" className="font-bold empty:absolute">
        {isRunning ? 'Aguarde…' : notice}
      </p>
    </section>
  );
}
