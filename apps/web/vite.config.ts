import path from 'node:path';

import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss(), cloudflare()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src/client') },
  },
  define: {
    // Libera o login por DEV_EMAIL só no servidor de desenvolvimento; todo build fixa `false`.
    // Não troque por import.meta.env.DEV: ele depende de NODE_ENV.
    __DEV_LOGIN__: JSON.stringify(command === 'serve'),
  },
}));
