import { builtinModules } from 'node:module';

import { defineConfig } from 'eslint/config';

import base from '@flashcards/config/eslint/base';

const PURITY_MESSAGE =
  'packages/core é TypeScript puro: sem React, Hono, Node, navegador ou banco. Receba o dado por parâmetro.';
const PLATFORM_GLOBALS = ['window', 'document', 'localStorage', 'navigator', 'process', 'fetch'];

export default defineConfig(base, {
  files: ['src/**/*.ts'],
  ignores: ['src/**/*.test.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: ['react', 'react-dom', 'hono', 'drizzle-orm', ...builtinModules].map((name) => ({
          name,
          message: PURITY_MESSAGE,
        })),
        patterns: [
          {
            group: ['react/*', 'react-dom/*', 'hono/*', 'drizzle-orm/*', 'node:*', '**/apps/**'],
            message: PURITY_MESSAGE,
          },
        ],
      },
    ],
    'no-restricted-globals': [
      'error',
      ...PLATFORM_GLOBALS.map((name) => ({ name, message: PURITY_MESSAGE })),
    ],
  },
});
