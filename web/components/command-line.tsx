'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type State = 'idle' | 'copied' | 'failed';

export function CommandLine({ command, primary = false, className }: { command: string; primary?: boolean; className?: string }) {
  const [state, setState] = useState<State>('idle');
  const code = useRef<HTMLElement>(null);

  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => setState('idle'), state === 'copied' ? 2000 : 6000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setState('copied');
    } catch {
      // Clipboard access can be blocked. Select the text so a keyboard copy still works.
      window.getSelection()?.selectAllChildren(code.current!);
      setState('failed');
    }
  }

  return (
    <div className={className}>
      <div className={cn('flex items-center rounded-md border-[3px] border-foreground bg-card py-1.5 pr-3 pl-1.5 text-foreground', primary && 'shadow-[6px_6px_0_var(--ink)]')}>
        {primary && <span className="hidden self-stretch rounded-sm bg-foreground px-4 font-extrabold text-lime sm:inline-flex sm:items-center">Install</span>}
        <code ref={code} className="min-w-0 flex-1 py-2 pl-3 text-left font-mono text-sm leading-6 [overflow-wrap:anywhere]">
          <span aria-hidden="true" className="mr-2 text-muted-foreground select-none">$</span>
          {command}
        </code>
        <Button
          data-copied={state === 'copied' || undefined}
          onClick={copy}
          aria-label={state === 'copied' ? 'Copied' : `Copy command: ${command}`}
          className={cn('min-h-11 w-28 px-3 [--lift:2px]', !primary && 'max-sm:w-11 max-sm:px-0', state === 'copied' && 'btn--yellow copied')}
        >
          {state === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span className={cn(!primary && 'max-sm:sr-only')}>{state === 'copied' ? 'Copied' : 'Copy'}</span>
        </Button>
      </div>
      <p role="status" className={cn('text-sm text-muted-foreground', state === 'failed' ? 'mt-2' : 'sr-only')}>
        {state === 'copied' && 'Copied to the clipboard.'}
        {state === 'failed' && 'Your browser blocked the clipboard. The command is selected, so press Ctrl+C or Cmd+C.'}
      </p>
    </div>
  );
}
