import { splitSentence } from '@flashcards/core';

import { Button } from '@/components/ui/Button';
import { useSpeech } from '@/lib/useSpeech';

const WORD_ICON = 'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6';
const SENTENCE_ICON = `${WORD_ICON}M19.5 6.5a8 8 0 0 1 0 11`;

type ListenButtonProps = { label: string; icon: string; onClick: () => void };

function ListenButton({ label, icon, onClick }: ListenButtonProps) {
  return (
    <Button variant="outline" className="border-border-strong text-fg gap-2 px-4" onClick={onClick}>
      <svg
        viewBox="0 0 24 24"
        className="size-5 fill-none stroke-current stroke-2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={icon} />
      </svg>
      {label}
    </Button>
  );
}

export function ListenButtons({ sentence }: { sentence: string }) {
  const { speak, isUnavailable } = useSpeech();
  const parts = splitSentence(sentence);
  if (!parts) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <ListenButton
          label="Ouvir palavra"
          icon={WORD_ICON}
          onClick={() => {
            speak(parts.target);
          }}
        />
        <ListenButton
          label="Ouvir frase"
          icon={SENTENCE_ICON}
          onClick={() => {
            speak(parts.before + parts.target + parts.after);
          }}
        />
      </div>
      <p role="status" className="text-fg-muted text-[15px]">
        {isUnavailable &&
          'Este aparelho não liberou a voz em inglês. Você pode continuar sem o áudio.'}
      </p>
    </div>
  );
}
