import { migrate } from 'drizzle-orm/d1/migrator';
import { getPlatformProxy } from 'wrangler';

import { createDb } from '../db/client';
import { users } from '../db/schema';

export const OWNER = 1;
export const STRANGER = 2;

/** D1 local de verdade, em memória, com dois usuários: transação e cascata não dá para simular. */
export async function createTestDatabase() {
  const platform = await getPlatformProxy<Env>({ persist: false, envFiles: [] });
  const db = createDb(platform.env.DB);
  await migrate(db, { migrationsFolder: './src/worker/db/migrations' });
  await db.insert(users).values([
    { id: OWNER, email: 'dono@local.test', name: 'Dono' },
    { id: STRANGER, email: 'outro@local.test', name: 'Outro' },
  ]);
  return { db, database: platform.env.DB, dispose: () => platform.dispose() };
}
