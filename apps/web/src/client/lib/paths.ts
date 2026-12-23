export const PATHS = {
  today: '/',
  words: '/palavras',
  import: '/importar',
  review: '/revisao',
  settings: '/ajustes',
} as const;

export const COPY_BLOCKED_PARAM = 'copia-bloqueada';

/** A tentativa muda a cada falha, para a tela selecionar o texto de novo. */
export function getCopyBlockedPath(attempt: number): string {
  return `${PATHS.import}?${COPY_BLOCKED_PARAM}=${String(attempt)}`;
}
