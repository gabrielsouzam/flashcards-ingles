import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';

describe('Button', () => {
  it('não envia formulário por padrão', () => {
    render(<Button>Ouvir</Button>);

    expect(screen.getByRole('button', { name: 'Ouvir' })).toHaveAttribute('type', 'button');
  });

  it('desabilitado não dispara a ação', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Salvar
      </Button>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(onClick).not.toHaveBeenCalled();
  });
});
