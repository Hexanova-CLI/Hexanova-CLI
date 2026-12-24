'use client';

import { useEffect, useState } from 'react';
import { CommandLine } from '@/components/command-line';
import { detectOs, type Os } from '@/lib/os';
import { installCommand } from '@/lib/site';

/** PowerShell blocks plain "npm" under its default script policy. "npm.cmd" works there and in Command Prompt. */
export const forOs = (command: string, os: Os | null) => (os === 'windows' ? command.replace(/^npm /, 'npm.cmd ') : command);

/** An npm command, written the way the visitor's system accepts it. */
export function NpmCommand({ command, className }: { command: string; className?: string }) {
  const [os, setOs] = useState<Os | null>(null);
  useEffect(() => setOs(detectOs()), []);
  return <CommandLine command={forOs(command, os)} className={className} />;
}

/** The install command for the visitor's system, or an honest "Coming soon" while there is nothing public to install. */
export function InstallCommand({ primary = false, os }: { primary?: boolean; os?: Os }) {
  const [found, setFound] = useState<Os | null>(null);
  useEffect(() => setFound(detectOs()), []);
  if (installCommand) return <CommandLine command={forOs(installCommand, os ?? found)} primary={primary} />;
  return (
    <div className="inline-flex min-h-13 max-w-full items-center gap-4 rounded-md border-[3px] border-foreground bg-card p-1 pr-5 text-foreground shadow-[6px_6px_0_var(--ink)]">
      <span className="inline-flex min-h-11 items-center rounded-sm bg-foreground px-4 font-extrabold text-lime">Install</span>
      <span className="font-mono text-sm text-soft">Coming soon</span>
    </div>
  );
}
