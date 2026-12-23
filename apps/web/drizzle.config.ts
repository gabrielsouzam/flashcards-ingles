import { defineConfig } from 'drizzle-kit';

// Só gera o SQL. Quem aplica as migrações no D1 é o Wrangler (`migrations_dir` do wrangler.json).
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/worker/db/schema.ts',
  out: './src/worker/db/migrations',
});
