'use client';

import { useEffect, useRef, useState } from 'react';
import { Art, Slash } from '@/components/paper';
import { damp, wireY } from '@/lib/scene';
import { useScene } from '@/lib/use-scene';
import { cn } from '@/lib/utils';

const PARTS = [
  {
    id: 'hook', art: 'how-hook', sound: 'DING!', name: 'Hook',
    title: 'The agent reports in',
    text: 'Setup adds a hook to Claude Code. It runs when you send a prompt and again when the turn ends. It prints nothing and never blocks the agent, even if HEXANOVA itself fails.',
    file: '~/.claude/settings.json',
    code: '"UserPromptSubmit": [{ "hooks": [{\n  "type": "command",\n  "command": "node",\n  "args": ["hexanova.js", "hook", "claude-code"]\n}] }]',
  },
  {
    id: 'session', art: 'how-session', sound: 'FWIP!', name: 'Session',
    title: 'One file per session',
    text: 'Each session records its process id and when the task began. Two agents at once share one lock, and it stays on until the last one is finished. If a process disappears, its session goes with it.',
    file: '~/.hexanova/sessions/9f2c41.json',
    code: '{\n  "agent": "claude-code",\n  "pid": 41872,\n  "state": "working",\n  "startedAt": 1798007202133\n}',
  },
  {
    id: 'lock', art: 'how-lock', sound: 'KA-CHUNK!', name: 'Sleep lock',
    title: 'A guard blocks sleep',
    text: 'A background process saves your current settings to disk, then blocks sleep with the tools your system already has. It checks the battery and the clock while it waits, and exits when nobody is working.',
    file: 'What it uses on each system',
    code: 'Windows  powercfg: lid action, sleep timers\nmacOS    caffeinate, pmset disablesleep\nLinux    systemd-inhibit: lid switch, idle',
  },
  {
    id: 'restore', art: 'how-restore', sound: 'CLICK', name: 'Restore',
    title: 'Everything goes back',
    text: 'The saved values are written back exactly as they were. If you changed one yourself in the meantime, yours wins. A second process watches the guard and does the restore if the guard is killed.',
    file: '~/.hexanova/restore.json on Windows',
    code: '{\n  "LIDACTION":   { "ac": 1,    "dc": 1 },\n  "STANDBYIDLE": { "ac": 7200, "dc": 600 }\n}',
  },
] as const;

const POINTS = Array.from({ length: 181 }, (_, i) => `${((i / 180) * 1000).toFixed(1)} ${wireY(i / 180).toFixed(1)}`);
const WIRE = `M${POINTS.join('L')}`;
const Wire = ({ color, width = 5 }: { color: string; width?: number }) => (
  <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute inset-0 size-full"><path d={WIRE} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
);

/* A comic starburst behind a machine that has just started. */
const BURST = `M${Array.from({ length: 28 }, (_, i) => { const r = i % 2 ? 66 + ((i * 7) % 5) * 2 : 88 + ((i * 11) % 4) * 3, a = (i / 28) * Math.PI * 2; return `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`; }).join('L')}z`;

/**
 * Scrolling down moves the track sideways and pushes a light along the wire. Each machine starts when the light reaches it.
 * Without JavaScript or with reduced motion, scenes.css lays the same parts out as a plain list with every machine on.
 */
export function HowItWorks() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const spark = useRef<HTMLDivElement>(null);
  const lit = useRef<HTMLDivElement>(null);
  const litInner = useRef<HTMLDivElement>(null);
  const stations = useRef<(HTMLElement | null)[]>([]);
  const size = useRef({ pan: false, top: 0, scroll: 1, travel: 0, width: 1, view: 1, band: 1, arts: [] as number[], from: 0.4, x: -1 }).current;
  const [active, setActive] = useState(-1);

  const wake = useScene(root, (dt) => {
    if (!size.pan) return false;
    const target = Math.min(Math.max((window.scrollY - size.top) / size.scroll, 0), 1) * size.travel;
    size.x = size.x < 0 ? target : damp(size.x, target, dt, 85);
    const p = size.x / size.travel;
    const at = size.x + size.view * (size.from + (0.7 - size.from) * p); // The light, in track pixels.
    track.current!.style.transform = `translate3d(${-size.x}px, 0, 0)`;
    back.current!.style.transform = `translate3d(${p * -23}%, 0, 0)`;
    spark.current!.style.transform = `translate3d(${at}px, ${(wireY(at / size.width) / 100) * size.band}px, 0)`;
    // Two opposite moves uncover the lit wire without repainting it.
    lit.current!.style.transform = `translate3d(${at - size.width}px, 0, 0)`;
    litInner.current!.style.transform = `translate3d(${size.width - at}px, 0, 0)`;
    setActive(size.arts.filter((art) => at >= art).length - 1);
    return size.x !== target;
  });

  useEffect(() => {
    const el = root.current!;
    const measure = () => {
      size.pan = getComputedStyle(track.current!).display === 'flex';
      size.view = el.clientWidth;
      size.width = track.current!.offsetWidth;
      size.travel = Math.max(size.width - size.view, 1);
      size.top = el.getBoundingClientRect().top + window.scrollY;
      size.scroll = Math.max(el.offsetHeight - window.innerHeight, 1);
      size.band = lit.current!.offsetHeight;
      size.from = size.view < 1024 ? 0.56 : 0.36;
      size.arts = stations.current.map((station) => {
        const art = station!.querySelector<HTMLElement>('.station__art')!;
        return station!.offsetLeft + art.offsetLeft + art.offsetWidth * 0.4;
      });
      wake();
    };
    const observer = new ResizeObserver(measure); // The body, because sections above can change height.
    observer.observe(document.body);
    observer.observe(el);
    window.addEventListener('scroll', wake, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener('scroll', wake); };
  }, [size, wake]);

  function show(i: number, behavior: ScrollBehavior = 'smooth') {
    if (!size.pan) return;
    const x = stations.current[i]!.offsetLeft - (size.view < 1024 ? 0 : size.view * 0.09);
    window.scrollTo({ top: size.top + (Math.min(Math.max(x, 0), size.travel) / size.travel) * size.scroll, behavior });
  }

  return (
    <section id="how-it-works" ref={root} className="pan on-dark">
      <div className="pan__view">
        <div className="pan__back" aria-hidden="true"><div ref={back}><Art name="clouds" sizes="(max-width: 48rem) 260vw, 135vw" className="cover" /></div></div>
        <div ref={track} className="pan__track">
          <div className="pan__intro">
            <h2 className="title">From your prompt to a sleeping laptop, <Slash>in four parts</Slash></h2>
            <p className="mt-6 max-w-[34ch] text-lg font-bold text-white">One signal runs down the wire. Follow it and see what each part does with it.</p>
          </div>
          {PARTS.map(({ id, art, sound, title, text, file, code }, i) => (
            <article key={id} ref={(el) => { stations.current[i] = el; }} className="station" data-on={i <= active || undefined} onFocusCapture={(event) => { if (event.target.matches(':focus-visible')) show(i, 'instant'); }}>
              <div className="station__art" aria-hidden="true"><svg viewBox="0 0 200 200" className="station__burst"><path d={BURST} fill="var(--lime)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" /></svg><Art name={art} sizes="(max-width: 64rem) 80vw, 40rem" className="station__img" /><span className="sfx sfx--small">{sound}</span></div>
              <div className="station__text">
                <h3 className="font-display text-[clamp(1.35rem,1rem+1.1vw,1.85rem)] leading-tight text-balance font-normal">{title}</h3>
                <p className="mt-2 max-w-[46ch] text-soft">{text}</p>
                <figure className="station__file">
                  <figcaption className="font-mono text-sm text-muted-foreground">{file}</figcaption>
                  <pre tabIndex={0} aria-label={file} className="mt-2 overflow-x-auto font-mono text-[0.8125rem] leading-[1.55]">{code}</pre>
                </figure>
              </div>
            </article>
          ))}
          <div className="wireband" aria-hidden="true">
            <Wire color="#1c1233" width={11} /><Wire color="#8f7fc4" />
            <div ref={lit} className="wireband__lit"><div ref={litInner} className="absolute inset-0"><Wire color="#1c1233" width={11} /><Wire color="#c6f53b" /></div></div>
            <div ref={spark} className="spark" />
          </div>
        </div>
        <nav aria-label="Parts of HEXANOVA" className="pan__nav">
          {PARTS.map(({ id, name }, i) => (
            <button key={id} type="button" aria-current={i === active ? 'step' : undefined} onClick={() => show(i)} className={cn('navlink min-h-12 px-3 text-[0.9375rem] font-extrabold sm:px-5', i === active && 'navlink--on')}>{name}</button>
          ))}
        </nav>
      </div>
    </section>
  );
}
