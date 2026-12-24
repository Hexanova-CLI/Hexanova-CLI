import { InstallCommand } from '@/components/install-command';
import { Art, Slash } from '@/components/paper';
import { Faq } from '@/components/sections/faq';
import { Hero } from '@/components/sections/hero';
import { HowItWorks } from '@/components/sections/how-it-works';
import { Install } from '@/components/sections/install';
import { Night } from '@/components/sections/night';
import { OpenSource } from '@/components/sections/open-source';
import { Safety } from '@/components/sections/safety';
import { Support } from '@/components/sections/support';
import { TryIt } from '@/components/sections/try-it';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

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
      <SiteFooter />
    </>
  );
}
