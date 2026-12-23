import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ReviewCard, ReviewSession } from '@flashcards/core';

import { ReviewScreen } from './ReviewScreen';

const RECOGNIZE_CARD: ReviewCard = {
  wordId: 1,
  kind: 'recognize',
  reps: 0,
  term: 'gathering',
  translation: 'confraternização',
  sentence: 'We have a *gathering* today.',
  sentenceTranslation: 'Temos uma confraternização hoje.',
  note: 'Vem de gather.',
  intervals: { again: '1 min', hard: '6 min', good: '10 min', easy: '8 dias' },
};
const PRODUCE_CARD: ReviewCard = {
  ...RECOGNIZE_CARD,
  wordId: 2,
  kind: 'produce',
  term: 'spread',
  translation: 'espalhar',
  sentence: 'The news *spread* fast.',
};

function makeSession(...cards: ReviewCard[]): ReviewSession {
  return {
    currentCard: cards[0] ?? null,
    newCount: cards.length,
    reviewCount: 0,
    newCardsPerDay: 10,
    nextReviewOn: '2026-12-24',
  };
}

/** Responde na ordem dada, uma resposta por chamada. */
function renderWith(...replies: (Response | Error)[]) {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
  for (const reply of replies) {
    if (reply instanceof Error) fetchMock.mockRejectedValueOnce(reply);
    else fetchMock.mockResolvedValueOnce(reply);
  }
  vi.stubGlobal('fetch', fetchMock);
  render(<ReviewScreen />);
  return { fetchMock, user: userEvent.setup() };
}

const answered = (reviewId: number, ...cards: ReviewCard[]) =>
  Response.json({ reviewId, session: makeSession(...cards) }, { status: 201 });

const rejected = (status: number, message: string) => Response.json({ message }, { status });

const findRating = (name: RegExp) => screen.findByRole('button', { name });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ReviewScreen', () => {
  it('faz uma revisão inteira só com o teclado', async () => {
    const { fetchMock, user } = renderWith(
      Response.json(makeSession(RECOGNIZE_CARD, PRODUCE_CARD)),
      answered(1, PRODUCE_CARD),
      answered(2),
    );

    expect(await screen.findByRole('button', { name: 'Mostrar resposta' })).toHaveFocus();
    expect(screen.queryByText('confraternização')).not.toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(await findRating(/Bom/)).toHaveFocus();
    expect(screen.getByText('confraternização')).toBeInTheDocument();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('textbox')).toHaveFocus();
    expect(screen.getByText('2 de 2')).toBeInTheDocument();
    await user.keyboard('spread{Enter}');
    expect(screen.getByText('Certo.')).toBeInTheDocument();
    await user.keyboard('4');

    expect(await screen.findByRole('heading', { name: 'Revisão de hoje concluída' })).toHaveFocus();
    const [first, second] = screen.getAllByRole('listitem');
    expect(first).toHaveTextContent('gathering entenderem 10 min');
    expect(second).toHaveTextContent('spread produzirem 8 dias');
    expect(JSON.parse(fetchMock.mock.calls[2]?.[1].body as string)).toEqual({
      wordId: 2,
      kind: 'produce',
      reps: 0,
      rating: 'easy',
    });
  });

  it('segurar Enter não dá a nota sozinho', async () => {
    renderWith(Response.json(makeSession(RECOGNIZE_CARD)));
    const button = await screen.findByRole('button', { name: 'Mostrar resposta' });

    expect(fireEvent.keyDown(button, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(button, { key: 'Enter', repeat: true })).toBe(false);
  });

  it('toque duplo em mostrar resposta não dá a nota', async () => {
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { fetchMock, user } = renderWith(Response.json(makeSession(RECOGNIZE_CARD)), answered(1));
    await user.click(await screen.findByRole('button', { name: 'Mostrar resposta' }));
    clock.mockReturnValue(1100);
    await user.click(await findRating(/Bom/));
    expect(fetchMock).toHaveBeenCalledOnce();

    clock.mockReturnValue(1400);
    await user.click(await findRating(/Bom/));
    expect(await screen.findByText('Revisão de hoje concluída')).toBeInTheDocument();
    clock.mockRestore();
  });

  it.each([
    ['spreed', /^Quase\. Você escreveu “spreed”/, /Difícil/],
    ['grow', /^Você escreveu “grow”/, /Errei/],
  ])('resposta "%s" mostra o texto digitado e sugere a nota', async (typed, verdict, rating) => {
    const { user } = renderWith(Response.json(makeSession(PRODUCE_CARD)));

    await user.type(await screen.findByRole('textbox'), `${typed}{Enter}`);

    expect(
      screen.getByText(
        (_text, element) => element?.tagName === 'P' && verdict.test(element.textContent),
      ),
    ).toBeInTheDocument();
    expect(await findRating(rating)).toHaveFocus();
  });

  it('em produzir, só oferece o áudio e a frase completa depois da resposta', async () => {
    const { user } = renderWith(Response.json(makeSession(PRODUCE_CARD)));
    await screen.findByRole('textbox');
    expect(screen.queryByRole('button', { name: /Ouvir/ })).not.toBeInTheDocument();

    await user.keyboard('{Enter}');
    expect(screen.getByText('Digite a resposta ou use Pular.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pular' }));

    expect(screen.getByText(/Você pulou este/)).toBeInTheDocument();
    expect(screen.getByText('spread')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Ouvir/ })).toHaveLength(2);
  });

  it('sem voz no aparelho, avisa e a revisão continua', async () => {
    const { user } = renderWith(Response.json(makeSession(RECOGNIZE_CARD)), answered(1));

    await user.click(await screen.findByRole('button', { name: 'Ouvir frase' }));
    expect(screen.getByText(/não liberou a voz em inglês/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mostrar resposta' }));
    await user.keyboard('3');
    expect(await screen.findByText('Revisão de hoje concluída')).toBeInTheDocument();
  });

  it('desfazer traz o cartão de volta, até na tela final', async () => {
    const { fetchMock, user } = renderWith(
      Response.json(makeSession(RECOGNIZE_CARD)),
      answered(31),
      Response.json(makeSession(RECOGNIZE_CARD)),
    );
    await user.click(await screen.findByRole('button', { name: 'Mostrar resposta' }));
    expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
    await user.keyboard('3');

    await user.click(await screen.findByRole('button', { name: 'Desfazer' }));

    expect(await screen.findByRole('button', { name: 'Mostrar resposta' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument();
    expect(fetchMock.mock.calls[2]?.[0]).toBe('/api/revisao/respostas/31');
    expect(fetchMock.mock.calls[2]?.[1].method).toBe('DELETE');
  });

  it('sem conexão, mantém o cartão aberto para tentar a nota de novo', async () => {
    const { user } = renderWith(
      Response.json(makeSession(RECOGNIZE_CARD)),
      new TypeError('failed'),
      answered(1),
    );
    await user.click(await screen.findByRole('button', { name: 'Mostrar resposta' }));
    await user.keyboard('3');

    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão');
    await user.keyboard('3');
    expect(await screen.findByText('Revisão de hoje concluída')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('cartão já respondido em outro lugar recarrega a fila', async () => {
    const { user } = renderWith(
      Response.json(makeSession(RECOGNIZE_CARD)),
      rejected(409, 'Este cartão já tinha sido respondido.'),
      Response.json(makeSession(PRODUCE_CARD)),
    );
    await user.click(await screen.findByRole('button', { name: 'Mostrar resposta' }));
    await user.keyboard('3');

    expect(await screen.findByRole('textbox')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('já tinha sido respondido');
  });

  it('desfazer funciona mesmo se a fila não recarregar', async () => {
    const { user } = renderWith(
      Response.json(makeSession(RECOGNIZE_CARD, PRODUCE_CARD)),
      answered(1, PRODUCE_CARD),
      rejected(409, 'Este cartão já tinha sido respondido.'),
      rejected(500, 'Erro inesperado no servidor.'),
      Response.json(makeSession(RECOGNIZE_CARD, PRODUCE_CARD)),
    );
    await user.click(await screen.findByRole('button', { name: 'Mostrar resposta' }));
    await user.keyboard('3');
    await user.click(await screen.findByRole('button', { name: 'Pular' }));
    await user.keyboard('1');
    await screen.findByRole('button', { name: 'Tentar de novo' });

    await user.click(screen.getByRole('button', { name: 'Desfazer' }));

    expect(await screen.findByRole('button', { name: 'Mostrar resposta' })).toBeInTheDocument();
  });

  it('um cartão errado aparece uma vez no resumo, com o último prazo', async () => {
    const { user } = renderWith(
      Response.json(makeSession(RECOGNIZE_CARD)),
      answered(1, { ...RECOGNIZE_CARD, reps: 1 }),
      answered(2),
    );
    await user.click(await screen.findByRole('button', { name: 'Mostrar resposta' }));
    await user.keyboard('1');
    await user.click(await screen.findByRole('button', { name: 'Mostrar resposta' }));
    await user.keyboard('4');

    const list = within(await screen.findByRole('list'));
    expect(list.getAllByRole('listitem')).toHaveLength(1);
    expect(list.getByText('em 8 dias')).toBeInTheDocument();
  });

  it('com a fila vazia, leva de volta para Hoje', async () => {
    renderWith(Response.json(makeSession()));

    expect(await screen.findByText('Nada para revisar agora')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para Hoje' })).toHaveAttribute('href', '/');
  });
});
