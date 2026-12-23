import { CommandLine } from '@/components/command-line';
import { installCommand } from '@/lib/site';

/** The install command, or an honest "Coming soon" while there is nothing public to install. */
export function InstallCommand({ primary = false }: { primary?: boolean }) {
  if (installCommand) return <CommandLine command={installCommand} primary={primary} />;
  return (
    <div className="inline-flex min-h-13 max-w-full items-center gap-4 rounded-md border-[3px] border-foreground bg-card p-1 pr-5 text-foreground shadow-[6px_6px_0_var(--ink)]">
      <span className="inline-flex min-h-11 items-center rounded-sm bg-foreground px-4 font-extrabold text-lime">Install</span>
      <span className="font-mono text-sm text-soft">Coming soon</span>
    </div>
  );
}
