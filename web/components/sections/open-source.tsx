import { Art, Frame, Slash } from '@/components/paper';
import { RepoLink } from '@/components/repo-link';
import { repoUrl } from '@/lib/site';

const CODE = `export function myAgent() {
  return {
    id: 'my-agent',
    name: 'My Agent',
    file,                 // the settings file you edit
    installed() { … },
    install() { … },      // add the hook
    remove() { … },       // leave the file as you found it
    parse(payload) {      // 'register' | 'start' | 'stop' | 'end'
      return { id: payload.session, action: 'start' };
    },
  };
}`;

export function OpenSource() {
  return (
    <section id="open-source" className="tone overflow-x-clip bg-[#d9ceff] py-24 md:pt-44 [--tone:0%_0%]"><div className="shell">
      <div className="relative">
        <h2>Your agent is<br /><Slash>one file</Slash> away.</h2>
        <Art name="onefile" sizes="(max-width: 48rem) 60vw, 26rem" className="cutin mt-6 -mb-14 ml-auto w-64 [--from:6rem] md:absolute md:right-4 md:bottom-0 md:-mb-20 md:w-[25rem]" />
      </div>
      <div className="relative mt-12 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Frame tone="plain" cap="src/agents/my-agent.js" bodyClassName="p-2 pt-6">
          <pre tabIndex={0} aria-label="Example agent file" className="h-full overflow-x-auto p-5 font-mono text-sm leading-6">{CODE}</pre>
        </Frame>
        <div className="grid gap-6">
          <Frame tone="sky" cap="Add an agent">
            <p className="text-soft">
              Any command already works with <code className="font-mono text-sm text-foreground">hexanova run</code>. A hook is better, because it lets the laptop sleep between tasks. Copy the Claude Code file, change where the settings live, and add it to the list.
            </p>
            <div className="mt-4"><RepoLink path="/blob/main/CONTRIBUTING.md">Contributing guide</RepoLink></div>
          </Frame>
          <Frame tone="coral" cap="MIT License">
            <p className="text-soft">
              HEXANOVA is free under the MIT License. If you want to help without writing code, report your laptop: one closed-lid test from you can move your system from Experimental to Tested.
            </p>
            {repoUrl && <div className="mt-4"><RepoLink path="/blob/main/LICENSE">Read the license</RepoLink></div>}
          </Frame>
        </div>
      </div>
    </div></section>
  );
}
