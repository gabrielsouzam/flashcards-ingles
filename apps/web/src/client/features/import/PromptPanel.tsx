import { useEffect, useRef } from 'react';
import { useSearchParams } from 'wouter';

import { buildLessonPrompt } from '@flashcards/core';

import { CopyPromptButton } from '@/components/CopyPromptButton';
import { COPY_BLOCKED_PARAM } from '@/lib/paths';

export function PromptPanel() {
  const [searchParams] = useSearchParams();
  const blockedAttempt = searchParams.get(COPY_BLOCKED_PARAM);
  const isCopyBlocked = blockedAttempt !== null;
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (blockedAttempt === null) return;
    textRef.current?.focus();
    textRef.current?.select();
  }, [blockedAttempt]);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[21px] font-bold">Peça o TXT para a sua IA</h2>
      <p className="text-fg-muted">
        Copie o prompt, envie com o PDF da aula e a lista das suas dúvidas.
      </p>
      <CopyPromptButton />
      {isCopyBlocked && (
        <p role="alert">
          O navegador bloqueou a cópia. O texto abaixo está selecionado: copie por ele.
        </p>
      )}
      <textarea
        ref={textRef}
        readOnly
        aria-label="Texto do prompt"
        value={buildLessonPrompt()}
        className="field border-border bg-bg h-62"
      />
    </section>
  );
}
