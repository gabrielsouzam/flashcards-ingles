import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'wouter';

import { CopyPromptButton } from '../CopyPromptButton';

import { Brand } from './Brand';
import { Navigation } from './Navigation';

/** Moldura das telas: barra lateral no computador; cabeçalho e navegação embaixo no celular. */
export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  return (
    <div className="desktop:flex-row flex min-h-dvh flex-col">
      <header className="chrome desktop:hidden sticky top-0 z-10 flex items-center justify-between gap-3 py-2.5 pr-3 pl-4 text-lg">
        <Brand />
        <CopyPromptButton className="min-h-11 px-3.5 text-[15px] whitespace-nowrap" />
      </header>

      <div className="chrome desktop:flex sticky top-0 hidden h-dvh w-62 flex-none flex-col gap-7 overflow-y-auto px-4 pt-7 pb-5">
        <div className="max-w-40 px-3 text-[21px]">
          <Brand />
        </div>
        <Navigation
          label="Principal"
          className="flex flex-col gap-1"
          linkClassName="hover:bg-chrome-hover aria-[current=page]:bg-chrome-active min-h-12 gap-3 px-3"
        />
        <CopyPromptButton className="mt-auto" />
      </div>

      <main className="min-w-0 flex-1">{children}</main>

      <Navigation
        label="Principal, celular"
        className="border-border bg-surface desktop:hidden sticky bottom-0 z-10 grid grid-cols-3 border-t-[1.5px] px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]"
        linkClassName="text-fg-muted aria-[current=page]:bg-surface-hover aria-[current=page]:text-chrome min-h-14 flex-col justify-center gap-0.5 text-sm"
      />
    </div>
  );
}
