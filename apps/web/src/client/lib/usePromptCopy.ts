import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'wouter';

import { buildLessonPrompt } from '@flashcards/core';

import { COPY_BLOCKED_PARAM, getCopyBlockedPath, PATHS } from './paths';

const FEEDBACK_IN_MS = 2500;

/** Copia o prompt da IA. Se o navegador bloquear, leva à tela Importar, onde o texto aparece. */
export function usePromptCopy() {
  const [, navigate] = useLocation();
  const [searchParams] = useSearchParams();
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => {
      setIsCopied(false);
    }, FEEDBACK_IN_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isCopied]);

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(buildLessonPrompt());
      setIsCopied(true);
      if (searchParams.has(COPY_BLOCKED_PARAM)) navigate(PATHS.import, { replace: true });
    } catch {
      navigate(getCopyBlockedPath(Date.now()));
    }
  }

  return { isCopied, copyPrompt };
}
