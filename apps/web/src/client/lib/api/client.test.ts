import { afterEach, describe, expect, it, vi } from 'vitest';

import { SessionSchema } from '@flashcards/core';

import { request } from './client';

function stubFetch(result: Response | Error) {
  const fetchMock = vi.fn(() =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('request', () => {
  it('envia o corpo em JSON e devolve o dado validado', async () => {
    const fetchMock = stubFetch(Response.json({ name: 'Gabriel', extra: 1 }));

    await expect(
      request('/sessao', { schema: SessionSchema, method: 'POST', body: { a: 1 } }),
    ).resolves.toEqual({ name: 'Gabriel' });
    expect(fetchMock).toHaveBeenCalledWith('/api/sessao', {
      method: 'POST',
      headers: { 'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/json' },
      body: '{"a":1}',
    });
  });

  it.each([
    ['falha de rede', new TypeError('failed'), 0, 'Sem conexão com o servidor.'],
    ['erro da API', Response.json({ message: 'Não.' }, { status: 400 }), 400, 'Não.'],
    ['erro sem JSON', new Response('x', { status: 502 }), 502, 'Erro no servidor (502).'],
    ['formato errado', Response.json({}), 200, 'O servidor respondeu algo inesperado.'],
  ])('%s vira ApiError', async (_case, result, status, message) => {
    stubFetch(result);

    await expect(request('/sessao', { schema: SessionSchema })).rejects.toMatchObject({
      name: 'ApiError',
      status,
      message,
    });
  });
});
