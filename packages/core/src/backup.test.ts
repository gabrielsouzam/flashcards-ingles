import { describe, expect, it } from 'vitest';

import { parseBackup } from './backup';

const BACKUP = {
  version: 1,
  exportedAt: '2026-12-23T15:00:00.000Z',
  settings: { newCardsPerDay: 10 },
  words: [],
  habitDays: [],
};

describe('parseBackup', () => {
  it('lê um backup', () => {
    expect(parseBackup(JSON.stringify(BACKUP))).toEqual(BACKUP);
  });

  it.each([
    ['um texto qualquer', 'palavra: spread'],
    ['outro JSON', '{"a":1}'],
    ['uma versão desconhecida', JSON.stringify({ ...BACKUP, version: 2 })],
  ])('recusa %s', (_case, text) => {
    expect(parseBackup(text)).toBeNull();
  });
});
