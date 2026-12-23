import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Word } from '@flashcards/core';

import { WordsScreen } from './WordsScreen';

const SPREAD: Word = {
  id: 1,
  term: 'spread',
  translation: 'espalhar-se',
  sentence: 'The news *spread*.',
  sentenceTranslation: 'A notícia se espalhou.',
  note: '',
  lessonDate: '2026-12-18',
  lessonTopic: 'Innovation',
  recognizeDueAt: '2026-12-24T15:00:00.000Z',
  produceDueAt: null,
};
const GATHERING: Word = { ...SPREAD, id: 2, term: 'gathering', translation: 'reunião' };

function renderWith(...replies: Response[]) {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
  for (const reply of replies) fetchMock.mockResolvedValueOnce(reply);
  vi.stubGlobal('fetch', fetchMock);
  render(<WordsScreen />);
  return { fetchMock, user: userEvent.setup() };
}

const getTerms = () => screen.getAllByRole('listitem').map((item) => item.textContent);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-23T15:00:00Z'), toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('WordsScreen', () => {
  it('lista as palavras com a aula e o prazo de cada cartão', async () => {
    renderWith(Response.json([SPREAD]));

    const item = await screen.findByRole('listitem');
    expect(item).toHaveTextContent('spread');
    expect(item).toHaveTextContent('Aula de 18/12, Innovation');
    expect(item).toHaveTextContent('Entenderamanhã');
    expect(item).toHaveTextContent('ProduzirNovo');
  });

  it('sem palavras, indica a importação', async () => {
    renderWith(Response.json([]));

    expect(await screen.findByRole('link', { name: 'Importe uma aula' })).toHaveAttribute(
      'href',
      '/importar',
    );
  });

  it('busca pela tradução, sem exigir acento', async () => {
    const { user } = renderWith(Response.json([SPREAD, GATHERING]));
    const search = await screen.findByRole('searchbox');

    await user.type(search, 'reuniao');
    expect(getTerms()).toEqual([expect.stringContaining('gathering')]);

    await user.type(search, 'x');
    expect(screen.getByText(/Nenhuma palavra encontrada/)).toBeInTheDocument();
  });

  it('salva a edição e volta o foco ao botão', async () => {
    const saved = { ...SPREAD, translation: 'espalhar' };
    const { fetchMock, user } = renderWith(Response.json([SPREAD]), Response.json(saved));
    await user.click(await screen.findByRole('button', { name: 'Editar spread' }));
    const translation = screen.getByRole('textbox', { name: 'Tradução' });
    await user.clear(translation);
    await user.type(translation, 'espalhar{Enter}');

    expect(await screen.findByText('Alterações salvas.')).toBeInTheDocument();
    expect(screen.getByText('espalhar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar spread' })).toHaveFocus();
    expect(fetchMock.mock.calls[1]).toEqual([
      '/api/palavras/1',
      expect.objectContaining({ method: 'PUT' }),
    ]);
  });

  it('mostra o erro no campo e não envia', async () => {
    const { fetchMock, user } = renderWith(Response.json([SPREAD]));
    await user.click(await screen.findByRole('button', { name: 'Editar spread' }));
    const sentence = screen.getByRole('textbox', { name: /^Frase, com o trecho/ });
    await user.clear(sentence);
    await user.type(sentence, 'The news spread.{Enter}');

    expect(sentence).toHaveFocus();
    expect(sentence).toBeInvalid();
    expect(sentence).toHaveAccessibleDescription(/exatamente um trecho/);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('com erro da API, mantém o que foi digitado', async () => {
    const { user } = renderWith(
      Response.json([SPREAD]),
      Response.json({ message: 'Palavra não encontrada.' }, { status: 404 }),
    );
    await user.click(await screen.findByRole('button', { name: 'Editar spread' }));
    await user.type(screen.getByRole('textbox', { name: 'Tradução' }), ' muito{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent('Palavra não encontrada.');
    expect(screen.getByRole('textbox', { name: 'Tradução' })).toHaveValue('espalhar-se muito');
  });

  it('só exclui depois de confirmar', async () => {
    const { fetchMock, user } = renderWith(
      Response.json([SPREAD, GATHERING]),
      new Response(null, { status: 204 }),
    );
    await user.click(await screen.findByRole('button', { name: 'Editar spread' }));
    await user.click(screen.getByRole('button', { name: 'Excluir palavra' }));

    const confirmation = within(screen.getByRole('group', { name: 'Confirmar exclusão' }));
    expect(confirmation.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
    expect(fetchMock).toHaveBeenCalledOnce();
    await user.click(confirmation.getByRole('button', { name: 'Sim, excluir' }));

    expect(await screen.findByText('“spread” foi excluída.')).toHaveFocus();
    expect(getTerms()).toEqual([expect.stringContaining('gathering')]);
    expect(fetchMock.mock.calls[1]).toEqual([
      '/api/palavras/1',
      expect.objectContaining({ method: 'DELETE' }),
    ]);
  });

  it('cancelar a exclusão volta o foco ao botão', async () => {
    const { user } = renderWith(Response.json([SPREAD]));
    await user.click(await screen.findByRole('button', { name: 'Editar spread' }));
    await user.click(screen.getByRole('button', { name: 'Excluir palavra' }));
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: 'Excluir palavra' })).toHaveFocus();
  });

  it('durante a gravação, não deixa fechar nem trocar de palavra', async () => {
    const { fetchMock, user } = renderWith(Response.json([SPREAD, GATHERING]));
    let reply: (response: Response) => void = () => undefined;
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        reply = resolve;
      }),
    );
    await user.click(await screen.findByRole('button', { name: 'Editar spread' }));
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    await user.click(screen.getByRole('button', { name: 'Editar gathering' }));

    expect(screen.getByRole('textbox', { name: 'Palavra' })).toHaveValue('spread');
    reply(Response.json({ message: 'Não gravou.' }, { status: 500 }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não gravou.');
  });

  it('a busca não descarta uma edição aberta', async () => {
    const { user } = renderWith(Response.json([SPREAD, GATHERING]));
    await user.click(await screen.findByRole('button', { name: 'Editar spread' }));
    await user.type(screen.getByRole('textbox', { name: 'Tradução' }), ' muito');
    await user.type(screen.getByRole('searchbox'), 'gath');

    expect(screen.getByRole('textbox', { name: 'Tradução' })).toHaveValue('espalhar-se muito');
  });
});
