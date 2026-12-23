import { PATHS } from '@/lib/paths';

/** `icon` é o traçado de um SVG de 24 por 24. */
export const NAVIGATION_ITEMS = [
  { path: PATHS.today, label: 'Hoje', icon: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4' },
  { path: PATHS.words, label: 'Palavras', icon: 'M4 6h16M4 12h16M4 18h10' },
  { path: PATHS.import, label: 'Importar', icon: 'M12 4v11M7 10l5 5 5-5M4 20h16' },
];
