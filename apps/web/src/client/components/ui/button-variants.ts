import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl px-5 font-bold disabled:cursor-default disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-on-primary not-disabled:hover:bg-fg',
        outline:
          'border-primary bg-surface text-primary not-disabled:hover:bg-surface-hover border-[1.5px]',
        danger:
          'border-danger bg-surface text-danger not-disabled:hover:bg-surface-hover border-[1.5px]',
        highlight: 'bg-highlight-recognize text-fg',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);
