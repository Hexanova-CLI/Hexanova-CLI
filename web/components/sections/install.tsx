'use client';

import { useEffect, useState } from 'react';
import { CommandLine } from '@/components/command-line';
import { InstallCommand } from '@/components/install-command';
import { Art, Slash } from '@/components/paper';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Os = 'macos' | 'windows' | 'linux';
const SYSTEMS: { id: Os; name: string }[] = [
  { id: 'macos', name: 'macOS' },
  { id: 'windows', name: 'Windows' },
  { id: 'linux', name: 'Linux' },
];

function detect(): Os | null {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|Android/i.test(ua)) return null; // Nothing to install on a phone, so make no claim.
  if (/Windows/i.test(ua)) return 'windows';
  if (/Mac/i.test(ua)) return 'macos';
  return /Linux|X11/i.test(ua) ? 'linux' : null;
}

function Step({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <li className="grid items-center gap-3 border-b-3 border-dashed border-[#b8abdc] px-1 py-5 first:pt-1 md:grid-cols-[1fr_1.3fr] md:gap-8">
      <div><h3 className="text-lg leading-snug">{title}</h3>{note && <p className="mt-0.5 text-[0.9375rem] text-muted-foreground">{note}</p>}</div>
      <div className="min-w-0">{children}</div>
    </li>
  );
}

export function Install() {
  const [os, setOs] = useState<Os>('macos');
  const [detected, setDetected] = useState<Os | null>(null);

  useEffect(() => {
    const found = detect();
    if (!found) return;
    setDetected(found);
    setOs(found);
  }, []);

  return (
    <section id="install" className="tone overflow-x-clip border-y-4 border-foreground bg-yellow py-24 [--tone:0%_100%]">
      <div className="shell">
        <div className="max-w-3xl">
          <h2>Set it up before<br /><Slash>tonight&rsquo;s long task</Slash></h2>
          <p className="mt-6 text-lg font-bold">You need Node 20 or newer. HEXANOVA has no other dependencies.</p>
        </div>

        <div className="mt-10 grid items-end gap-x-8 lg:grid-cols-[1fr_24rem]">
        <Tabs value={os} onValueChange={(value) => setOs(value as Os)} className="min-w-0 self-start">
          <TabsList aria-label="Operating system" className="flex pl-2">
            {SYSTEMS.map(({ id, name }) => (
              <TabsTrigger key={id} value={id} className="ostab">
                {name}{detected === id && <span className="ml-1.5 max-sm:sr-only">(yours)</span>}
              </TabsTrigger>
            ))}
          </TabsList>
          {SYSTEMS.map(({ id }) => (
            <TabsContent key={id} value={id} className="panel p-4 sm:p-6">
              <ol>
                <Step title="Install the command"><InstallCommand /></Step>
                {id === 'macos'
                  ? <Step title="Allow a closed lid" note="Asks for your password once."><CommandLine command="hexanova permit" /></Step>
                  : <Step title="Check this computer" note={id === 'windows' ? 'Reads your power plan. Needs no admin rights.' : 'Needs systemd-logind, which most desktops have.'}><CommandLine command="hexanova doctor" /></Step>}
                <Step title="Connect Claude Code" note="Restart open sessions afterwards."><CommandLine command="hexanova setup claude-code" /></Step>
                <Step title="Or wrap another agent" note="Holds the lock until the command exits."><CommandLine command="hexanova run -- codex" /></Step>
              </ol>
              <div className="mt-5 rounded-sm bg-[#ece5ff] p-5">
                <h3 className="text-lg">Uninstall</h3>
                <p className="mt-0.5 max-w-[64ch] text-[0.9375rem] text-soft">Run these in order. The first one restores your settings and removes the hooks{id === 'macos' && ' and the sudo rule'}. The second removes the command.</p>
                <div className="mt-4 grid gap-2 md:grid-cols-2">
                  <CommandLine command="hexanova uninstall" />
                  <CommandLine command="npm uninstall -g @hexanova/cli" />
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
        <div className="cutin relative hidden [--from:8rem] lg:block" aria-hidden="true"><Art name="point" sizes="33rem" className="-mb-24 -ml-10 w-[33rem] max-w-none -scale-x-100" /></div>
        </div>
      </div>
    </section>
  );
}
