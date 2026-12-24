import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ReviewSession } from '@flashcards/core';

import { TodayScreen } from './TodayScreen';

const SESSION: ReviewSession = {
  currentCard: {
    wordId: 1,
    kind: 'recognize',
    reps: 0,
    term: 'spread',
    translation: 'espalhar',
    sentence: 'The news *spread* fast.',
    sentenceTranslation: 'A notícia se espalhou.',
    note: '',
    intervals: { again: '1 min', hard: '6 min', good: '10 min', easy: '8 dias' },
  },
  newCount: 1,
  reviewCount: 2,
  newCardsPerDay: 10,
  nextReviewOn: '2026-12-24',
};
const EMPTY_SESSION: ReviewSession = { ...SESSION, currentCard: null, newCount: 0, reviewCount: 0 };

/** Respostas da revisão, em ordem. O hábito tem o próprio teste e responde sempre igual. */
function renderWith(...replies: Response[]) {
  const fetchMock = vi.fn((url: string) =>
    Promise.resolve(
      url === '/api/habito'
        ? Response.json({ today: '2026-12-23', days: [] })
        : (replies.shift() ?? Response.error()),
    ),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(<TodayScreen />);
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-23T15:00:00Z'), toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('TodayScreen', () => {
  it('mostra os cartões pendentes e leva à revisão', async () => {
    renderWith(Response.json(SESSION));

    expect(await screen.findByRole('heading', { name: '3 cartões para hoje' })).toBeInTheDocument();
    expect(screen.getByText('Quarta-feira, 23 de dezembro')).toBeInTheDocument();
    expect(
      screen.getByText('2 revisões e 1 novo. Limite de 10 novos por dia.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Começar revisão' })).toHaveAttribute(
      'href',
      '/revisao',
    );
  });

  it('não entrega a resposta de um cartão de produzir', async () => {
    const card = SESSION.currentCard && { ...SESSION.currentCard, kind: 'produce' };
    renderWith(Response.json({ ...SESSION, currentCard: card }));

    expect(await screen.findByText('lacuna')).toBeInTheDocument();
    expect(screen.queryByText('spread')).not.toBeInTheDocument();
  });

  it('com tudo respondido, diz quando é a próxima', async () => {
    renderWith(Response.json(EMPTY_SESSION));

    expect(await screen.findByRole('heading', { name: 'Tudo em dia' })).toBeInTheDocument();
    expect(screen.getByText(/A próxima revisão é amanhã\./)).toBeInTheDocument();
  });

  it('ao voltar à página no dia seguinte, atualiza a data e os cartões', async () => {
    renderWith(Response.json(EMPTY_SESSION), Response.json(SESSION));
    await screen.findByRole('heading', { name: 'Tudo em dia' });

    vi.setSystemTime(new Date('2026-12-24T11:00:00Z'));
    fireEvent(document, new Event('visibilitychange'));

    expect(await screen.findByRole('heading', { name: '3 cartões para hoje' })).toBeInTheDocument();
    expect(screen.getByText('Quinta-feira, 24 de dezembro')).toBeInTheDocument();
  });

  it('sem palavras, indica a importação', async () => {
    renderWith(Response.json({ ...EMPTY_SESSION, nextReviewOn: null }));

    expect(await screen.findByRole('heading', { name: 'Nenhum cartão ainda' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Importar palavras de uma aula' })).toHaveAttribute(
      'href',
      '/importar',
    );
  });

  it('mostra o erro da API e carrega ao tentar de novo', async () => {
    renderWith(
      Response.json({ message: 'Sem acesso.' }, { status: 403 }),
      Response.json(EMPTY_SESSION),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Sem acesso.');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText(/A próxima revisão/)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
