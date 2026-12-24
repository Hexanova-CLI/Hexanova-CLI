import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CommandLine } from '@/components/command-line';
import { Contents } from '@/components/docs/contents';
import { InstallCommand, NpmCommand } from '@/components/install-command';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { COMMANDS, LIMITS, TOPICS, VARIABLES } from '@/lib/docs';
import { repoUrl, siteUrl } from '@/lib/site';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const title = 'HEXANOVA docs';
const description = 'Install HEXANOVA, connect your coding agent, set your limits, and fix common problems.';
export const metadata: Metadata = {
  title, description,
  alternates: siteUrl ? { canonical: `${siteUrl}/docs/` } : undefined,
  openGraph: { title, description, type: 'website', locale: 'en_US', images: `${base}/opengraph-image.png` },
  twitter: { card: 'summary_large_image', title, description, images: `${base}/opengraph-image.png` },
};

function Topic({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid gap-5 border-t-3 border-foreground pt-10 pb-14 first:border-t-0 first:pt-0">
      <h2 id={`${id}-title`} className="docs-title">{TOPICS.find(([t]) => t === id)![1]}</h2>
      {children}
    </section>
  );
}
const P = ({ children }: { children: ReactNode }) => <p className="max-w-[68ch] text-[1.0625rem] text-soft">{children}</p>;
const Sub = ({ children }: { children: ReactNode }) => <h3 className="mt-4 text-xl">{children}</h3>;
const C = ({ children }: { children: ReactNode }) => <code className="rounded-sm bg-[#ece5ff] px-1.5 py-0.5 font-mono text-[0.9em] text-foreground [overflow-wrap:anywhere]">{children}</code>;
const A = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} className="font-bold text-primary underline underline-offset-4 hover:decoration-2">{children}</a>;
const Run = ({ command }: { command: string }) => <CommandLine command={command} className="max-w-2xl" />;

function List({ items, ordered = false }: { items: ReactNode[]; ordered?: boolean }) {
  const Tag = ordered ? 'ol' : 'ul';
  return <Tag className={`grid max-w-[68ch] gap-2 pl-6 text-[1.0625rem] text-soft marker:font-extrabold marker:text-foreground ${ordered ? 'list-decimal' : 'list-disc'}`}>{items.map((item, i) => <li key={i} className="pl-1">{item}</li>)}</Tag>;
}

/** Name on the left, meaning on the right. Stacks on a phone. */
function Rows({ rows }: { rows: { name: string; text: ReactNode; extra?: ReactNode }[] }) {
  return (
    <dl className="panel overflow-hidden">
      {rows.map(({ name, text, extra }) => (
        <div key={name} className="grid gap-x-6 gap-y-1.5 border-t-2 px-5 py-4 first:border-t-0 md:grid-cols-[17rem_1fr]">
          <dt className="font-mono text-[0.9375rem] font-semibold [overflow-wrap:anywhere]">{name}</dt>
          <dd className="min-w-0 text-soft">{text}{extra}</dd>
        </div>
      ))}
    </dl>
  );
}

const Warning = ({ children }: { children: ReactNode }) => <div role="note" className="max-w-[72ch] rounded-md border-3 border-foreground bg-[#ffe6e1] px-5 py-4">{children}</div>;

const Output = ({ label, children }: { label: string; children: string }) => (
  <pre tabIndex={0} role="region" aria-label={label} className="on-dark max-w-2xl overflow-x-auto rounded-md bg-foreground p-5 font-mono text-sm leading-6 text-[#e9e2ff]">{children}</pre>
);

const Shot = ({ name, alt, eager = false }: { name: string; alt: string; eager?: boolean }) => (
  <img src={`${base}/cli/${name}.webp`} width={1080} height={570} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" className="h-auto w-full rounded-md border-3 border-foreground" />
);

const Problem = ({ title, children }: { title: string; children: ReactNode }) => <div className="grid gap-3 border-l-4 border-[#b8abdc] pl-5"><h3 className="text-xl">{title}</h3>{children}</div>;

export default function Docs() {
  return (
    <>
      <a href="#main" className="sr-only rounded-full bg-foreground px-5 py-3 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Skip to content</a>
      <SiteHeader home={false} />
      <main id="main" tabIndex={-1} className="outline-none">
        <div className="shell grid items-center gap-x-14 gap-y-8 pt-10 pb-14 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h1 className="text-[clamp(2.1rem,1.4rem+2.6vw,3.75rem)]">How to use HEXANOVA</h1>
            <p className="mt-5 max-w-[46ch] text-lg text-soft">Install it, connect your agent and close the lid. Everything the tool can do is on this page.</p>
          </div>
          <Shot name="menu" eager alt="The HEXANOVA menu in a terminal: Start setup, Watch the lock, Change limits, Check this computer and Quit, over a pixel-art night city." />
        </div>

        <div className="shell grid gap-10 pb-20 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14">
          <Contents />
          <div className="min-w-0">
            <Topic id="quick-start">
              <P>You need <A href="https://nodejs.org">Node.js</A> 20 or newer. Install the command, then start it:</P>
              <div className="max-w-2xl"><InstallCommand /></div>
              <Run command="hexanova" />
              <P>Choose <b>Start setup</b>. It checks your computer, lets you pick an agent and your limits, and changes nothing until you confirm on the last page.</P>
              <List ordered items={[
                <>Restart any open Claude Code session, so it picks up the hooks.</>,
                <>On a Mac, run <C>hexanova permit</C> once. Without it, closing the lid still sleeps.</>,
                <>Send a prompt, then run <C>hexanova status</C>. It should say <b>Awake</b>.</>,
                <>Close the lid.</>,
              ]} />
              <Warning><b>Do not put a working laptop in a bag.</b> It makes heat, and a bag traps it. HEXANOVA cannot tell where your laptop is. Leave it on a hard, open surface, or run <C>hexanova off</C> before you pack it.</Warning>
              <P>Windows says &ldquo;running scripts is disabled on this system&rdquo;? See <A href="#problems">Fix a problem</A>.</P>
            </Topic>

            <Topic id="menu">
              <P>Run <C>hexanova</C> without anything after it. The menu needs at least 72 by 24 characters and 256 colors. On Windows, press F11 to fill the screen.</P>
              <Shot name="limits" alt="The Set your limits page of the setup, with one bar for the battery level and one for the number of hours." />
              <Rows rows={[
                { name: 'Arrow keys', text: 'Move through a list, or change a limit.' },
                { name: 'Enter', text: 'Open, continue or save.' },
                { name: 'Esc', text: 'Go back one step.' },
                { name: 'R', text: 'Release the lock on the Watch page, or check the computer again.' },
                { name: 'M', text: 'Turn motion off or on.' },
                { name: 'Q', text: 'Quit. The lock does not depend on the menu, so a running task keeps it.' },
              ]} />
            </Topic>

            <Topic id="agents">
              <Sub>Claude Code</Sub>
              <P>Claude Code gets hooks, so the lock follows each task. It turns on when you send a prompt and off when the turn ends. An open session that does nothing does not keep your laptop awake.</P>
              <Run command="hexanova setup claude-code" />
              <P>The hooks go into <C>~/.claude/settings.json</C>, next to anything you already have there. If you set <C>CLAUDE_CONFIG_DIR</C>, HEXANOVA uses that folder instead.</P>
              <Sub>Any other agent</Sub>
              <P>Put <C>hexanova run --</C> in front of the command. Codex CLI, for example:</P>
              <Run command="hexanova run -- codex" />
              <P>The lock then stays on until that command exits, even while it waits for you. It works for anything you start in a terminal, such as a long build or a test run.</P>
              <P>The <A href={`${base}/#support`}>support table</A> shows which agents and systems were really tested.</P>
            </Topic>

            <Topic id="lid">
              <P>What HEXANOVA changes depends on your system. It saves your values first and puts them back when the last task ends.</P>
              <Rows rows={[
                { name: 'Windows', text: <>Sets the lid action and the sleep and hibernate timers in your power plan to &ldquo;never&rdquo;. Needs no administrator rights.</> },
                { name: 'macOS', text: <>Runs <C>caffeinate</C>, which stops idle sleep. For a closed lid it also needs <C>hexanova permit</C>, which adds one file, <C>/etc/sudoers.d/hexanova</C>. The rule allows two exact commands and nothing else.</> },
                { name: 'Linux', text: <>Asks systemd-logind for a lock on the lid switch and on idle sleep. Needs no root. Some desktops refuse the lid part, and <C>hexanova status</C> tells you when that happens.</> },
              ]} />
              <Sub>When the task ends</Sub>
              <P>Your own settings decide what happens next. On Windows, a lid that is already closed does not trigger sleep again, so the laptop sleeps when its idle timer runs out. If that timer is &ldquo;never&rdquo;, it stays on.</P>
              <P>If you change a power setting during a task, HEXANOVA keeps your new value.</P>
            </Topic>

            <Topic id="limits">
              <P>A limit ends the lock even if the agent is still busy. The task itself is not stopped, but your laptop may go to sleep. The lock comes back with your next prompt.</P>
              <Rows rows={Object.entries(LIMITS).map(([name, l]) => ({
                name, text: l.text,
                extra: <span className="mt-1 block text-foreground">Default {l.default}{l.unit}. From {l.min} to {l.max}{l.unit}.</span>,
              }))} />
              <Run command="hexanova config minBattery 30" />
              <Run command="hexanova config maxHours 4" />
              <P>The battery is checked every 30 seconds. On a computer without a battery, only the time limit applies.</P>
            </Topic>

            <Topic id="commands">
              <Rows rows={COMMANDS.map(({ command, text, example }) => ({
                name: command, text, extra: example && <span className="mt-1.5 block"><C>{example}</C></span>,
              }))} />
              <P><C>hexanova help</C> prints this list, and <C>hexanova version</C> prints the version you have.</P>
            </Topic>

            <Topic id="scripts">
              <P>Every command prints plain text in a pipe or in CI. To read the state from a script, ask for JSON:</P>
              <Run command="hexanova status --json" />
              <Output label="Example output of hexanova status --json">{`{
  "awake": true,
  "lid": true,
  "note": null,
  "guardPid": 19360,
  "sessions": [
    {
      "id": "run-17692-1798096684299",
      "agent": "codex",
      "pid": 17680,
      "state": "working",
      "startedAt": 1798096684299
    }
  ],
  "config": {
    "minBattery": 20,
    "maxHours": 8
  }
}`}</Output>
              <P><C>lid</C> is <C>true</C> when you can close the lid. A session is <C>working</C>, <C>idle</C> or <C>released</C>, and a released one also has a <C>reason</C>.</P>
              <Sub>Environment variables</Sub>
              <Rows rows={VARIABLES} />
            </Topic>

            <Topic id="files">
              <P>HEXANOVA has no account and no telemetry, and it makes no network requests. Everything it knows is in one folder, <C>.hexanova</C>, in your home directory:</P>
              <Rows rows={[
                { name: 'config.json', text: 'Your limits.' },
                { name: 'sessions', text: 'One small file for each agent session: its process id, state and start time. Your prompts are not stored.' },
                { name: 'restore.json', text: 'Your original power settings. It exists only while the lock is on.' },
                { name: 'guard.json', text: 'The background process that holds the lock. It also exists only while that process runs.' },
                { name: 'events.log', text: 'When the lock went on and off, and why. Look here first when something is odd.' },
              ]} />
              <P>If the guard is killed, a second process puts your settings back. If the whole computer loses power, they come back the next time HEXANOVA runs.</P>
            </Topic>

            <Topic id="problems">
              <P>Start with the built-in check. It says what is missing:</P>
              <Run command="hexanova doctor" />
              <div className="mt-4 grid gap-10">
                <Problem title="Windows: “running scripts is disabled on this system”">
                  <P>By default, PowerShell blocks the script that <C>npm</C> starts with. Type <C>npm.cmd</C> instead, or use Command Prompt:</P>
                  <Run command="npm.cmd install -g @hexanova/cli" />
                  <P>If PowerShell says the same about <C>hexanova</C>, start it once like this. It removes the blocked launcher, and plain <C>hexanova</C> works from then on:</P>
                  <Run command="hexanova.cmd" />
                </Problem>
                <Problem title="The laptop still sleeps when I close the lid">
                  <List items={[
                    <>Run <C>hexanova status</C> during a task. If it says &ldquo;Keep the lid open&rdquo;, the line below it gives the reason.</>,
                    <>On a Mac, run <C>hexanova permit</C> once.</>,
                    <>On Windows, do not switch power plans during a task. That can bring sleep back early.</>,
                    <>Check your limits. At a low battery, the lock is released on purpose.</>,
                  ]} />
                </Problem>
                <Problem title="Claude Code does not turn the lock on">
                  <List items={[
                    <>Restart the session. Sessions that were open during setup do not have the hooks yet.</>,
                    <>Run <C>hexanova doctor</C>. It should say that the Claude Code hooks are installed.</>,
                    <>If you moved or updated Node.js, run <C>hexanova setup claude-code</C> again, because the hooks contain its path.</>,
                  ]} />
                </Problem>
                <Problem title="The lock stays on">
                  <P>A turn that waits for your approval still counts as working, and so does a command under <C>hexanova run</C> until it exits. Answer it, close it, or release the lock yourself:</P>
                  <Run command="hexanova off" />
                </Problem>
                <Problem title="I see plain text instead of the menu">
                  <P>The window is smaller than 72 by 24 characters, the terminal has fewer than 256 colors, or <C>NO_COLOR</C>, <C>CI</C> or <C>HEXANOVA_PLAIN</C> is set. Make the window larger and try again.</P>
                </Problem>
              </div>
              {repoUrl && <P>Still stuck? <A href={`${repoUrl}/issues`}>Open an issue on GitHub</A> with your system, the output of <C>hexanova doctor</C> and what happened.</P>}
            </Topic>

            <Topic id="remove">
              <P>Run these in order. The first one restores your settings and removes the hooks, the saved state and the macOS permission. The second removes the command.</P>
              <Run command="hexanova uninstall" />
              <NpmCommand command="npm uninstall -g @hexanova/cli" className="max-w-2xl" />
              <P>In the other order, the hooks stay behind in your Claude Code settings.</P>
            </Topic>
          </div>
        </div>
      </main>
      <SiteFooter home={false} />
    </>
  );
}
