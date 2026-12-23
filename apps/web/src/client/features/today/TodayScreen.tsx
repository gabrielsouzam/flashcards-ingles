import { Button } from '@/components/ui/Button';
import { useSession } from '@/lib/api/useSession';

export function TodayScreen() {
  const { session, error, isLoading, reload } = useSession();

  return (
    <main className="mx-auto flex max-w-270 flex-col items-start gap-4 px-4 py-10">
      <h1 className="text-3xl font-extrabold">Flashcards de inglês</h1>
      {isLoading && <p role="status">Carregando…</p>}
      {session && <p>Tudo pronto, {session.name}.</p>}
      {error && (
        <>
          <p role="alert" className="text-danger">
            {error}
          </p>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </>
      )}
    </main>
  );
}
