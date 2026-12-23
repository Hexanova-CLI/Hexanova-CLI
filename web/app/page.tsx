import { InstallCommand } from '@/components/install-command';
import { Art, Slash } from '@/components/paper';
import { RepoLink } from '@/components/repo-link';
import { Faq } from '@/components/sections/faq';
import { Hero } from '@/components/sections/hero';
import { HowItWorks } from '@/components/sections/how-it-works';
import { Install } from '@/components/sections/install';
import { Night } from '@/components/sections/night';
import { OpenSource } from '@/components/sections/open-source';
import { Safety } from '@/components/sections/safety';
import { Support } from '@/components/sections/support';
import { TryIt } from '@/components/sections/try-it';
import { Mark, SiteHeader } from '@/components/site-header';
import { contractAddress, xUrl } from '@/lib/site';

const FOOTER = [['Try it', '#try-it'], ['How it works', '#how-it-works'], ['Safety', '#safety'], ['Install', '#install'], ['Support', '#support'], ['FAQ', '#faq']];

export default function Page() {
  return (
    <>
      <a href="#main" className="sr-only rounded-full bg-foreground px-5 py-3 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Skip to content</a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
        <Hero />
        <TryIt />
        <Night />
        <HowItWorks />
        <Safety />
        <Install />
        <Support />
        <OpenSource />
        <Faq />
        <section className="finale">
          <Art name="dawn" sizes="(max-width: 48rem) 200vw, 100vw" className="cover" />
          <div className="shell relative">
            <h2 className="title text-[clamp(2.1rem,1.2rem+3.6vw,4.25rem)]">Good night.<br />The agent<br /><Slash>has it from here.</Slash></h2>
            <div className="mt-8 max-w-xl"><InstallCommand primary /></div>
          </div>
        </section>
      </main>
      <footer className="on-dark border-t-4 border-foreground bg-foreground text-white">
        <div className="shell flex flex-wrap items-start justify-between gap-x-16 gap-y-8 py-12">
          <div className="max-w-sm">
            <p className="flex items-center gap-2.5 font-display text-lg"><Mark />HEXANOVA</p>
            <p className="mt-3 text-[#d8cff2]">Free under the MIT License. An independent project, not affiliated with any agent or laptop maker.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 sm:grid-cols-3">
            {FOOTER.map(([label, href]) => <a key={href} href={href} className="inline-flex min-h-11 items-center font-bold transition-colors duration-200 hover:text-lime hover:underline hover:underline-offset-4">{label}</a>)}
          </nav>
          <RepoLink>GitHub</RepoLink>
        </div>
        <section id="official" aria-labelledby="official-title" className="shell pb-14">
          <div className="border-3 border-lime p-5 sm:p-7">
            <h2 id="official-title" className="font-display text-xl sm:text-2xl">Official links</h2>
            <p className="mt-2 max-w-[62ch] text-[#d8cff2]">HEXANOVA is planned to launch on Robinhood Chain. It has not launched yet. This page is the only place that publishes the contract address and the X account, so treat any other source as fake.</p>
            <dl className="mt-5 grid gap-x-10 gap-y-4 sm:grid-cols-[auto_1fr]">
              <dt className="font-bold">Contract address</dt>
              <dd className="font-mono break-all text-lime">{contractAddress ?? 'Not published yet'}</dd>
              <dt className="font-bold">X account</dt>
              <dd className="font-mono break-all text-lime">{xUrl ? <a href={xUrl} className="underline underline-offset-4">{xUrl}</a> : 'Not published yet'}</dd>
            </dl>
            <p className="mt-5 text-sm text-[#d8cff2]">The command-line tool is free and needs no wallet or token. Not financial advice. Not affiliated with Robinhood.</p>
          </div>
        </section>
      </footer>
    </>
  );
}
