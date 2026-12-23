'use client';

import { Art, Slash } from '@/components/paper';
import { Accordion, AccordionItem } from '@/components/ui/accordion';

const ITEMS: [string, string][] = [
  ['Why not just turn sleep off?', 'You can, and then you have to remember to turn it back on. HEXANOVA blocks sleep only while a task runs, and it has a battery limit and a time limit for the nights when something gets stuck.'],
  ['Does the screen stay on?', 'With the lid closed, your system normally turns the built-in screen off by itself. With the lid open, your usual screen timeout still applies.'],
  ['What if HEXANOVA crashes?', 'Your settings are saved to disk before anything changes. A second process notices when the first one dies and restores them. If the whole computer loses power, they are restored the next time HEXANOVA runs, either in a new Claude Code session or when you run "hexanova status".'],
  ['What if the agent is waiting for my approval?', 'That still counts as working, so the lock stays on until you answer or a limit is reached. If you plan to leave, give the agent the permissions it needs first.'],
  ['Does the laptop sleep the moment the task ends?', 'HEXANOVA hands control back to your own settings, so it depends on those. On Windows, a lid that is already closed does not trigger sleep again, so the laptop sleeps when its idle timer runs out. If that timer is set to "never", it stays on.'],
  ['Will my agent stay online with the lid closed?', 'Usually, because the computer is still awake and Wi-Fi stays connected. A hotspot that turns itself off or a VPN that logs you out can still interrupt a task. HEXANOVA does not manage your network.'],
  ['Does it collect anything?', 'No. There is no account and no telemetry, and the tool makes no network requests. Its files stay in the .hexanova folder in your home directory.'],
];

export function Faq() {
  return (
    <section id="faq" className="tone [--tone:0%_50%]"><div className="shell grid gap-10 py-24 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div className="rise self-start lg:sticky lg:top-28">
        <h2>Before you<br /><Slash>close the lid</Slash></h2>
        <Art name="faq" sizes="(max-width: 64rem) 50vw, 24rem" className="bob mt-6 w-52 lg:w-80" />
      </div>
      <Accordion type="single" collapsible defaultValue="0">
        {ITEMS.map(([question, answer], i) => <AccordionItem key={question} value={String(i)} question={question}>{answer}</AccordionItem>)}
      </Accordion></div>
    </section>
  );
}
