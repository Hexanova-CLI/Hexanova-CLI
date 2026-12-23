'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Pause, Play } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { InstallCommand } from '@/components/install-command';
import { Art, Motes, Slash } from '@/components/paper';
import { RepoLink } from '@/components/repo-link';
import { Button } from '@/components/ui/button';
import { damp } from '@/lib/scene';
import { useScene } from '@/lib/use-scene';

const LINES = ['> migrate the tests to vitest', 'reading package.json', 'editing vitest.config.ts', 'editing test/setup.ts', 'running npm test'];

/** The opening shot: painted layers that slide apart with the pointer and the scroll. */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const nova = useRef<HTMLDivElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const s = useRef({ px: 0, py: 0, x: 0, y: 0, scroll: 0 }).current;
  const [still, setStill] = useState(false);
  const [line, setLine] = useState(0);
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();

  const wake = useScene(root, (dt) => {
    s.x = damp(s.x, s.px, dt, 260);
    s.y = damp(s.y, s.py, dt, 260);
    const down = damp(s.scroll, window.scrollY, dt, 70);
    s.scroll = down;
    back.current!.style.transform = `translate3d(${s.x * -10}px, ${s.y * -5 + down * 0.28}px, 0)`;
    nova.current!.style.transform = `translate3d(${s.x * 14}px, ${s.y * 6 + down * 0.1}px, 0)`;
    desk.current!.style.transform = `translate3d(${s.x * 34}px, ${s.y * 12 - down * 0.06}px, 0)`;
    return s.x !== s.px || s.y !== s.py || down !== window.scrollY;
  });

  useEffect(() => {
    if (reduced) return;
    window.addEventListener('scroll', wake, { passive: true });
    return () => window.removeEventListener('scroll', wake);
  }, [reduced, wake]);

  useEffect(() => { document.documentElement.toggleAttribute('data-still', still); }, [still]);

  useEffect(() => { // Show the first picture, then start the loops: a slow GPU cannot do both at once.
    let timer: ReturnType<typeof setTimeout>;
    const go = () => { timer = setTimeout(() => { document.documentElement.setAttribute('data-ready', ''); setReady(true); }, 600); };
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
    return () => { window.removeEventListener('load', go); clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (still || reduced) return;
    const timer = setInterval(() => root.current!.hasAttribute('data-live') && setLine((n) => (n + 1) % LINES.length), 1900);
    return () => clearInterval(timer);
  }, [still, reduced]);

  return (
    <section
      ref={root}
      className="hero on-dark"
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse' || reduced || still) return;
        s.px = (event.clientX / window.innerWidth) * 2 - 1;
        s.py = (event.clientY / window.innerHeight) * 2 - 1;
        wake();
      }}
    >
      <div aria-hidden="true">
        <div ref={back} className="hero__back"><Art name="hero-bg" sizes="(max-width: 48rem) 150vw, 110vw" eager className="cover" /></div>
        <div className="hero__shade" />
        <Motes n={14} />
        <div ref={nova} className="hero__nova">
          <div className="hero__body">
            <Art name="hero-nova" sizes="(max-width: 48rem) 74vw, 42rem" first className="w-full" />
            {ready && <Art name="hero-blink" sizes="(max-width: 48rem) 74vw, 42rem" className="blink absolute inset-0 w-full" />}
          </div>
        </div>
        <div ref={desk} className="hero__desk">
          <Art name="hero-desk" sizes="(max-width: 48rem) 110vw, 60rem" eager className="w-full" />
          <i className="hero__seam" />
          <div className="hero__log"><span className="size-2.5 shrink-0 rounded-full bg-live" /><span key={line} className="typed">{LINES[line]}</span></div>
        </div>
      </div>

      <div className="hero__text shell">
        <h1 className="title">Close the lid.<br />Your agent<br /><Slash>keeps working.</Slash></h1>
        <p className="mt-6 max-w-[44ch] text-lg font-bold text-white sm:text-xl">
          HEXANOVA keeps your laptop awake while an AI coding agent works. When the task ends, your own sleep settings come back.
        </p>
        <div className="mt-7 max-w-xl"><InstallCommand primary /></div>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button asChild variant="coral"><a href="#try-it">Try the simulation <ArrowDown aria-hidden="true" /></a></Button>
          <RepoLink>GitHub</RepoLink>
        </div>
      </div>
      <Button variant="outline" className="hero__pause min-h-11 motion-reduce:hidden w-11 px-0" onClick={() => setStill(!still)} aria-label={still ? 'Play animations' : 'Pause animations'}>
        {still ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
      </Button>
    </section>
  );
}
