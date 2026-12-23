import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildLessonPrompt } from '@flashcards/core';

import { AppShell } from './AppShell';

function renderShell() {
  render(<AppShell>conteúdo</AppShell>);
  return {
    navigation: within(screen.getByRole('navigation', { name: 'Principal' })),
    copyButton: screen.getAllByRole('button', { name: 'Copiar prompt' })[0] as HTMLElement,
  };
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('AppShell', () => {
  it('leva às três telas e marca a atual', async () => {
    const user = userEvent.setup();
    const { navigation } = renderShell();
    expect(navigation.getByRole('link', { name: 'Hoje' })).toHaveAttribute('aria-current', 'page');

    await user.click(navigation.getByRole('link', { name: 'Importar' }));

    expect(window.location.pathname).toBe('/importar');
    expect(navigation.getByRole('link', { name: 'Importar' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(navigation.getByRole('link', { name: 'Hoje' })).not.toHaveAttribute('aria-current');
  });

  it('copia o prompt e avisa', async () => {
    const user = userEvent.setup();
    const { copyButton } = renderShell();

    await user.click(copyButton);

    expect(await screen.findByRole('button', { name: 'Prompt copiado' })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(buildLessonPrompt());
  });

  it('com a cópia bloqueada, abre a tela Importar', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('bloqueado'));
    const { copyButton } = renderShell();

    await user.click(copyButton);

    await vi.waitFor(() => {
      expect(window.location.href).toContain('/importar?copia-bloqueada');
    });
  });
});
