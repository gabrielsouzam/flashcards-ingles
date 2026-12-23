import type { z } from 'zod';

import { ApiErrorSchema } from '@flashcards/core';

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
  const init: RequestInit = { method };
  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor.');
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
