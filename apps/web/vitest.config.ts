import path from 'node:path';

import { defineConfig } from 'vitest/config';

// Separado do vite.config.ts para os testes não carregarem o plugin da Cloudflare.
export default defineConfig({
  test: {
    projects: [
      {
        resolve: {
          alias: { '@': path.resolve(import.meta.dirname, './src/client') },
        },
        test: {
          name: 'client',
          environment: 'jsdom',
          include: ['src/client/**/*.test.{ts,tsx}'],
          setupFiles: ['./src/client/test/setup.ts'],
        },
      },
      {
        test: {
          name: 'worker',
          environment: 'node',
          include: ['src/worker/**/*.test.ts', '*.test.ts'],
        },
      },
    ],
  },
});
