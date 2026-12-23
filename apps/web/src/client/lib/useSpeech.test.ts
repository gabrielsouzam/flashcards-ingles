import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSpeech } from './useSpeech';

class FakeUtterance {
  lang = '';
  rate = 1;
  onstart: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly text: string) {}
}

function setup(languages: string[]) {
  const synthesis = {
    getVoices: () => languages.map((lang) => ({ lang })),
    speak: vi.fn<(utterance: FakeUtterance) => void>(),
    cancel: vi.fn(),
  };
  vi.stubGlobal('speechSynthesis', synthesis);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  const hook = renderHook(() => useSpeech());
  const speak = (text: string) => {
    act(() => {
      hook.result.current.speak(text);
    });
    return synthesis.speak.mock.lastCall?.[0];
  };
  return { ...hook, synthesis, speak };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  // Antes de tirar a voz falsa: ao desmontar, o hook ainda a usa.
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useSpeech', () => {
  it.each([[['pt-BR', 'en_US']], [['en-GB']], [[]]])('fala com as vozes %j', (languages) => {
    const { result, speak } = setup(languages);
    const utterance = speak('spread');

    expect(utterance).toMatchObject({ text: 'spread', lang: 'en-US' });
    act(() => {
      utterance?.onstart?.();
      vi.runAllTimers();
    });
    expect(result.current.isUnavailable).toBe(false);
  });

  it('sem voz em inglês, avisa e não fala com sotaque de outra língua', () => {
    const { result, synthesis, speak } = setup(['pt-BR']);
    speak('spread');

    expect(result.current.isUnavailable).toBe(true);
    expect(synthesis.speak).not.toHaveBeenCalled();
  });

  it('avisa quando a fala falha ou nunca começa', () => {
    const { result, speak } = setup(['en-US']);
    const utterance = speak('spread');
    act(() => {
      utterance?.onerror?.();
    });
    expect(result.current.isUnavailable).toBe(true);

    speak('spread');
    expect(result.current.isUnavailable).toBe(false);
    act(() => {
      vi.runAllTimers();
    });
    expect(result.current.isUnavailable).toBe(true);
  });

  it('trocar de fala interrompe a anterior sem avisar erro', () => {
    const { result, synthesis, speak } = setup(['en-US']);
    const first = speak('spread');
    speak('The news spread.');
    act(() => {
      first?.onerror?.();
    });

    expect(synthesis.cancel).toHaveBeenCalledOnce();
    expect(result.current.isUnavailable).toBe(false);
  });

  it('para de falar ao sair da tela', () => {
    const { synthesis, speak, unmount } = setup(['en-US']);
    speak('spread');
    unmount();

    expect(synthesis.cancel).toHaveBeenCalledOnce();
  });
});
