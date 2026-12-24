import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { SessionSchema } from '@flashcards/core';

import { request, SESSION_EXPIRED_EVENT } from '@/lib/api/client';

import { SessionExpiredNotice } from './SessionExpiredNotice';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('oferece entrar de novo quando a API responde 401, mesmo sem JSON', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('login', { status: 401 }))),
  );
  render(<SessionExpiredNotice />);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();

  await expect(request('/sessao', { schema: SessionSchema })).rejects.toMatchObject({
    status: 401,
    message: 'Sua sessão terminou.',
  });

  expect(await screen.findByRole('button', { name: 'Entrar de novo' })).toBeInTheDocument();
});

it('pode ser fechado para copiar o texto, e volta no próximo 401', async () => {
  render(<SessionExpiredNotice />);
  const expire = () => fireEvent(window, new Event(SESSION_EXPIRED_EVENT));
  expire();
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expire();

  expect(await screen.findByRole('alert')).toBeInTheDocument();
});
