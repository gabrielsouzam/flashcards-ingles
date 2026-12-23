import { Link } from 'wouter';

import { Button } from '@/components/ui/Button';
import { PATHS } from '@/lib/paths';

type ReviewHeaderProps = {
  answeredCount: number;
  remainingCount: number;
  /** Ausente quando não há resposta para desfazer. */
  onUndo?: () => void;
};

export function ReviewHeader({ answeredCount, remainingCount, onUndo }: ReviewHeaderProps) {
  // Conta respostas, não cartões: um cartão que volta na mesma sessão aumenta o total.
  const total = answeredCount + remainingCount;
  const position = Math.min(answeredCount + 1, total);

  return (
    <header className="mx-auto flex w-full max-w-230 items-center gap-3 px-4 py-3.5">
      <Link
        href={PATHS.today}
        aria-label="Sair da revisão"
        className="hover:bg-surface-hover flex size-11 flex-none items-center justify-center rounded-xl"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-6 fill-none stroke-current stroke-2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </Link>
      {total > 0 && (
        <>
          <div className="bg-border-subtle h-2.5 flex-1 overflow-hidden rounded-full">
            <div
              className="bg-primary h-full rounded-full motion-safe:transition-[width]"
              style={{ width: `${String((answeredCount / total) * 100)}%` }}
            />
          </div>
          <span className="text-fg-muted whitespace-nowrap tabular-nums">
            {position} de {total}
          </span>
        </>
      )}
      {onUndo && (
        <Button variant="outline" className="ml-auto min-h-11 px-3.5 text-[15px]" onClick={onUndo}>
          Desfazer
        </Button>
      )}
    </header>
  );
}
