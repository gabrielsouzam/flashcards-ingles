import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { downloadFile } from '@/lib/download-file';

import { SettingsScreen } from './SettingsScreen';

vi.mock('@/lib/download-file');

const SETTINGS = { newCardsPerDay: 10 };
const BACKUP = {
  version: 1,
  exportedAt: '2026-12-23T15:00:00.000Z',
  settings: { newCardsPerDay: 25 },
  words: [],
  habitDays: [],
};

async function renderWith(...replies: Response[]) {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
  for (const reply of [Response.json(SETTINGS), ...replies]) fetchMock.mockResolvedValueOnce(reply);
  vi.stubGlobal('fetch', fetchMock);
  render(<SettingsScreen />);
  const limit = await screen.findByRole('spinbutton', { name: 'Limite por dia' });
  return { fetchMock, limit, user: userEvent.setup() };
}

const toFile = (content: string) =>
  new File([content], 'backup.json', { type: 'application/json' });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('SettingsScreen', () => {
  it('salva o limite de cartões novos', async () => {
    const { fetchMock, limit, user } = await renderWith(Response.json({ newCardsPerDay: 5 }));
    expect(limit).toHaveValue(10);
    await user.clear(limit);
    await user.type(limit, '5{Enter}');

    expect(await screen.findByText('Limite salvo.')).toBeInTheDocument();
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
      method: 'PUT',
      body: '{"newCardsPerDay":5}',
    });
  });

  it.each(['0', '101', '{Backspace}'])('recusa o limite "%s"', async (typed) => {
    const { fetchMock, limit, user } = await renderWith();
    await user.clear(limit);
    await user.type(limit, `${typed}{Enter}`);

    expect(limit).toHaveAccessibleDescription('Escolha um número de 1 a 100.');
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('baixa o backup com a data no nome', async () => {
    const { user } = await renderWith(Response.json(BACKUP));
    await user.click(screen.getByRole('button', { name: 'Exportar backup' }));

    expect(await screen.findByText(/^Backup com 0 palavras/)).toBeInTheDocument();
    expect(downloadFile).toHaveBeenCalledWith(
      'flashcards-backup-2026-12-23.json',
      JSON.stringify(BACKUP),
      'application/json',
    );
  });

  it('restaura o arquivo e mostra o limite que veio nele', async () => {
    const { user } = await renderWith(
      Response.json({ wordCount: 2 }, { status: 201 }),
      Response.json(BACKUP.settings),
    );
    await user.upload(screen.getByLabelText(/Restaurar/), toFile(JSON.stringify(BACKUP)));

    expect(await screen.findByText('2 palavras restauradas, com o progresso.')).toBeInTheDocument();
    expect(await screen.findByRole('spinbutton')).toHaveValue(25);
  });

  it('recusa um arquivo que não é backup, sem enviar', async () => {
    const { fetchMock, user } = await renderWith();
    await user.upload(screen.getByLabelText(/Restaurar/), toFile('palavra: spread'));

    expect(await screen.findByRole('alert')).toHaveTextContent('não é um backup');
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('se a resposta da restauração se perder, avisa que ela pode ter sido gravada', async () => {
    const { fetchMock, user } = await renderWith();
    fetchMock
      .mockRejectedValueOnce(new TypeError('failed'))
      .mockResolvedValueOnce(Response.json(BACKUP.settings));
    await user.upload(screen.getByLabelText(/Restaurar/), toFile(JSON.stringify(BACKUP)));

    expect(await screen.findByRole('alert')).toHaveTextContent('pode ter sido gravado');
    expect(await screen.findByRole('spinbutton')).toHaveValue(25);
  });
});
