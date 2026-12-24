import { OfficialLinks } from '@/components/official-links';
import { RepoLink } from '@/components/repo-link';
import { Mark } from '@/components/site-header';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const FOOTER = [['Try it', '#try-it'], ['How it works', '#how-it-works'], ['Safety', '#safety'], ['Install', '#install'], ['Support', '#support'], ['FAQ', '#faq'], ['Docs', `${base}/docs/`]];

export function SiteFooter({ home = true }: { home?: boolean }) {
  return (
    <footer className="on-dark border-t-4 border-foreground bg-foreground text-white">
      <div className="shell flex flex-wrap items-start justify-between gap-x-16 gap-y-8 py-12">
        <div className="max-w-sm">
          <p className="flex items-center gap-2.5 font-display text-lg"><Mark />HEXANOVA</p>
          <p className="mt-3 text-[#d8cff2]">Free under the MIT License. An independent project, not affiliated with any agent or laptop maker.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 sm:grid-cols-3">
          {FOOTER.map(([label, href]) => <a key={href} href={home || !href.startsWith('#') ? href : `${base}/${href}`} className="inline-flex min-h-11 items-center font-bold transition-colors duration-200 hover:text-lime hover:underline hover:underline-offset-4">{label}</a>)}
        </nav>
        <RepoLink>GitHub</RepoLink>
      </div>
      <section id="official" aria-labelledby="official-title" className="shell pb-14">
        <div className="border-3 border-lime p-5 sm:p-7">
          <h2 id="official-title" className="font-display text-xl sm:text-2xl">Official links</h2>
          <OfficialLinks />
          <p className="mt-5 text-sm text-[#d8cff2]">The command-line tool is free and needs no wallet or token. Not financial advice. Not affiliated with Robinhood.</p>
        </div>
      </section>
    </footer>
  );
}
