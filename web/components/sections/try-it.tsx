'use client';

import { useReducer, useRef } from 'react';
import { Check, Laptop as LaptopIcon, Play, RotateCcw, X } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { Art, FocusLines, Motes, Slash } from '@/components/paper';
import { Button } from '@/components/ui/button';
import { initial, step, type Action, type Sim } from '@/lib/sim';
import { useNear, useScene } from '@/lib/use-scene';
import { cn } from '@/lib/utils';

const AGENT = { none: 'Not started', working: 'Working', finished: 'Finished', killed: 'Killed' };
const SLEEP = { normal: 'Normal settings', awake: 'Blocked by HEXANOVA', asleep: 'Asleep' };

function screenText(s: Sim) {
  if (s.agent === 'working') return ['> fix the flaky login test', 'reading test/login.test.ts', 'running npm test'];
  if (s.agent === 'finished') return ['> fix the flaky login test', 'Done. All tests pass.'];
  if (s.agent === 'killed') return ['agent: killed'];
  return ['Ready for a prompt.'];
}

const FRAMES = ['room-idle', 'room-a', 'room-done', 'room-kill', 'room-off', 'room-on'] as const;

/** Which key frame of the shot, and which sound effect, belongs to a state. */
function shot(s: Sim): { frame: (typeof FRAMES)[number]; sound: string } {
  if (s.lid === 'closed') return s.power === 'awake' ? { frame: 'room-on', sound: 'CLACK!' } : { frame: 'room-off', sound: 'ZZZ...' };
  if (s.agent === 'working') return { frame: 'room-a', sound: 'TAP TAP' };
  if (s.agent === 'finished') return { frame: 'room-done', sound: 'DONE!' };
  if (s.agent === 'killed') return { frame: 'room-kill', sound: 'POOF!' };
  return { frame: 'room-idle', sound: '' };
}

export function TryIt() {
  const [sim, dispatch] = useReducer(step, initial);
  const room = useRef<HTMLDivElement>(null);
  useScene(room, () => false); // Only pauses the scene's CSS animations while it is off screen.
  const near = useNear(room);
  const { frame, sound } = shot(sim);

  const keys: { action: Action; label: string; variant: 'default' | 'yellow' | 'sky' | 'coral'; Icon: typeof Play }[] = [
    { action: 'start', label: 'Start agent', variant: 'default', Icon: Play },
    { action: 'lid', label: sim.lid === 'open' ? 'Close lid' : 'Open lid', variant: 'yellow', Icon: LaptopIcon },
    { action: 'finish', label: 'Finish task', variant: 'sky', Icon: Check },
    { action: 'kill', label: 'Kill process', variant: 'coral', Icon: X },
  ];
  const suggested: Action | null = sim.power === 'asleep' ? 'lid' : sim.agent !== 'working' ? 'start' : sim.lid === 'open' ? 'lid' : null;

  return (
    <section id="try-it" className="tone pt-24">
      <div className="shell rise pb-10">
        <h2>Go on, try to<br />put it <Slash>to sleep.</Slash></h2>
        <p className="mt-5 max-w-[58ch] text-lg text-soft">Close the lid before the agent starts, then again while it works. Kill the process and see what happens to the lock.</p>
      </div>

      <div ref={room} className="room on-dark" data-lid={sim.lid} data-agent={sim.agent} data-power={sim.power}>
        {/* The laptop in the picture answers to a click as well. The "Close lid" button does the same for keyboards. */}
        <div className="room__stage" onClick={() => dispatch('lid')}>
          <div aria-hidden="true">
            <div className="room__shot">
              {FRAMES.filter((name) => near || name === FRAMES[0] || name === frame).map((name) => <Art key={name} name={name} sizes="(max-width: 64rem) 150vw, 100vw" className={cn('room__frame', name === frame && 'room__frame--on')} />)}
              <Motes n={16} className="room__motes" />
            </div>
            {sound && <div key={frame} className="impact"><FocusLines /><span className="sfx">{sound}</span></div>}
          </div>
          <div className="holo" aria-hidden="true">
            {screenText(sim).map((line) => <div key={line} className="typed">{line}</div>)}
            <span className="cursor" />
          </div>
          <div className="log">
            <div role="log" aria-label="Simulation log" className="log__lines">
              <AnimatePresence initial={false}>
                {sim.log.map(({ id, text }, i) => (
                  <m.p key={id} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} className={cn('log__line', i === sim.log.length - 1 && 'log__line--now')}>{text}</m.p>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="room__menu">
          <dl className="grid grid-cols-[7rem_1fr] gap-x-6 lg:min-w-[21.5rem]">
            <div><dt className="text-sm text-[#cfc4ee]">Agent</dt><dd className="font-display text-lg leading-snug lg:text-base">{AGENT[sim.agent]}</dd></div>
            <div><dt className="text-sm text-[#cfc4ee]">Sleep</dt><dd className={cn('font-display text-lg leading-snug transition-colors duration-300 lg:text-base', sim.power === 'awake' && 'text-lime')}>{SLEEP[sim.power]}</dd></div>
          </dl>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:flex lg:gap-3">
            {keys.map(({ action, label, variant, Icon }) => (
              <Button key={action} variant={variant} onClick={() => dispatch(action)} className={cn('min-h-14 px-4', action === suggested && 'btn--next')}><Icon aria-hidden="true" strokeWidth={3} />{label}</Button>
            ))}
            <button type="button" onClick={() => dispatch('reset')} className="col-span-2 inline-flex min-h-12 items-center justify-center gap-2 px-3 font-extrabold underline-offset-4 hover:underline sm:col-span-4"><RotateCcw aria-hidden="true" className="size-4" />Reset</button>
          </div>
        </div>
      </div>
    </section>
  );
}
