import { afterAll, describe, expect, it } from 'vitest';

import { createTestDatabase, OWNER, STRANGER } from '../../test/database';

import { createSettingsRepository } from './settings';

const { database, dispose } = await createTestDatabase();
const repository = createSettingsRepository(database);

afterAll(dispose);

describe('ajustes', () => {
  it('começam no padrão e guardam a última mudança de cada usuário', async () => {
    expect(await repository.get(OWNER)).toEqual({ newCardsPerDay: 10 });

    await repository.save(OWNER, { newCardsPerDay: 5 });
    await repository.save(OWNER, { newCardsPerDay: 20 });

    expect(await repository.get(OWNER)).toEqual({ newCardsPerDay: 20 });
    expect(await repository.get(STRANGER)).toEqual({ newCardsPerDay: 10 });
  });
});
