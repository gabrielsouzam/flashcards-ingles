import { useState } from 'react';

import {
  BackupSchema,
  formatCount,
  parseBackup,
  RestoreResultSchema,
  toLocalDate,
} from '@flashcards/core';

import { isRejected, request } from '@/lib/api/client';
import { useAction } from '@/lib/api/useAction';
import { getErrorMessage } from '@/lib/api/useRequest';
import { downloadFile } from '@/lib/download-file';
import { readTextFile } from '@/lib/read-text-file';

/** Baixa o backup e restaura um arquivo. */
export function useBackup(onRestore: () => void) {
  const { run, isRunning, error } = useAction();
  const [notice, setNotice] = useState<string | null>(null);

  const exportBackup = () =>
    run(async () => {
      setNotice(null);
      const backup = await request('/backup', { schema: BackupSchema });
      const name = `flashcards-backup-${toLocalDate(new Date(backup.exportedAt))}.json`;
      downloadFile(name, JSON.stringify(backup), 'application/json');
      const count = formatCount(backup.words.length, 'palavra', 'palavras');
      setNotice(`Backup com ${count} enviado para os downloads.`);
    });

  const restoreBackup = (file: File) =>
    run(async () => {
      setNotice(null);
      const text = await readTextFile(file).catch(() => {
        throw new Error('Não consegui ler o arquivo.');
      });
      const backup = parseBackup(text);
      if (!backup) throw new Error('Este arquivo não é um backup dos flashcards.');
      const { wordCount } = await request('/backup/restaurar', {
        schema: RestoreResultSchema,
        method: 'POST',
        body: backup,
      }).catch((cause: unknown) => {
        if (isRejected(cause)) throw cause;
        onRestore();
        throw new Error(
          `${getErrorMessage(cause)} O backup pode ter sido gravado: confira a tela Palavras antes de tentar de novo.`,
        );
      });
      const count = formatCount(wordCount, 'palavra restaurada', 'palavras restauradas');
      setNotice(`${count}, com o progresso.`);
      onRestore();
    });

  return { isRunning, error, notice, exportBackup, restoreBackup };
}
