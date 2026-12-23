import { Button } from '@/components/ui/Button';
import { useFocusOnMount } from '@/lib/useFocusOnMount';

type DeleteConfirmationProps = {
  term: string;
  isRunning: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** O foco começa em Cancelar: um Enter a mais não apaga nada. */
export function DeleteConfirmation({
  term,
  isRunning,
  onConfirm,
  onCancel,
}: DeleteConfirmationProps) {
  const cancelRef = useFocusOnMount<HTMLButtonElement>();

  return (
    <div role="group" aria-label="Confirmar exclusão" className="flex flex-col gap-3">
      <p>
        Excluir “<span lang="en">{term}</span>”, com o progresso dela? Não dá para desfazer.
      </p>
      <div className="flex flex-wrap gap-2.5">
        <Button variant="danger" aria-busy={isRunning} onClick={onConfirm}>
          {isRunning ? 'Excluindo…' : 'Sim, excluir'}
        </Button>
        <Button
          ref={cancelRef}
          variant="outline"
          aria-disabled={isRunning}
          onClick={() => {
            // Com a exclusão já enviada, não há mais o que cancelar.
            if (!isRunning) onCancel();
          }}
        >
          Cancelar
        </Button>
      </div>
    </div>
  );
}
