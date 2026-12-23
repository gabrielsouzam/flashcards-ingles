import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WordsScreen } from './WordsScreen';

const WORD = {
  id: 1,
  term: 'spread',
  translation: 'espalhar-se',
  sentence: 'The news *spread*.',
  sentenceTranslation: 'A notícia se espalhou.',
  note: '',
  lessonDate: '2026-12-18',
  lessonTopic: 'Innovation',
  recognizeDueAt: null,
  produceDueAt: null,
};

function renderWith(words: unknown[]) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(words)));
  render(<WordsScreen />);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('WordsScreen', () => {
  it('lista as palavras com a aula', async () => {
    renderWith([WORD]);

    const item = await screen.findByRole('listitem');
    expect(item).toHaveTextContent('spread');
    expect(item).toHaveTextContent('Aula de 18/12, Innovation');
  });

  it('sem palavras, indica a importação', async () => {
    renderWith([]);

    expect(await screen.findByRole('link', { name: 'Importe uma aula' })).toHaveAttribute(
      'href',
      '/importar',
    );
  });
});
