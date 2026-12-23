import { formatUpcomingDate } from '@flashcards/core';

import { ButtonLink } from '@/components/ui/ButtonLink';
import { PATHS } from '@/lib/paths';

type AllDonePanelProps = { nextReviewOn: string | null; today: string };

export function AllDonePanel({ nextReviewOn, today }: AllDonePanelProps) {
  return (
    <section
      aria-label="Revisão de hoje"
      className="panel desktop:p-10 flex flex-col items-start gap-4 p-5"
    >
      <p className="max-w-[44ch] text-[21px] leading-snug">
        {nextReviewOn
          ? `Você já respondeu tudo o que estava marcado para hoje. A próxima revisão é ${formatUpcomingDate(nextReviewOn, today)}.`
          : 'Importe as palavras de uma aula para começar a revisar.'}
      </p>
      <ButtonLink href={PATHS.import} variant="outline">
        Importar palavras de uma aula
      </ButtonLink>
    </section>
  );
}
