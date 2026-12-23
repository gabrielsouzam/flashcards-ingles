import { useCallback, useEffect, useRef, useState } from 'react';

const SPEECH_RATE = 0.9;
/** Sem voz instalada, alguns navegadores não falam nem avisam. */
const START_TIMEOUT_IN_MS = 4000;

/** A lista pode ainda não ter carregado; nesse caso, só a tentativa de falar responde. */
function lacksEnglishVoice(synthesis: SpeechSynthesis): boolean {
  const voices = synthesis.getVoices();
  return voices.length > 0 && !voices.some(({ lang }) => /^en\b/i.test(lang.replace('_', '-')));
}

/** Fala em inglês com a voz do aparelho. `isUnavailable` diz que a última tentativa falhou. */
export function useSpeech() {
  const [isUnavailable, setIsUnavailable] = useState(false);
  /** Guarda a fala atual: sem referência, o Chrome pode descartá-la antes do fim. */
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    if (current.current) window.speechSynthesis.cancel();
    current.current = null;
  }, []);

  useEffect(() => {
    // O navegador só começa a carregar as vozes depois do primeiro pedido.
    if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
    return stop;
  }, [stop]);

  function speak(text: string) {
    if (!('speechSynthesis' in window) || lacksEnglishVoice(window.speechSynthesis)) {
      setIsUnavailable(true);
      return;
    }
    stop();
    setIsUnavailable(false);

    const utterance = new SpeechSynthesisUtterance(text);
    // Só o idioma: a primeira voz da lista nem sempre é a que o aparelho usa de verdade.
    utterance.lang = 'en-US';
    utterance.rate = SPEECH_RATE;

    const fail = () => {
      // Uma fala trocada por outra também dispara erro.
      if (current.current === utterance) setIsUnavailable(true);
    };
    utterance.onstart = () => {
      if (current.current !== utterance) return;
      clearTimeout(timer.current);
      setIsUnavailable(false);
    };
    utterance.onerror = fail;

    current.current = utterance;
    timer.current = setTimeout(fail, START_TIMEOUT_IN_MS);
    window.speechSynthesis.speak(utterance);
  }

  return { speak, isUnavailable };
}
