'use client';

import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { LinkStrip } from '@/components/official-links';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const NAV = [['Try it', '#try-it'], ['How it works', '#how-it-works'], ['Safety', '#safety'], ['Support', '#support'], ['FAQ', '#faq'], ['Docs', `${base}/docs/`]];

export function Mark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8">
      <path d="M16 2 28 9v14l-12 7L4 23V9z" fill="var(--lime)" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M9 14q3 3.500 6 0M17 14q3 3.500 6 0" stroke="var(--ink)" strokeWidth="2.500" strokeLinecap="round" fill="none" />
      <path d="M14.500 20h3" stroke="var(--ink)" strokeWidth="2.500" strokeLinecap="round" />
    </svg>
  );
}

/** Section links point at the home page, so other pages pass home={false}. */
export function SiteHeader({ home = true }: { home?: boolean }) {
  const to = (href: string) => (home || !href.startsWith('#') ? href : `${base}/${href}`);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return (
    <header className={cn('on-dark sticky top-0 z-40 bg-foreground text-white', home && 'lg:bg-transparent')}>
      <div aria-hidden="true" className="progress absolute inset-x-0 top-0 z-10 h-1.5 bg-lime" />
      <LinkStrip />
      <div className="mx-auto flex h-18 max-w-[90rem] items-center justify-between gap-4 px-6 max-[23rem]:gap-2 max-[23rem]:px-3">
        <a href={home ? '#main' : `${base}/`} className="bar flex min-h-12 items-center gap-2.5 font-display text-lg max-[23rem]:gap-1.5 lg:px-4"><Mark />HEXANOVA</a>
        <nav
          id="site-nav"
          aria-label="Main"
          className={cn('bar lg:static lg:flex lg:flex-row lg:px-3', open ? 'max-lg:absolute! inset-x-0 top-full flex flex-col border-t-2 border-white/20 bg-foreground p-4 lg:bg-transparent lg:p-0' : 'hidden')}
        >
          {NAV.map(([label, href]) => (
            <a key={href} href={to(href)} aria-current={!home && href.endsWith('/docs/') ? 'page' : undefined} onClick={() => setOpen(false)} className={cn('navlink flex min-h-12 items-center px-4 font-extrabold', !home && href.endsWith('/docs/') && 'navlink--on')}>{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-4 max-[23rem]:gap-2">
          <Button asChild className="min-h-11 px-5 max-[23rem]:px-3"><a href={to('#install')}>Install</a></Button>
          <Button variant="outline" className="min-h-11 w-11 px-0 lg:hidden" aria-expanded={open} aria-controls="site-nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
