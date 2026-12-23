import { eq } from 'drizzle-orm';

import { createDb } from '../client';
import { users } from '../schema';

export type User = { id: number; name: string };

export interface UserRepository {
  findById(id: number): Promise<User | null>;
  /** Recebe o e-mail em minúsculas. */
  findByEmail(email: string): Promise<User | null>;
}

const USER_COLUMNS = { id: users.id, name: users.name };

export function createUserRepository(database: D1Database): UserRepository {
  const db = createDb(database);
  return {
    async findById(id) {
      return (await db.select(USER_COLUMNS).from(users).where(eq(users.id, id)).get()) ?? null;
    },
    async findByEmail(email) {
      return (
        (await db.select(USER_COLUMNS).from(users).where(eq(users.email, email)).get()) ?? null
      );
    },
  };
}
