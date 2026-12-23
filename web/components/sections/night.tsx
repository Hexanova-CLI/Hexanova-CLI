'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { Art, FocusLines, Slash } from '@/components/paper';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { bulbsLit, damp, moonAt, ramp } from '@/lib/scene';
import { clock, NIGHT, nightAt } from '@/lib/sim';
import { useNear, useScene } from '@/lib/use-scene';
import { cn } from '@/lib/utils';

const LABEL = { waiting: 'Not started', working: 'Working', asleep: 'Asleep, task on hold', done: 'Done, then asleep' };
const STILL = 251; // Shown without JavaScript and with reduced motion: one task done, the other on hold.
const NIGHT_MS = 18000;
const STARS = Array.from({ length: 22 }, (_, i) => ({ x: (i * 61.8) % 100, y: (i * 37.3 + (i % 5) * 9) % 62, r: 1.4 + (i % 3) * 0.9, late: i % 2 === 0 }));

const TWINKLES = <svg className="absolute size-full" fill="#fff6d0">{STARS.map((star, i) => <circle key={i} cx={`${star.x}%`} cy={`${star.y}%`} r={star.r} className={cn('twinkle', star.late && 'twinkle--late')} />)}</svg>;

const PANELS = ['desk-off', 'desk-on', 'panic', 'happy'] as const;
const MORNING = 435; // 06:15, when somebody comes to look.

function panel(side: 'without' | 'with', state: string, minutes: number): (typeof PANELS)[number] {
  if (minutes >= MORNING) return side === 'with' ? 'happy' : 'panic';
  return state === 'working' ? 'desk-on' : 'desk-off';
}

export function Night() {
  const [minutes, setMinutes] = useState(STILL);
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const layer = { moon: useRef<HTMLDivElement>(null), dawn: useRef<HTMLDivElement>(null), stars: useRef<HTMLDivElement>(null), back: useRef<HTMLDivElement>(null), panels: useRef<HTMLDivElement>(null) };
  // Written by the loop and the controls, read by the loop.
  const s = useRef({ target: STILL, shown: STILL, playing: false, pointer: 0, lean: 0, started: false }).current;

  const near = useNear(root);
  const wake = useScene(root, (dt) => {
    if (s.playing) {
      s.target = Math.min(s.target + (dt / NIGHT_MS) * NIGHT.length, NIGHT.length);
      setMinutes(s.target === NIGHT.length ? NIGHT.length : Math.floor(s.target / 2) * 2); // Fewer renders; the sky still moves every frame.
      if (s.target === NIGHT.length) { s.playing = false; setPlaying(false); }
    }
    s.shown = damp(s.shown, s.target, dt, 110);
    s.lean = damp(s.lean, s.pointer, dt, 220);
    const t = s.shown / NIGHT.length, moon = moonAt(t), dawn = ramp(t, 0.72, 1);
    const box = sky.current!;
    layer.moon.current!.style.transform = `translate3d(${(moon.x / 100) * box.clientWidth}px, ${(moon.y / 100) * box.clientHeight}px, 0) rotate(${t * 30 - 15}deg)`;
    layer.dawn.current!.style.opacity = String(dawn);
    layer.stars.current!.style.opacity = String(1 - dawn);
    layer.back.current!.style.transform = `translate3d(${s.lean * -12}px, 0, 0)`;
    layer.panels.current!.style.transform = `translate3d(${s.lean * 10}px, 0, 0)`;
    return s.playing || s.shown !== s.target || s.lean !== s.pointer;
  });

  function play(on: boolean) {
    if (on && s.target >= NIGHT.length) s.target = 0;
    s.started = true;
    s.playing = on;
    setPlaying(on);
    wake();
  }
  function scrub(value: number) {
    play(false);
    s.target = value;
    setMinutes(value);
    wake();
  }

  // The night plays by itself the first time most of it is on screen.
  useEffect(() => {
    if (reduced) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || s.started) return;
      s.target = 0;
      play(true);
    }, { threshold: 0.45 });
    observer.observe(root.current!);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- play only touches refs and setters
  }, [reduced]);

  const now = nightAt(minutes);
  const summary = `${clock(minutes)}. Without HEXANOVA: ${LABEL[now.without.state]}, ${now.without.progress}%. With HEXANOVA: ${LABEL[now.with.state]}, ${now.with.progress}%.`;

  return (
    <section
      id="night"
      ref={root}
      className="night on-dark"
      onPointerMove={(event) => { if (event.pointerType !== 'mouse' || reduced) return; s.pointer = (event.clientX / window.innerWidth) * 2 - 1; wake(); }}
    >
      <div aria-hidden="true">
        <div ref={layer.back} className="night__back">
          <Art name="sky-night" sizes="(max-width: 48rem) 220vw, 110vw" className="cover" />
          <div ref={layer.dawn} className="absolute inset-0">{near && <Art name="sky-dawn" sizes="(max-width: 48rem) 220vw, 110vw" className="cover" />}</div>
        </div>
        <div ref={layer.stars} className="absolute inset-0">
          {TWINKLES}
          <i className="shooting" />
        </div>
        <div ref={sky} className="night__sky"><div ref={layer.moon} className="night__moon"><Art name="moon" sizes="11rem" className="w-full" /></div></div>
      </div>

      <div className="shell relative z-10 grid items-start gap-x-10 gap-y-3 lg:grid-cols-[1fr_auto]">
        <div>
          <h2 className="title">The same night,<br /><Slash>with and without</Slash></h2>
          <p className="mt-4 max-w-[56ch] font-bold text-white lg:text-lg">Both laptops get a task of three and a half hours at 23:10. Both lids close at 23:20. Each block under a picture is a tenth of the task.</p>
        </div>
        <p className="night__clock" aria-hidden="true">{clock(minutes)}</p>
      </div>

      <div ref={layer.panels} className="night__panels">
        {(['without', 'with'] as const).map((side) => {
          const { state, progress } = now[side];
          const shown = panel(side, state, minutes);
          return (
            <div key={side} className={cn('duel', `duel--${side}`)}>
              <div className="duel__shot" aria-hidden="true">
                {PANELS.filter((name) => near || name === PANELS[0] || name === shown).map((name) => <Art key={name} name={name} sizes="(max-width: 48rem) 50vw, 36rem" className={cn('duel__frame', name === shown && 'duel__frame--on')} />)}
                {minutes >= MORNING && <div className="impact"><FocusLines color={side === 'with' ? '#fff' : '#1c1233'} /><span className="sfx">{side === 'with' ? 'YES!' : 'HUH?!'}</span></div>}
              </div>
              <div className="duel__cap">
                <h3 className="font-display text-[0.8125rem] leading-tight font-normal max-sm:min-h-[2lh] sm:text-xl">{side === 'with' ? 'With HEXANOVA' : 'Without HEXANOVA'}</h3>
                <p className="text-sm leading-tight font-bold max-sm:min-h-[2lh] sm:text-base">{LABEL[state]}, <span className="tabular-nums">{progress}%</span></p>
                <div className="blocks" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < bulbsLit(progress) ? 'on' : undefined} />)}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="night__controls shell">
        <Button onClick={() => play(!playing)} aria-label={playing ? 'Pause the night' : 'Play the night'} className="min-h-13 w-15 px-0">
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </Button>
        <div className="min-w-0 flex-1">
          <Slider value={minutes} onValueChange={scrub} min={0} max={NIGHT.length} step={1} label="Time of night" valueText={summary} />
          <div aria-hidden="true" className="flex justify-between text-sm font-bold text-white tabular-nums"><span>23:00</span><span>01:00</span><span>03:00</span><span>05:00</span><span>07:00</span></div>
        </div>
      </div>
    </section>
  );
}
