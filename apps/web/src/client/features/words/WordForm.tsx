import { useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { flushSync } from 'react-dom';

import { WordContentSchema } from '@flashcards/core';
import type { Word, WordContent } from '@flashcards/core';

import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { TextField } from '@/components/ui/TextField';

import { DeleteConfirmation } from './DeleteConfirmation';

const FIELDS: { name: keyof WordContent; label: string; lang?: string }[] = [
  { name: 'term', label: 'Palavra', lang: 'en' },
  { name: 'translation', label: 'Tradução' },
  { name: 'sentence', label: 'Frase, com o trecho entre *asteriscos*', lang: 'en' },
  { name: 'sentenceTranslation', label: 'Frase em português' },
  { name: 'note', label: 'Nota (opcional)' },
];

type FieldErrors = Partial<Record<keyof WordContent, string>>;

/** O primeiro erro de cada campo. */
function getFieldErrors(content: WordContent): FieldErrors {
  const { error } = WordContentSchema.safeParse(content);
  const issues = error?.issues ?? [];
  return Object.fromEntries(
    issues.toReversed().map(({ path, message }) => [String(path[0]), message]),
  );
}

type WordFormProps = {
  word: Word;
  isBusy: boolean;
  error: string | null;
  onSave: (content: WordContent) => Promise<void>;
  onRemove: () => void;
};

export function WordForm({ word, isBusy, error, onSave, onRemove }: WordFormProps) {
  const { term, translation, sentence, sentenceTranslation, note } = word;
  const [content, setContent] = useState<WordContent>({
    term,
    translation,
    sentence,
    sentenceTranslation,
    note,
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);

  function cancelDelete() {
    // O botão precisa estar de volta na tela para receber o foco.
    flushSync(() => {
      setIsConfirmingDelete(false);
    });
    deleteRef.current?.focus();
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    const errors = getFieldErrors(content);
    setFieldErrors(errors);
    const invalidField = FIELDS.find(({ name }) => errors[name]);
    if (invalidField) {
      formRef.current?.querySelector<HTMLInputElement>(`[name=${invalidField.name}]`)?.focus();
      return;
    }
    void onSave(content);
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-3.5 px-5 pt-1 pb-5"
    >
      {FIELDS.map(({ name, label, lang }) => (
        <TextField
          key={name}
          name={name}
          label={label}
          lang={lang}
          autoComplete="off"
          readOnly={isBusy}
          value={content[name]}
          error={fieldErrors[name]}
          onChange={(event) => {
            setContent({ ...content, [name]: event.target.value });
          }}
        />
      ))}
      {error && <ErrorMessage message={error} />}
      {isConfirmingDelete ? (
        <DeleteConfirmation
          term={term}
          isRunning={isBusy}
          onConfirm={onRemove}
          onCancel={cancelDelete}
        />
      ) : (
        <div className="flex flex-wrap justify-between gap-2.5">
          <Button type="submit" aria-busy={isBusy}>
            {isBusy ? 'Salvando…' : 'Salvar alterações'}
          </Button>
          <Button
            ref={deleteRef}
            variant="danger"
            onClick={() => {
              setIsConfirmingDelete(true);
            }}
          >
            Excluir palavra
          </Button>
        </div>
      )}
    </form>
  );
}
