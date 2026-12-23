'use client';

import { useState } from 'react';
import { Check, PlugZap } from 'lucide-react';
import { CommandLine } from '@/components/command-line';
import { Art, Frame, Slash } from '@/components/paper';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { BATTERY_HOURS, releasePoint } from '@/lib/sim';

const SPAN = 12; // hours on the chart
const W = 600;
const H = 240;
const duration = (hours: number) => {
  const total = Math.round(hours * 60);
  const h = Math.floor(total / 60);
  return [h && `${h} h`, total % 60 && `${total % 60} min`].filter(Boolean).join(' ');
};

export function Safety() {
  const [floor, setFloor] = useState(20);
  const [maxHours, setMaxHours] = useState(8);
  const [plugged, setPlugged] = useState(false);
  const end = releasePoint({ floor, maxHours, plugged });
  const x = (h: number) => (h / SPAN) * W;
  const y = (percent: number) => H - (percent / 100) * H;
  const why = end.reason === 'battery' ? `the battery reaches ${floor}%` : `the ${duration(maxHours)} limit is reached`;
  const sentence = `Sleep is released after ${duration(end.hours)}, because ${why}.`;

  return (
    <section id="safety" className="tone py-24"><div className="shell">
      <div className="rise">
        <h2>It knows when<br />to <Slash>let go.</Slash></h2>
        <p className="mt-6 max-w-[58ch] text-lg text-soft">
          An agent can get stuck. Two limits make sure it cannot drain your battery overnight. Move them and see when your laptop is allowed to sleep again.
        </p>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-[2fr_3fr]">
        <Frame tone="lime" cap="Limits" bodyClassName="flex flex-col bg-white">
          <div className="flex items-baseline justify-between"><span className="font-extrabold">Release at battery level</span><span className="font-mono">{floor}%</span></div>
          <Slider value={floor} onValueChange={setFloor} min={5} max={95} step={5} label="Release at battery level" valueText={`${floor}%. ${sentence}`} />
          <div className="mt-4 flex items-baseline justify-between"><span className="font-extrabold">Release after</span><span className="font-mono">{duration(maxHours)}</span></div>
          <Slider value={maxHours} onValueChange={setMaxHours} min={0.5} max={SPAN} step={0.5} label="Maximum duration" valueText={`${duration(maxHours)}. ${sentence}`} />
          <Button variant={plugged ? 'yellow' : 'outline'} aria-pressed={plugged} onClick={() => setPlugged(!plugged)} className="mt-4 self-start">
            {plugged ? <Check aria-hidden="true" /> : <PlugZap aria-hidden="true" />}Plugged in
          </Button>
          <div className="mt-8 grid gap-2">
            <CommandLine command={`hexanova config minBattery ${floor}`} />
            <CommandLine command={`hexanova config maxHours ${maxHours}`} />
          </div>
        </Frame>

        <div className="panel self-stretch p-6 lg:mt-5">
          <p aria-live="polite" className="min-h-16 font-display text-xl leading-snug sm:text-2xl">{sentence}</p>
          <div className="mt-6 grid grid-cols-[2.75rem_1fr] font-mono text-sm text-muted-foreground" aria-hidden="true">
            <div className="flex h-64 flex-col justify-between leading-none"><span>100%</span><span>50%</span><span>0%</span></div>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-64 w-full overflow-visible">
              {[0, 50, 100].map((p) => <line key={p} x1="0" x2={W} y1={y(p)} y2={y(p)} stroke="#cdc3e8" vectorEffect="non-scaling-stroke" />)}
              {!plugged && <line x1="0" x2={W} y1={y(floor)} y2={y(floor)} stroke="#c2321f" strokeWidth="2" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />}
              <polygon points={`0,${H} 0,0 ${x(end.hours)},${y(end.battery)} ${x(end.hours)},${H}`} fill="var(--lime)" fillOpacity="0.55" />
              <line x1="0" y1="0" x2={x(end.hours)} y2={y(end.battery)} stroke="var(--ink)" strokeWidth="4" vectorEffect="non-scaling-stroke" />
              <line x1={x(end.hours)} x2={x(end.hours)} y1="0" y2={H} stroke="var(--ink)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            <span />
            <div className="mt-2 flex justify-between"><span>0 h</span><span>6 h</span><span>12 h</span></div>
          </div>
          <p className="mt-4 text-[0.9375rem] text-muted-foreground">Illustration for a battery that lasts {BATTERY_HOURS} hours under load. Yours will differ.</p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="panel cutin flex flex-col overflow-hidden bg-[#ffe6e1] [--from:-4rem]">
          <Art name="heat" sizes="(max-width: 64rem) 100vw, 44rem" alt="Nova pulls a glowing hot laptop out of a backpack while Kuro the cat jumps away." className="aspect-[2/1] w-full border-b-3 border-foreground object-cover" />
          <div className="p-6 md:p-8">
            <h3 className="font-display text-xl leading-tight font-normal sm:text-2xl">Never put a working laptop in a bag</h3>
            <p className="mt-3 max-w-[60ch] text-soft">
              A closed laptop that is still working makes heat, and a bag traps it. HEXANOVA cannot tell where your laptop is. Leave it on a hard, open surface, or release the lock before you pack.
            </p>
            <CommandLine command="hexanova off" className="mt-5 max-w-sm" />
          </div>
        </div>
        <div className="panel cutin flex flex-col overflow-hidden bg-[#ece5ff] [--from:4rem]">
          <Art name="permit" sizes="(max-width: 64rem) 100vw, 30rem" className="aspect-[3/2] w-full border-b-3 border-foreground object-cover object-[50%_35%]" />
          <dl className="space-y-4 p-6 text-soft">
            <div><dt className="text-lg font-extrabold text-foreground">macOS asks once</dt><dd className="mt-1">Only root can keep a closed Mac awake. <code className="font-mono text-sm text-foreground">hexanova permit</code> asks for your password and allows two exact commands: lid sleep off, and lid sleep on.</dd></div>
            <div><dt className="text-lg font-extrabold text-foreground">Windows and Linux do not</dt><dd className="mt-1">Windows lets you edit your own power plan. On Linux, logind decides if your session may hold the lock.</dd></div>
          </dl>
        </div>
      </div>
    </div></section>
  );
}
