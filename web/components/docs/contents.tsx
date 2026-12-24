'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { TOPICS } from '@/lib/docs';
import { cn } from '@/lib/utils';

function Links({ current, onPick }: { current: string; onPick?: () => void }) {
  return (
    <ul className="grid gap-0.5">
      {TOPICS.map(([id, title]) => (
        <li key={id}>
          <a
            href={`#${id}`} onClick={onPick} aria-current={current === id ? 'location' : undefined}
            className={cn('flex min-h-11 items-center rounded-sm px-3 font-bold transition-colors duration-150', current === id ? 'bg-lime' : 'hover:bg-[#ece5ff]')}
          >
            {title}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The list of topics: a column beside the text on wide screens, a menu above it on small ones. */
export function Contents() {
  const [current, setCurrent] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const topics = TOPICS.map(([id]) => document.getElementById(id)!);
    let frame = 0;
    const read = () => {
      frame = 0;
      // The last topic whose title has passed the upper third. At the very end, always the last one.
      const atEnd = topics.at(-1)!.getBoundingClientRect().bottom <= innerHeight;
      setCurrent(atEnd ? topics.at(-1)!.id : topics.findLast((t) => t.getBoundingClientRect().top < innerHeight / 3)?.id ?? '');
    };
    const later = () => { frame ||= requestAnimationFrame(read); };
    read();
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', later);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', later); removeEventListener('resize', later); };
  }, []);

  return (
    <>
      <nav aria-label="On this page" className="hidden lg:sticky lg:top-36 lg:block lg:max-h-[calc(100svh-10rem)] lg:self-start lg:overflow-y-auto"><Links current={current} /></nav>
      <nav aria-label="On this page" className="panel lg:hidden">
        <button type="button" aria-expanded={open} aria-controls="topics" onClick={() => setOpen(!open)} className="flex min-h-13 w-full items-center justify-between px-4 text-left font-extrabold">
          On this page<ChevronDown aria-hidden="true" className={cn('size-5 transition-transform duration-200', open && 'rotate-180')} />
        </button>
        <div id="topics" hidden={!open} className="border-t-2 p-2"><Links current={current} onPick={() => setOpen(false)} /></div>
      </nav>
    </>
  );
}
