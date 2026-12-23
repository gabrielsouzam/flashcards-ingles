// Regras de camadas (docs/ARQUITETURA.md), verificadas pelo lint.
import { defineConfig } from 'eslint/config';

import base from '@flashcards/config/eslint/base';
import react from '@flashcards/config/eslint/react';

// Ao criar uma feature, inclua o nome aqui (eslint.config.test.ts avisa se faltar).
export const FEATURES = ['today', 'review', 'import', 'words', 'settings'];

const featureZones = FEATURES.map((feature) => ({
  target: `./src/client/features/${feature}`,
  from: './src/client/features',
  except: [`./${feature}`],
  message:
    'Uma feature não importa de outra. Mova a peça para components (interface) ou @flashcards/core (regra).',
}));

const layerZones = [
  {
    target: ['./src/client/!(features)/**', './src/client/*.*'],
    from: './src/client/features',
    except: FEATURES.map((feature) => `./${feature}/index.ts`),
    message: 'De fora da feature, importe só a API pública (@/features/<nome>).',
  },
  {
    target: './src/client/components',
    from: './src/client/features',
    message: 'components não conhece features. Receba o dado por props.',
  },
  {
    target: './src/client/lib',
    from: ['./src/client/features', './src/client/components'],
    message: 'lib não importa de features nem de components.',
  },
  {
    target: './src/client',
    from: './src/worker',
    message: 'O client fala com o worker só por HTTP. Contratos ficam em @flashcards/core.',
  },
  {
    target: './src/worker',
    from: './src/client',
    message: 'O worker não importa do client. Código comum fica em @flashcards/core.',
  },
  {
    target: './src/worker/routes',
    from: './src/worker/db',
    except: ['./repositories'],
    message: 'Rotas acessam o banco só pelos repositórios (src/worker/db/repositories).',
  },
];

export default defineConfig(
  base,
  { files: ['src/client/**/*.{ts,tsx}'], extends: [react] },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'import-x/no-restricted-paths': [
        'error',
        { basePath: import.meta.dirname, zones: [...featureZones, ...layerZones] },
      ],
    },
  },
);
