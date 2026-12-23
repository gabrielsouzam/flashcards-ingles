import { describe, expect, it, vi } from 'vitest';

import { createApp } from '../app';
import type { BackupContent, BackupRepository } from '../db/repositories/backup';
import type { SettingsRepository } from '../db/repositories/settings';
import type { AppEnv } from '../env';

const USER_ID = 7;
const CONTENT: BackupContent = { settings: { newCardsPerDay: 10 }, words: [], habitDays: [] };
const BACKUP = { version: 1, exportedAt: '2026-12-23T15:00:00.000Z', ...CONTENT };

function setup() {
  const settings = {
    get: vi.fn<SettingsRepository['get']>(() => Promise.resolve({ newCardsPerDay: 10 })),
    save: vi.fn<SettingsRepository['save']>(() => Promise.resolve()),
  };
  const backups = {
    read: vi.fn<BackupRepository['read']>(() => Promise.resolve(CONTENT)),
    restore: vi.fn<BackupRepository['restore']>(() => Promise.resolve(true)),
  };
  const user = { id: USER_ID, name: 'Gabriel' };
  const app = createApp({
    auth: { isDevLoginEnabled: true },
    createUsers: () => ({
      findByEmail: () => Promise.resolve(user),
      findById: () => Promise.resolve(user),
    }),
    createSettings: () => settings,
    createBackups: () => backups,
    getNow: () => new Date('2026-12-23T15:00:00Z'),
  });
  const env = { DEV_EMAIL: 'dev@local.test' } as unknown as AppEnv['Bindings'];
  const send = (method: string, path: string, body?: unknown) =>
    app.request(
      `/api${path}`,
      {
        method,
        ...(body !== undefined && {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
      },
      env,
    );
  return { settings, backups, send };
}

describe('rotas de ajustes', () => {
  it('leem e gravam o limite do usuário', async () => {
    const { settings, send } = setup();

    expect(await (await send('GET', '/ajustes')).json()).toEqual({ newCardsPerDay: 10 });
    expect((await send('PUT', '/ajustes', { newCardsPerDay: 5 })).status).toBe(200);
    expect(settings.save).toHaveBeenCalledWith(USER_ID, { newCardsPerDay: 5 });
  });

  it.each([0, 101, 2.5, null])('recusam o limite %s', async (newCardsPerDay) => {
    const { settings, send } = setup();
    const response = await send('PUT', '/ajustes', { newCardsPerDay });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: 'Escolha um número de 1 a 100.' });
    expect(settings.save).not.toHaveBeenCalled();
  });
});

describe('rotas de backup', () => {
  it('exportam os dados do usuário com a data', async () => {
    const { backups, send } = setup();

    expect(await (await send('GET', '/backup')).json()).toEqual(BACKUP);
    expect(backups.read).toHaveBeenCalledWith(USER_ID);
  });

  it('restauram o arquivo exportado', async () => {
    const { backups, send } = setup();
    const response = await send('POST', '/backup/restaurar', BACKUP);

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ wordCount: 0 });
    expect(backups.restore.mock.calls[0]?.[0]).toBe(USER_ID);
  });

  it('recusam arquivo inválido e conta com palavras', async () => {
    const { backups, send } = setup();
    expect((await send('POST', '/backup/restaurar', { version: 1 })).status).toBe(400);
    expect(backups.restore).not.toHaveBeenCalled();

    backups.restore.mockResolvedValue(false);
    const response = await send('POST', '/backup/restaurar', BACKUP);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      message: expect.stringContaining('já tem palavras') as string,
    });
  });
});
