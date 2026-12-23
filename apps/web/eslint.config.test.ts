import { readdirSync } from 'node:fs';
import path from 'node:path';

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import { FEATURES } from './eslint.config.js';

const RULE = 'import-x/no-restricted-paths';

const eslint = new ESLint({
  cwd: import.meta.dirname,
  ruleFilter: ({ ruleId }) => ruleId === RULE,
  // Os arquivos de exemplo não existem no disco, então o lint tipado fica de fora.
  overrideConfig: { languageOptions: { parserOptions: { projectService: false, project: null } } },
});

async function lintImport(file: string, source: string): Promise<string[]> {
  const [result] = await eslint.lintText(`import { x } from '${source}';\nexport { x };\n`, {
    filePath: path.join(import.meta.dirname, 'src', file),
  });
  return (result?.messages ?? []).map(({ message }) => message);
}

describe('regras de camadas', () => {
  it.each([
    ['client/features/words/Example.tsx', '@/features/today', 'Uma feature não importa de outra'],
    ['client/App.tsx', '@/features/today/TodayScreen', 'importe só a API pública'],
    ['client/components/Example.tsx', '@/features/today', 'components não conhece features'],
    ['client/lib/example.ts', '@/components/ui/Button', 'lib não importa de features'],
    ['client/lib/example.ts', '../../worker/app', 'só por HTTP'],
    ['worker/example.ts', '../client/lib/cn', 'O worker não importa do client'],
    ['worker/routes/example.ts', '../db/schema', 'só pelos repositórios'],
  ])(
    '%s não importa %s',
    async (file, source, message) => {
      expect((await lintImport(file, source)).join('\n')).toContain(message);
    },
    60_000,
  );

  it.each([
    ['client/App.tsx', '@/features/today'],
    ['client/features/today/Example.tsx', '@/components/ui/Button'],
    ['worker/routes/example.ts', '../db/repositories/users'],
  ])(
    '%s pode importar %s',
    async (file, source) => {
      expect(await lintImport(file, source)).toEqual([]);
    },
    60_000,
  );

  it('toda pasta de features está na lista FEATURES', () => {
    const folders = readdirSync(path.join(import.meta.dirname, 'src/client/features'));
    expect(FEATURES).toEqual(expect.arrayContaining(folders));
  });
});
