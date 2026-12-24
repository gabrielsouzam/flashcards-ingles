import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { createTestDatabase, OWNER, STRANGER } from '../../test/database';
import { habitDays } from '../schema';

import { createHabitRepository } from './habit';

const { db, database, dispose } = await createTestDatabase();
const repository = createHabitRepository(database);

const listWeek = (userId = OWNER) => repository.listDays(userId, '2026-12-21', '2026-12-27');
const video = (date: string) => ({ date, kind: 'video' as const, source: '' });

beforeEach(async () => {
  await db.delete(habitDays);
});

afterAll(dispose);

describe('hábito', () => {
  it('lista só o período, em ordem', async () => {
    for (const date of ['2026-12-27', '2026-12-20', '2026-12-21', '2026-12-28']) {
      await repository.saveDay(OWNER, video(date));
    }

    expect(await listWeek()).toEqual([video('2026-12-21'), video('2026-12-27')]);
  });

  it('marcar de novo troca o tipo e o título', async () => {
    const podcast = { date: '2026-12-23', kind: 'podcast', source: 'All Ears English' } as const;
    await repository.saveDay(OWNER, video('2026-12-23'));
    await repository.saveDay(OWNER, podcast);

    expect(await listWeek()).toEqual([podcast]);
  });

  it('desmarcar não mexe em outro dia nem em outro usuário', async () => {
    await repository.saveDay(OWNER, video('2026-12-22'));
    await repository.saveDay(OWNER, video('2026-12-23'));
    await repository.saveDay(STRANGER, video('2026-12-23'));
    await repository.removeDay(OWNER, '2026-12-23');

    expect(await listWeek()).toEqual([video('2026-12-22')]);
    expect(await listWeek(STRANGER)).toEqual([video('2026-12-23')]);
  });
});
