import type { Ref } from 'react';

const MIN_WIDTH = 7;
const MAX_WIDTH = 18;

type AnswerInputProps = {
  ref: Ref<HTMLInputElement>;
  value: string;
  labelledBy: string;
  describedBy: string;
  onChange: (value: string) => void;
};

/** Lacuna no meio da frase, que cresce com o texto. */
export function AnswerInput({ ref, value, labelledBy, describedBy, onChange }: AnswerInputProps) {
  const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, value.length + 1));

  return (
    <input
      ref={ref}
      type="text"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      autoComplete="off"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      enterKeyHint="done"
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      style={{ width: `${String(width)}ch` }}
      className="border-fg bg-highlight-produce h-[1.3em] min-h-11 max-w-full rounded-t-lg border-b-3 px-[0.16em] align-baseline font-bold"
    />
  );
}
