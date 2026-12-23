import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Cria o usuário no D1 ou, se o e-mail já existir, atualiza só o nome.
// Uso: USER_EMAIL=... USER_NAME=... pnpm --filter @flashcards/web db:user:local (ou db:user:remote)

const target = process.argv[2];
const email = process.env.USER_EMAIL?.trim().toLowerCase();
const name = process.env.USER_NAME?.trim();

if ((target !== '--local' && target !== '--remote') || !email || !name) {
  console.error('Defina USER_EMAIL e USER_NAME e use db:user:local ou db:user:remote.');
  process.exit(1);
}

const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;
const sql = `INSERT INTO users (email, name) VALUES (${quote(email)}, ${quote(name)})
ON CONFLICT (email) DO UPDATE SET name = excluded.name;
`;

// O e-mail vai por um arquivo temporário, para não ficar dentro do repositório.
const folder = mkdtempSync(path.join(tmpdir(), 'flashcards-'));
const file = path.join(folder, 'user.sql');
writeFileSync(file, sql);
const { status } = spawnSync(
  'pnpm',
  ['exec', 'wrangler', 'd1', 'execute', 'DB', target, '--file', file],
  { stdio: 'inherit' },
);
rmSync(folder, { recursive: true });
process.exit(status ?? 1);
