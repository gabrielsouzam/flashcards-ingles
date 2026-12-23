// O plugin vai como objeto: assim é resolvido a partir deste pacote, e não de quem usa a config.
import * as tailwind from 'prettier-plugin-tailwindcss';

/** @type {import('prettier').Config & import('prettier-plugin-tailwindcss').PluginOptions} */
const config = {
  singleQuote: true,
  trailingComma: 'all',
  printWidth: 100,
  plugins: [tailwind],
  tailwindFunctions: ['cn', 'cva'],
};

export default config;
