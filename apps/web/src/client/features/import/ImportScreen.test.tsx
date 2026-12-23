import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Word } from '@flashcards/core';

import { ImportScreen } from './ImportScreen';

const LESSON = `aula: 2026-12-18
tema: Innovation

palavra: gathering
traducao: confraternização
frase: We have a family *gathering*.
frase_pt: Temos uma confraternização.

palavra: spread
traducao: espalhar-se
frase: The news *spread* quickly.
frase_pt: A notícia se espalhou.

palavra: relatives
traducao: parentes
frase: Many relatives came.
frase_pt: Muitos parentes vieram.

Bons estudos!`;

const KNOWN_WORD: Word = {
  id: 7,
  term: 'Spread',
  translation: 'pasta',
  sentence: 'A cheese *spread*.',
  sentenceTranslation: 'Uma pasta de queijo.',
  note: '',
  lessonDate: null,
  lessonTopic: '',
  recognizeDueAt: null,
  produceDueAt: null,
};

function setup({ importResponse = Response.json({ createdCount: 1, updatedCount: 1 }) } = {}) {
  const fetchMock = vi.fn<(path: string, init: RequestInit) => Promise<Response>>((path) =>
    Promise.resolve(path === '/api/palavras' ? Response.json([KNOWN_WORD]) : importResponse),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(<ImportScreen />);

  const getImportedIds = () => {
    const init = fetchMock.mock.calls.find(([path]) => path === '/api/palavras/importar')?.[1];
    const { words } = JSON.parse(init?.body as string) as {
      words: { term: string; existingWordId: number | null }[];
    };
    return words.map(({ term, existingWordId }) => [term, existingWordId]);
  };
  return { user: userEvent.setup(), fetchMock, getImportedIds };
}

async function openPreview(user: ReturnType<typeof userEvent.setup>, text = LESSON) {
  await user.click(screen.getByLabelText('Ou colar o texto'));
  await user.paste(text);
  await user.click(screen.getByRole('button', { name: 'Ver prévia' }));
}

beforeEach(() => {
  window.history.replaceState(null, '', '/importar');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ImportScreen', () => {
  it('a prévia separa novas, repetidas, com erro e linhas ignoradas', async () => {
    const { user } = setup();
    await openPreview(user);

    expect(
      await screen.findByRole('heading', { name: 'Prévia: 1 nova, 1 repetida, 1 com erro' }),
    ).toHaveFocus();
    expect(screen.getByText('Nova')).toBeInTheDocument();
    expect(screen.getByText('Você já tem esta palavra')).toBeInTheDocument();
    expect(screen.getByText(/Bloco da linha 14: a frase precisa/)).toBeInTheDocument();
    expect(screen.getByText('Linha 19: Bons estudos!')).toBeInTheDocument();
  });

  it('importa atualizando a repetida e mostra o resultado', async () => {
    const { user, getImportedIds } = setup();
    await openPreview(user);
    await user.click(await screen.findByRole('button', { name: 'Importar 2 palavras' }));

    const message = '1 palavra criada e 1 palavra atualizada. Seu progresso foi mantido.';
    expect((await screen.findByText(message)).parentElement).toHaveFocus();
    expect(getImportedIds()).toEqual([
      ['gathering', null],
      ['spread', 7],
    ]);
    expect(screen.getByLabelText('Ou colar o texto')).toHaveValue('');
  });

  it('permite criar outro sentido para a repetida', async () => {
    const { user, getImportedIds } = setup();
    await openPreview(user);

    const choice = within(await screen.findByRole('group', { name: 'Palavra repetida: spread' }));
    await user.click(choice.getByRole('button', { name: 'Criar outro sentido' }));
    expect(choice.getByRole('button', { name: 'Criar outro sentido' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Importar 2 palavras' }));

    await screen.findByRole('link', { name: 'Ver palavras' });
    expect(getImportedIds()).toContainEqual(['spread', null]);
  });

  it('abre a prévia ao escolher um arquivo, inclusive na codificação antiga do Windows', async () => {
    const { user } = setup();
    const bytes = Uint8Array.from(LESSON, (letter) => letter.charCodeAt(0));
    await user.upload(
      screen.getByLabelText('Escolher arquivo'),
      new File([bytes], 'aula.txt', { type: 'text/plain' }),
    );

    expect(await screen.findByText('confraternização')).toBeInTheDocument();
  });

  it('mudar o texto descarta a prévia', async () => {
    const { user } = setup();
    await openPreview(user);
    await screen.findByRole('button', { name: 'Importar 2 palavras' });
    await user.type(screen.getByLabelText('Ou colar o texto'), 'x');

    expect(screen.queryByRole('button', { name: /^Importar/ })).not.toBeInTheDocument();
  });

  it('mostra o que será substituído ao atualizar', async () => {
    const { user } = setup();
    await openPreview(user);

    const choice = await screen.findByRole('group', { name: 'Palavra repetida: spread' });
    expect(within(choice).getByRole('button', { name: 'Atualizar “pasta”' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText(/A cheese/)).toBeInTheDocument();
  });

  it('trava o formulário e a prévia durante o envio', async () => {
    const { user, fetchMock } = setup();
    await openPreview(user);
    await screen.findByRole('button', { name: 'Importar 2 palavras' });
    fetchMock.mockReturnValueOnce(new Promise(() => undefined));
    await user.click(screen.getByRole('button', { name: 'Importar 2 palavras' }));

    expect(screen.getByRole('button', { name: 'Importando…' })).toBeDisabled();
    expect(screen.getByLabelText('Ou colar o texto')).toBeDisabled();
    expect(screen.getByLabelText('Escolher arquivo')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Criar outro sentido' })).toBeDisabled();
  });

  it('se a conexão cair no envio, descarta a prévia para não importar em dobro', async () => {
    const { user, fetchMock } = setup();
    await openPreview(user);
    await screen.findByRole('button', { name: 'Importar 2 palavras' });
    fetchMock.mockRejectedValueOnce(new TypeError('failed'));
    await user.click(screen.getByRole('button', { name: 'Importar 2 palavras' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Abra a prévia de novo');
    expect(screen.queryByRole('button', { name: /^Importar/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Ou colar o texto')).toHaveValue(LESSON);
  });

  it('se a API recusar a importação, mantém a prévia para tentar de novo', async () => {
    const { user } = setup({
      importResponse: Response.json({ message: 'Erro inesperado no servidor.' }, { status: 500 }),
    });
    await openPreview(user);
    await user.click(await screen.findByRole('button', { name: 'Importar 2 palavras' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro inesperado no servidor.');
    expect(screen.getByRole('button', { name: 'Importar 2 palavras' })).toBeEnabled();
  });

  it('pede o texto antes da prévia', async () => {
    const { user, fetchMock } = setup();
    await user.click(screen.getByRole('button', { name: 'Ver prévia' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Cole o texto ou escolha um arquivo');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('avisa quando o texto não tem palavras', async () => {
    const { user } = setup();
    await openPreview(user, 'oi');

    expect(
      await screen.findByRole('heading', { name: 'Nenhuma palavra encontrada no texto' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Importar/ })).not.toBeInTheDocument();
  });

  it('com a cópia bloqueada, seleciona o texto do prompt a cada tentativa', async () => {
    const { user } = setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('bloqueado'));
    const copyButton = screen.getByRole('button', { name: 'Copiar prompt' });

    await user.click(copyButton);
    await vi.waitFor(() => {
      expect(screen.getByLabelText('Texto do prompt')).toHaveFocus();
    });
    await user.click(copyButton);
    await vi.waitFor(() => {
      expect(screen.getByLabelText('Texto do prompt')).toHaveFocus();
    });

    expect(screen.getByLabelText('Texto do prompt')).toHaveFocus();
    expect(screen.getByRole('alert')).toHaveTextContent('O navegador bloqueou a cópia.');
  });
});
