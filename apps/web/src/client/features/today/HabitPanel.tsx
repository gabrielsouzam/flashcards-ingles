import { ErrorMessage } from '@/components/ui/ErrorMessage';

import { HabitCalendar } from './HabitCalendar';
import { HabitDetailsForm } from './HabitDetailsForm';
import { useHabit } from './useHabit';

export function HabitPanel() {
  const {
    week,
    today,
    source,
    isDone,
    loadError,
    actionError,
    isRunning,
    reload,
    refresh,
    setIsDone,
    changeSource,
    changeKind,
    saveDetails,
  } = useHabit();

  return (
    <section
      aria-label="Hábito diário"
      className="panel desktop:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] desktop:p-6 grid items-start gap-x-10 gap-y-6 p-5"
    >
      {!week && !loadError && <p>Carregando o hábito…</p>}
      {loadError && (
        <div className="col-span-full">
          <ErrorMessage message={loadError} onRetry={week ? refresh : reload} />
        </div>
      )}
      {week && (
        <>
          <div className="flex flex-col gap-3.5">
            <label className="flex min-h-11 cursor-pointer items-center gap-3.5 text-[21px] font-bold">
              <input
                type="checkbox"
                className="accent-primary size-7.5 flex-none cursor-pointer"
                checked={isDone}
                aria-busy={isRunning}
                onChange={(event) => void setIsDone(event.target.checked)}
              />
              Consumi inglês hoje
            </label>
            {actionError && <ErrorMessage message={actionError} />}
            {today ? (
              <HabitDetailsForm
                key={today.date}
                day={today}
                source={source}
                isBusy={isRunning}
                onSourceChange={changeSource}
                onKindChange={(kind) => void changeKind(kind)}
                onSave={saveDetails}
              />
            ) : (
              <p className="text-fg-muted">
                Um vídeo ou um podcast já conta. O lembrete fica aqui até você marcar.
              </p>
            )}
          </div>
          <HabitCalendar week={week} />
        </>
      )}
    </section>
  );
}
