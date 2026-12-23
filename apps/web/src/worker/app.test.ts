import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createApp } from './app';
import type { User, UserRepository } from './db/repositories/users';
import type { AppEnv } from './env';

const ISSUER = 'https://time.cloudflareaccess.com';
const AUDIENCE = 'aud-do-app';
const DEV_EMAIL = 'dev@local.test';
const USER: User = { id: 7, name: 'Gabriel' };

const env = {
  ACCESS_TEAM_DOMAIN: 'time.cloudflareaccess.com',
  ACCESS_AUD: AUDIENCE,
  DEV_EMAIL,
} as unknown as AppEnv['Bindings'];

const trustedKey = await generateKeyPair('RS256');
const otherKey = await generateKeyPair('RS256');
const keys = createLocalJWKSet({
  keys: [{ ...(await exportJWK(trustedKey.publicKey)), kid: 'k1', alg: 'RS256' }],
});

type TokenOptions = {
  email?: string | null;
  issuer?: string;
  audience?: string;
  expiresIn?: string | null;
  key?: CryptoKey;
};

function signToken({
  email = 'Gabriel@Exemplo.com',
  issuer = ISSUER,
  audience = AUDIENCE,
  expiresIn = '1h',
  key = trustedKey.privateKey,
}: TokenOptions = {}) {
  const token = new SignJWT(email === null ? {} : { email })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt();
  if (expiresIn !== null) token.setExpirationTime(expiresIn);
  return token.sign(key);
}

type SetupOptions = { isDevLoginEnabled?: boolean; user?: User | null };

function setup({ isDevLoginEnabled = false, user = USER }: SetupOptions = {}) {
  const findByEmail = vi.fn<UserRepository['findByEmail']>(() => Promise.resolve(user));
  const app = createApp({
    auth: { isDevLoginEnabled, getKeys: () => keys },
    createUsers: () => ({ findByEmail, findById: () => Promise.resolve(user) }),
  });
  const get = (path: string, token?: string, bindings = env) =>
    app.request(path, { headers: token ? { 'Cf-Access-Jwt-Assertion': token } : {} }, bindings);
  return { get, findByEmail };
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockReturnValue();
  vi.spyOn(console, 'error').mockReturnValue();
});

describe('API', () => {
  it('deixa só /api/saude aberta', async () => {
    const { get } = setup();

    expect((await get('/api/saude')).status).toBe(200);
    expect((await get('/api/sessao')).status).toBe(401);
    expect((await get('/api/qualquer')).status).toBe(401);
  });

  it('aceita token válido e busca o usuário em minúsculas', async () => {
    const { get, findByEmail } = setup();
    const response = await get('/api/sessao', await signToken());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ name: 'Gabriel' });
    expect(findByEmail).toHaveBeenCalledWith('gabriel@exemplo.com');
  });

  it.each<[string, TokenOptions]>([
    ['de outra chave', { key: otherKey.privateKey }],
    ['de outra aplicação', { audience: 'outro' }],
    ['de outro time', { issuer: 'https://outro.cloudflareaccess.com' }],
    ['expirado', { expiresIn: '-1h' }],
    ['sem validade', { expiresIn: null }],
    ['sem e-mail', { email: null }],
  ])('recusa token %s, mesmo com o atalho de desenvolvimento ligado', async (_case, options) => {
    const { get, findByEmail } = setup({ isDevLoginEnabled: true });

    expect((await get('/api/sessao', await signToken(options))).status).toBe(401);
    expect(findByEmail).not.toHaveBeenCalled();
  });

  it('recusa token válido se faltar a configuração do Access', async () => {
    const bindings = { ...env, ACCESS_AUD: '' } as unknown as AppEnv['Bindings'];

    expect((await setup().get('/api/sessao', await signToken(), bindings)).status).toBe(401);
  });

  it('usa DEV_EMAIL só com o atalho ligado', async () => {
    const { get, findByEmail } = setup({ isDevLoginEnabled: true });

    expect((await get('/api/sessao')).status).toBe(200);
    expect(findByEmail).toHaveBeenCalledWith(DEV_EMAIL);
  });

  it('responde 403 para e-mail sem usuário', async () => {
    expect((await setup({ user: null }).get('/api/sessao', await signToken())).status).toBe(403);
  });

  it('responde 404 em JSON para rota que não existe', async () => {
    const response = await setup().get('/api/qualquer', await signToken());

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: 'Rota não encontrada.' });
  });
});
