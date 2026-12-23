import type { Context } from 'hono';
import type { z } from 'zod';

import type { ApiErrorBody } from '@flashcards/core';

type BodyResult<T> = { data: T; error: null } | { data: null; error: ApiErrorBody };

const INVALID_MESSAGE = 'Dados inválidos.';

/** Lê o corpo da requisição e devolve o dado validado ou o erro pronto para a tela. */
export async function readBody<T>(c: Context, schema: z.ZodType<T>): Promise<BodyResult<T>> {
  // Exigir JSON impede que outro site envie um formulário usando o login do navegador.
  const isJson = c.req.header('Content-Type')?.startsWith('application/json') ?? false;
  const body: unknown = isJson ? await c.req.json().catch(() => undefined) : undefined;

  // Vale onde o schema não define mensagem: a do Zod é em inglês e não ajuda quem usa.
  const result = schema.safeParse(body, { error: () => INVALID_MESSAGE });
  if (result.success) return { data: result.data, error: null };
  return { data: null, error: { message: result.error.issues[0]?.message ?? INVALID_MESSAGE } };
}

/** Id positivo vindo da URL; `null` se não for um. */
export function parseId(value: string): number | null {
  const id = /^[1-9]\d*$/.test(value) ? Number(value) : NaN;
  return Number.isSafeInteger(id) ? id : null;
}
