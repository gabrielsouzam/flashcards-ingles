import { Link, useLocation } from 'wouter';

import { cn } from '@/lib/cn';

import { NAVIGATION_ITEMS } from './navigation-items';

type NavigationProps = { label: string; className: string; linkClassName: string };

export function Navigation({ label, className, linkClassName }: NavigationProps) {
  const [location] = useLocation();

  return (
    <nav aria-label={label} className={className}>
      {NAVIGATION_ITEMS.map(({ path, label: itemLabel, icon }) => (
        <Link
          key={path}
          href={path}
          aria-current={location === path ? 'page' : undefined}
          className={cn('flex items-center rounded-xl font-bold', linkClassName)}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5.5 fill-none stroke-current stroke-2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={icon} />
          </svg>
          {itemLabel}
        </Link>
      ))}
    </nav>
  );
}
