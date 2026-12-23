import { Button } from './Button';

type ErrorMessageProps = { message: string; onRetry?: () => void };

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div className="flex flex-col items-start gap-4">
      <p role="alert" className="text-danger font-bold">
        {message}
      </p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
    </div>
  );
}
