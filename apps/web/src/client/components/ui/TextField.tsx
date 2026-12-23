import { useId } from 'react';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

type TextFieldProps = ComponentProps<'input'> & { label: string; error?: string | undefined };

/** Campo de uma linha com rótulo e erro. `className` vale para o campo. */
export function TextField({ label, error, className, type = 'text', ...props }: TextFieldProps) {
  const id = useId();
  const errorId = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      <input
        id={id}
        type={type}
        aria-invalid={error !== undefined}
        aria-describedby={error && errorId}
        // O iPhone dá zoom ao focar um campo com letra menor que 16 px.
        className={cn('field h-12 py-0 text-[17px]', className)}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-danger text-[15px] font-bold">
          {error}
        </p>
      )}
    </div>
  );
}
