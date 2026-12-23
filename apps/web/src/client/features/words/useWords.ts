import { z } from 'zod';

import { WordListSchema, WordSchema } from '@flashcards/core';
import type { WordContent } from '@flashcards/core';

import { request } from '@/lib/api/client';
import { useRequest } from '@/lib/api/useRequest';

/** A lista e as gravações, que devem ser feitas uma por vez, com `useAction`. */
export function useWords() {
  const {
    data: words,
    error,
    isLoading,
    reload,
    setData,
  } = useRequest('/palavras', WordListSchema);

  async function saveWord(id: number, content: WordContent) {
    const saved = await request(`/palavras/${String(id)}`, {
      schema: WordSchema,
      method: 'PUT',
      body: content,
    });
    setData((words ?? []).map((word) => (word.id === id ? saved : word)));
  }

  async function removeWord(id: number) {
    await request(`/palavras/${String(id)}`, { schema: z.undefined(), method: 'DELETE' });
    setData((words ?? []).filter((word) => word.id !== id));
  }

  return { words, error, isLoading, reload, saveWord, removeWord };
}
