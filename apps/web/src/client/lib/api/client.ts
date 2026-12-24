import type { z } from 'zod';

import { ApiErrorSchema } from '@flashcards/core';

/** Disparado em `window` quando a API pede um novo login. */
export const SESSION_EXPIRED_EVENT = 'session-expired';

/** `status` 0 é falha de rede. A mensagem já vem pronta para mostrar na tela. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Com resposta de erro da API, nada foi gravado. Sem resposta válida, não dá para saber. */
export function isRejected(cause: unknown): boolean {
  return cause instanceof ApiError && cause.status >= 400;
}

type RequestOptions<T> = {
  schema: z.ZodType<T>;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
};

/** Chama `/api` e valida a resposta com o schema. Todo erro sai como `ApiError`. */
export async function request<T>(
  path: string,
  { schema, method = 'GET', body }: RequestOptions<T>,
): Promise<T> {
  // Com este cabeçalho, o Cloudflare Access responde 401 à sessão vencida, e não com um
  // redirecionamento que o fetch não consegue seguir.
  const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
  const init: RequestInit = { method, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor.');
  }

  if (response.status === 401) {
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    throw new ApiError(401, 'Sua sessão terminou.');
  }

  const payload: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const parsed = ApiErrorSchema.safeParse(payload);
    throw new ApiError(
      response.status,
      parsed.success ? parsed.data.message : `Erro no servidor (${String(response.status)}).`,
    );
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new ApiError(response.status, 'O servidor respondeu algo inesperado.');
  return parsed.data;
}
