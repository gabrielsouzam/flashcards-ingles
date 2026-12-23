// Regras de React, hooks e acessibilidade. Aplique só aos arquivos de interface.
import { defineConfig } from 'eslint/config';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default defineConfig({
  extends: [
    react.configs.flat.recommended,
    react.configs.flat['jsx-runtime'],
    reactHooks.configs.flat.recommended,
    jsxA11y.flatConfigs.strict,
  ],
  languageOptions: { globals: globals.browser },
  settings: { react: { version: 'detect' } },
  rules: {
    // O preflight do Tailwind tira os marcadores, e o Safari/VoiceOver deixa de anunciar a lista.
    'jsx-a11y/no-redundant-roles': ['error', { nav: ['navigation'], ul: ['list'], ol: ['list'] }],
  },
});
