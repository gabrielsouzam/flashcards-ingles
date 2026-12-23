import type { ReactNode } from 'react';

type PageProps = { title: string; aside?: ReactNode; children: ReactNode };

export function Page({ title, aside, children }: PageProps) {
  return (
    <div className="desktop:px-10 desktop:pt-10 desktop:pb-14 mx-auto flex max-w-270 flex-col gap-6 px-4 pt-5 pb-7">
      <title>{`${title} · Flashcards de inglês`}</title>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="desktop:text-[34px] text-[28px] leading-tight font-extrabold">{title}</h1>
        {aside}
      </div>
      {children}
    </div>
  );
}
