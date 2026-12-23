import { useRef, useState } from 'react';

import {
  buildImportPreview,
  changeImportTarget,
  ImportResultSchema,
  parseLesson,
  toImportedWords,
  WordListSchema,
} from '@flashcards/core';
import type { ImportPreviewItem, ImportResult, StrayLine } from '@flashcards/core';

import { ApiError, request } from '@/lib/api/client';
import { getErrorMessage } from '@/lib/api/useRequest';

import { readTextFile } from './read-text-file';

export type LessonPreview = { items: ImportPreviewItem[]; strayLines: StrayLine[] };

type Activity = 'idle' | 'loading-preview' | 'importing';

/** Com resposta de erro da API, nada foi gravado. Sem resposta válida, não dá para saber. */
function isImportRejected(cause: unknown): boolean {
  return cause instanceof ApiError && cause.status >= 400;
}

/** Texto da aula, prévia e envio. Mudar o texto descarta a prévia. */
export function useLessonImport() {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<LessonPreview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activity, setActivity] = useState<Activity>('idle');
  /** Cresce a cada mudança, para ignorar o que terminar depois dela. */
  const version = useRef(0);

  function startOver(newText: string): number {
    version.current += 1;
    setText(newText);
    setPreview(null);
    setResult(null);
    setError(null);
    setActivity('idle');
    return version.current;
  }

  async function showPreview(lessonText = text) {
    const startedAt = startOver(lessonText);
    if (!lessonText.trim()) {
      setError('Cole o texto ou escolha um arquivo primeiro.');
      return;
    }
    setActivity('loading-preview');
    try {
      // Busca na hora: a comparação precisa das palavras que existem agora.
      const knownWords = await request('/palavras', { schema: WordListSchema });
      if (version.current !== startedAt) return;
      const { words, strayLines } = parseLesson(lessonText);
      setPreview({ items: buildImportPreview(words, knownWords), strayLines });
    } catch (cause) {
      if (version.current !== startedAt) return;
      setError(getErrorMessage(cause));
    }
    setActivity('idle');
  }

  async function openFile(file: File) {
    const startedAt = startOver('');
    try {
      const fileText = await readTextFile(file);
      if (version.current === startedAt) await showPreview(fileText);
    } catch {
      if (version.current === startedAt) {
        setError('Não consegui ler o arquivo. Tente colar o texto.');
      }
    }
  }

  function changeTarget(index: number, targetId: number | null) {
    setPreview(
      (current) =>
        current && { ...current, items: changeImportTarget(current.items, index, targetId) },
    );
  }

  /** Durante o envio, a tela trava o formulário e a prévia. */
  async function confirmImport() {
    if (!preview) return;
    setActivity('importing');
    setError(null);
    try {
      const imported = await request('/palavras/importar', {
        schema: ImportResultSchema,
        method: 'POST',
        body: { words: toImportedWords(preview.items) },
      });
      startOver('');
      setResult(imported);
    } catch (cause) {
      const message = getErrorMessage(cause);
      if (isImportRejected(cause)) {
        setError(message);
      } else {
        // Repetir às cegas poderia criar tudo em dobro; a nova prévia mostra o que já existe.
        setPreview(null);
        setError(`${message} Abra a prévia de novo para conferir se as palavras foram gravadas.`);
      }
      setActivity('idle');
    }
  }

  return {
    text,
    preview,
    result,
    error,
    activity,
    changeText: startOver,
    showPreview,
    openFile,
    changeTarget,
    confirmImport,
  };
}
