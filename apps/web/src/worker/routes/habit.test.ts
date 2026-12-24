import { describe, expect, it, vi } from 'vitest';

import { createApp } from '../app';
import type { HabitRepository } from '../db/repositories/habit';
import type { AppEnv } from '../env';

const USER_ID = 7;
const DAY = { date: '2026-12-23', kind: 'video', source: '' } as const;

/** Por padrão, 23h59 do dia 23 em Fortaleza, que já é dia 24 em UTC. */
function setup(now = '2026-12-24T02:59:00Z') {
  const habits = {
    listDays: vi.fn<HabitRepository['listDays']>(() => Promise.resolve([DAY])),
    saveDay: vi.fn<HabitRepository['saveDay']>(() => Promise.resolve()),
    removeDay: vi.fn<HabitRepository['removeDay']>(() => Promise.resolve()),
  };
  const user = { id: USER_ID, name: 'Gabriel' };
  const app = createApp({
    auth: { isDevLoginEnabled: true },
    createUsers: () => ({
      findByEmail: () => Promise.resolve(user),
      findById: () => Promise.resolve(user),
    }),
    createHabits: () => habits,
    getNow: () => new Date(now),
  });
  const env = { DEV_EMAIL: 'dev@local.test' } as unknown as AppEnv['Bindings'];
  const send = (method: string, path = '', body?: unknown) =>
    app.request(
      `/api/habito${path}`,
      {
        method,
        ...(body !== undefined && {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
      },
      env,
    );
  return { habits, send };
}

describe('rotas do hábito', () => {
  it('trazem a semana, de segunda até hoje', async () => {
    const { habits, send } = setup();

    expect(await (await send('GET')).json()).toEqual({ today: '2026-12-23', days: [DAY] });
    expect(habits.listDays).toHaveBeenCalledWith(USER_ID, '2026-12-21', '2026-12-23');
  });

  it('o dia vira à meia-noite de Fortaleza', async () => {
    const { send } = setup('2026-12-24T03:00:00Z');

    expect(await (await send('GET')).json()).toMatchObject({ today: '2026-12-24' });
  });

  it('marcam e desmarcam hoje e devolvem a semana', async () => {
    const { habits, send } = setup();
    const response = await send('PUT', '/2026-12-23', { kind: 'podcast', source: ' Luke ' });

    expect(await response.json()).toEqual({ today: '2026-12-23', days: [DAY] });
    expect(habits.saveDay).toHaveBeenCalledWith(USER_ID, {
      date: '2026-12-23',
      kind: 'podcast',
      source: 'Luke',
    });
    expect((await send('DELETE', '/2026-12-23')).status).toBe(200);
    expect(habits.removeDay).toHaveBeenCalledWith(USER_ID, '2026-12-23');
  });

  it.each(['/2026-12-22', '/2026-12-24', '/hoje'])('não mudam outro dia: %s', async (path) => {
    const { habits, send } = setup();

    expect((await send('PUT', path, { kind: 'video', source: '' })).status).toBe(409);
    expect((await send('DELETE', path)).status).toBe(409);
    expect(habits.saveDay).not.toHaveBeenCalled();
    expect(habits.removeDay).not.toHaveBeenCalled();
  });

  it.each([
    [{ kind: 'filme', source: '' }, 'Dados inválidos.'],
    [{ kind: 'video', source: 'a'.repeat(501) }, 'Use até 500 caracteres no título ou link.'],
  ])('recusam dado inválido', async (body, message) => {
    const { habits, send } = setup();
    const response = await send('PUT', '/2026-12-23', body);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message });
    expect(habits.saveDay).not.toHaveBeenCalled();
  });
});
