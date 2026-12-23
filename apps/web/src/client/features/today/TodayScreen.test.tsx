import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TodayScreen } from './TodayScreen';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('TodayScreen', () => {
  it('mostra o nome de quem entrou', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ name: 'Gabriel' })));
    render(<TodayScreen />);

    expect(await screen.findByText('Tudo pronto, Gabriel.')).toBeInTheDocument();
  });

  it('mostra o erro da API e carrega ao tentar de novo', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ message: 'Sem acesso.' }, { status: 403 }))
        .mockResolvedValueOnce(Response.json({ name: 'Gabriel' })),
    );
    render(<TodayScreen />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Sem acesso.');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Tudo pronto, Gabriel.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
