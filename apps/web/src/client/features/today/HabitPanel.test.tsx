import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { HabitDay } from '@flashcards/core';

import { HabitPanel } from './HabitPanel';

const MONDAY: HabitDay = { date: '2026-12-21', kind: 'video', source: '' };
const TODAY: HabitDay = { date: '2026-12-23', kind: 'video', source: '' };

const week = (...days: HabitDay[]) => Response.json({ today: '2026-12-23', days });

async function renderWith(...replies: (Response | Error)[]) {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
  for (const reply of replies) {
    if (reply instanceof Error) fetchMock.mockRejectedValueOnce(reply);
    else fetchMock.mockResolvedValueOnce(reply);
  }
  vi.stubGlobal('fetch', fetchMock);
  render(<HabitPanel />);
  const checkbox = await screen.findByRole('checkbox', { name: 'Consumi inglês hoje' });
  return { fetchMock, checkbox, user: userEvent.setup() };
}

const getBody = (call: [string, RequestInit] | undefined) =>
  JSON.parse(call?.[1].body as string) as unknown;

beforeEach(() => {
  vi.useFakeTimers({
    now: new Date('2026-12-23T15:00:00Z'),
    toFake: ['Date', 'setInterval', 'clearInterval'],
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('HabitPanel', () => {
  it('mostra a semana e os dias cumpridos', async () => {
    const { checkbox } = await renderWith(week(MONDAY));

    expect(checkbox).not.toBeChecked();
    expect(screen.getByText('1 dia cumprido nesta semana')).toBeInTheDocument();
    const days = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(days).toHaveLength(7);
    expect(days[0]).toBe('Seg21✓, cumprido');
    expect(days[1]).toBe('Ter22, não cumprido');
    expect(days[2]).toBe('Qua23, ainda não');
  });

  it('marcar hoje grava e abre o tipo e o título', async () => {
    const { fetchMock, checkbox, user } = await renderWith(week(), week(TODAY));
    await user.click(checkbox);

    expect(await screen.findByRole('button', { name: 'Vídeo', pressed: true })).toBeInTheDocument();
    expect(checkbox).toBeChecked();
    expect(screen.getByText('1 dia cumprido nesta semana')).toBeInTheDocument();
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/habito/2026-12-23');
    expect(getBody(fetchMock.mock.calls[1])).toEqual({ kind: 'video', source: '' });
  });

  it('troca o tipo e salva o título', async () => {
    const podcast: HabitDay = { ...TODAY, kind: 'podcast' };
    const { fetchMock, user } = await renderWith(
      week(TODAY),
      week(podcast),
      week({ ...podcast, source: 'Luke' }),
    );
    await user.click(screen.getByRole('button', { name: 'Podcast' }));
    expect(
      await screen.findByRole('button', { name: 'Podcast', pressed: true }),
    ).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: /Título ou link/ }), 'Luke{Enter}');

    expect(await screen.findByText('Salvo.')).toBeInTheDocument();
    expect(getBody(fetchMock.mock.calls[2])).toEqual({ kind: 'podcast', source: 'Luke' });
  });

  it('desmarcar sem querer não perde o título', async () => {
    const day: HabitDay = { ...TODAY, kind: 'podcast', source: 'Luke' };
    const { fetchMock, checkbox, user } = await renderWith(week(day), week(), week(day));
    await user.click(checkbox);
    await screen.findByText(/O lembrete fica aqui/);
    expect(fetchMock.mock.calls[1]?.[1].method).toBe('DELETE');
    await user.click(checkbox);

    expect(await screen.findByRole('textbox')).toHaveValue('Luke');
    expect(getBody(fetchMock.mock.calls[2])).toEqual({ kind: 'podcast', source: 'Luke' });
  });

  it('se não gravar, desfaz a marca e avisa', async () => {
    const { checkbox, user } = await renderWith(
      week(),
      Response.json({ message: 'Erro inesperado no servidor.' }, { status: 500 }),
    );
    await user.click(checkbox);

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro inesperado');
    expect(checkbox).not.toBeChecked();
  });

  it('à meia-noite, o checkbox zera e a semana continua', async () => {
    const { checkbox } = await renderWith(
      week(TODAY),
      Response.json({ today: '2026-12-24', days: [TODAY] }),
    );
    expect(checkbox).toBeChecked();
    vi.setSystemTime(new Date('2026-12-24T03:00:00Z'));
    act(() => {
      vi.advanceTimersByTime(30_000);
    });

    expect(await screen.findByText(/O lembrete fica aqui/)).toBeInTheDocument();
    expect(checkbox).not.toBeChecked();
    expect(screen.getByText('1 dia cumprido nesta semana')).toBeInTheDocument();
  });

  it('com o relógio do aparelho adiantado, insiste até o servidor virar o dia', async () => {
    const { checkbox } = await renderWith(
      week(TODAY),
      week(TODAY),
      Response.json({ today: '2026-12-24', days: [TODAY] }),
    );
    vi.setSystemTime(new Date('2026-12-24T03:00:00Z'));
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(checkbox).toBeChecked();
    await act(() => vi.advanceTimersByTimeAsync(30_000));

    await vi.waitFor(() => {
      expect(checkbox).not.toBeChecked();
    });
  });

  it.each([
    ['com a busca certa', week(TODAY)],
    ['sem conexão', new TypeError('failed')],
  ])('voltar à página %s não apaga o que estava sendo digitado', async (_case, reply) => {
    const { fetchMock, user } = await renderWith(week(TODAY), reply);
    await user.type(screen.getByRole('textbox'), 'https://');
    fireEvent(document, new Event('visibilitychange'));
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    await act(() => Promise.resolve());

    expect(screen.getByRole('textbox')).toHaveValue('https://');
  });

  it('sem nada digitado, mostra o título salvo em outro aparelho', async () => {
    await renderWith(week(TODAY), week({ ...TODAY, source: 'Luke' }));
    fireEvent(document, new Event('visibilitychange'));

    expect(await screen.findByDisplayValue('Luke')).toBeInTheDocument();
  });

  it('desmarcar ou trocar o tipo não perde o título ainda não salvo', async () => {
    const podcast: HabitDay = { ...TODAY, kind: 'podcast' };
    const { fetchMock, checkbox, user } = await renderWith(
      week(TODAY),
      week(podcast),
      week(),
      week({ ...podcast, source: 'Luke' }),
    );
    await user.type(screen.getByRole('textbox'), 'Luke');
    await user.click(screen.getByRole('button', { name: 'Podcast' }));
    await screen.findByRole('button', { name: 'Podcast', pressed: true });
    expect(getBody(fetchMock.mock.calls[1])).toEqual({ kind: 'podcast', source: '' });
    expect(screen.getByRole('textbox')).toHaveValue('Luke');

    await user.click(checkbox);
    await screen.findByText(/O lembrete fica aqui/);
    await user.click(checkbox);

    expect(await screen.findByRole('textbox')).toHaveValue('Luke');
    expect(getBody(fetchMock.mock.calls[3])).toEqual({ kind: 'podcast', source: 'Luke' });
  });

  it('título longo demais mostra o erro no campo e não envia', async () => {
    const { fetchMock, user } = await renderWith(week(TODAY));
    const source = screen.getByRole('textbox');
    fireEvent.change(source, { target: { value: 'a'.repeat(501) } });
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(source).toHaveFocus();
    expect(source).toHaveAccessibleDescription(/até 500 caracteres/);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
