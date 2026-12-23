import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { createRemoteJWKSet } from 'jose';
import type { JWTVerifyGetKey } from 'jose';

import type { ApiErrorBody } from '@flashcards/core';

import type { UserRepository } from '../db/repositories/users';
import type { AppEnv } from '../env';

import { buildAccessConfig, getEmailFromToken } from './access';

declare const __DEV_LOGIN__: boolean;

export type AuthDependencies = {
  createUsers: (database: D1Database) => UserRepository;
  isDevLoginEnabled: boolean;
  getKeys: (url: string) => JWTVerifyGetKey;
};

const keysByUrl = new Map<string, JWTVerifyGetKey>();

/** Reaproveita as chaves entre requisições do mesmo isolate. */
function getRemoteKeys(url: string): JWTVerifyGetKey {
  const keys = keysByUrl.get(url) ?? createRemoteJWKSet(new URL(url));
  keysByUrl.set(url, keys);
  return keys;
}

// A constante vem do vite.config.ts. Fora do Vite ela não existe, e o atalho fica desligado.
const IS_DEV_LOGIN_ENABLED = typeof __DEV_LOGIN__ !== 'undefined' && __DEV_LOGIN__;

async function resolveEmail(
  c: Context<AppEnv>,
  { isDevLoginEnabled, getKeys }: AuthDependencies,
): Promise<string | null> {
  const token = c.req.header('Cf-Access-Jwt-Assertion');
  // Havendo token, ele é sempre validado: um token inválido nunca cai no atalho.
  if (!token) return (isDevLoginEnabled && c.env.DEV_EMAIL?.trim()) || null;

  const config = buildAccessConfig(c.env.ACCESS_TEAM_DOMAIN, c.env.ACCESS_AUD);
  if (!config) {
    console.error('auth: ACCESS_TEAM_DOMAIN ou ACCESS_AUD sem valor válido');
    return null;
  }
  try {
    return await getEmailFromToken(token, config, getKeys(config.keysUrl));
  } catch (error) {
    // Só o motivo: nem o token nem o e-mail vão para o log.
    console.warn('auth: token recusado:', error instanceof Error ? error.message : 'desconhecido');
    return null;
  }
}

/** Exige login e deixa o id do usuário em `c.get('userId')`. */
export function authenticate(
  dependencies: Pick<AuthDependencies, 'createUsers'> & Partial<AuthDependencies>,
) {
  const resolved: AuthDependencies = {
    isDevLoginEnabled: IS_DEV_LOGIN_ENABLED,
    getKeys: getRemoteKeys,
    ...dependencies,
  };

  return createMiddleware<AppEnv>(async (c, next) => {
    const email = await resolveEmail(c, resolved);
    if (!email) return c.json({ message: 'Entre para continuar.' } satisfies ApiErrorBody, 401);

    const user = await resolved.createUsers(c.env.DB).findByEmail(email.toLowerCase());
    if (!user) return c.json({ message: 'Sem acesso.' } satisfies ApiErrorBody, 403);

    c.set('userId', user.id);
    return next();
  });
}
