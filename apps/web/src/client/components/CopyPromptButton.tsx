import { usePromptCopy } from '@/lib/usePromptCopy';

import { Button } from './ui/Button';

export function CopyPromptButton({ className }: { className?: string }) {
  const { isCopied, copyPrompt } = usePromptCopy();

  return (
    <>
      <Button variant="highlight" className={className} onClick={() => void copyPrompt()}>
        {isCopied ? 'Prompt copiado' : 'Copiar prompt'}
      </Button>
      {/* Fora do botão: dentro dele, o leitor de tela pode não anunciar a mudança. */}
      <span role="status" className="sr-only">
        {isCopied && 'Prompt copiado'}
      </span>
    </>
  );
}
