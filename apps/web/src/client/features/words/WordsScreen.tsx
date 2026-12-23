import { useRef, useState } from 'react';
import { Link } from 'wouter';

import { searchWords, toLocalDate } from '@flashcards/core';
import type { Word, WordContent } from '@flashcards/core';

import { Page } from '@/components/layout/Page';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { TextField } from '@/components/ui/TextField';
import { useAction } from '@/lib/api/useAction';
import { PATHS } from '@/lib/paths';

import { useWords } from './useWords';
import { WordItem } from './WordItem';

export function WordsScreen() {
  const { words, error, isLoading, reload, saveWord, removeWord } = useWords();
  const { run, isRunning, error: actionError, clearError } = useAction();
  const [query, setQuery] = useState('');
  const [openWordId, setOpenWordId] = useState<number | null>(null);
  const [savedWordId, setSavedWordId] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const today = toLocalDate(new Date());

  // A palavra aberta ou recém-salva fica na lista mesmo fora da busca: sumir levaria a edição.
  const foundWords = new Set(searchWords(words ?? [], query));
  const visibleWords = (words ?? []).filter(
    (word) => foundWords.has(word) || word.id === openWordId || word.id === savedWordId,
  );

  function toggleWord(id: number) {
    // Fechar no meio de uma gravação esconderia o erro.
    if (isRunning) return;
    clearError();
    setNotice('');
    setOpenWordId((current) => (current === id ? null : id));
  }

  const handleSave = (word: Word, content: WordContent) =>
    run(async () => {
      await saveWord(word.id, content);
      setOpenWordId(null);
      setSavedWordId(word.id);
      setNotice('Alterações salvas.');
    });

  const handleRemove = (word: Word) =>
    run(async () => {
      await removeWord(word.id);
      setOpenWordId(null);
      setNotice(`“${word.term}” foi excluída.`);
      // O botão que tinha o foco some com a palavra.
      noticeRef.current?.focus();
    });

  return (
    <Page
      title="Palavras"
      aside={
        <ButtonLink href={PATHS.settings} variant="outline" className="min-h-11 px-4">
          Ajustes e backup
        </ButtonLink>
      }
    >
      {isLoading && <p role="status">Carregando…</p>}
      {error && <ErrorMessage message={error} onRetry={reload} />}
      <p
        ref={noticeRef}
        role="status"
        tabIndex={-1}
        className="font-bold outline-none empty:absolute"
      >
        {notice}
      </p>
      {words?.length === 0 && (
        <p>
          Você ainda não tem palavras.{' '}
          <Link href={PATHS.import} className="text-primary font-bold underline">
            Importe uma aula
          </Link>
          .
        </p>
      )}
      {words && words.length > 0 && (
        <>
          <TextField
            label="Buscar em inglês ou português"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSavedWordId(null);
            }}
          />
          {visibleWords.length === 0 && <p>Nenhuma palavra encontrada. Confira a busca.</p>}
          {visibleWords.length > 0 && (
            <ul role="list" className="panel divide-border-subtle divide-y-[1.5px]">
              {visibleWords.map((word) => (
                <WordItem
                  key={word.id}
                  word={word}
                  today={today}
                  isOpen={word.id === openWordId}
                  onToggle={() => {
                    toggleWord(word.id);
                  }}
                  isBusy={isRunning}
                  error={actionError}
                  onSave={(content) => handleSave(word, content)}
                  onRemove={() => void handleRemove(word)}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </Page>
  );
}
