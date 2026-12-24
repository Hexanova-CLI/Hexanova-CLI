import { Circle, CircleCheck, CircleDashed } from 'lucide-react';
import { Art, Slash } from '@/components/paper';
import { readSupport, type Status, type SupportRow } from '@/lib/support';
import { cn } from '@/lib/utils';

const ICON = { Tested: CircleCheck, Experimental: Circle, Planned: CircleDashed };
const CHIP: Record<Status, string> = { Tested: 'bg-lime', Experimental: 'bg-yellow', Planned: 'bg-[#d9ceff]' };
const MEANING: Record<Status, string> = {
  Tested: 'Checked in real use.',
  Experimental: 'Code and automated tests exist. The full path has not been checked on real hardware.',
  Planned: 'Not written yet.',
};

function Chip({ status }: { status: Status }) {
  const Icon = ICON[status];
  return <span className={cn('inline-flex items-center gap-1.5 -rotate-2 rounded-sm border-2 border-foreground px-2.5 py-0.5 text-sm font-extrabold', CHIP[status])}><Icon aria-hidden="true" className="size-4" />{status}</span>;
}

function Rows({ heading, rows }: { heading: string; rows: SupportRow[] }) {
  return (
    <tbody className="block md:table-row-group">
      <tr className="block md:table-row"><th colSpan={3} scope="colgroup" className="block bg-foreground px-5 py-3 text-left font-extrabold text-white md:table-cell">{heading}</th></tr>
      {rows.map(({ name, status, notes }) => (
        <tr key={name} className="grid justify-items-start gap-2 border-t-2 px-5 py-4 transition-colors duration-200 hover:bg-[#f4ffd2] md:table-row">
          <th scope="row" className="text-left font-extrabold md:w-[36%] md:px-5 md:py-4 md:align-top">{name}</th>
          <td className="md:w-44 md:py-4 md:align-top"><Chip status={status} /></td>
          <td className="text-soft md:px-5 md:py-4 md:align-top">{notes}</td>
        </tr>
      ))}
    </tbody>
  );
}

export function Support() {
  return (
    <section id="support" className="tone"><div className="shell grid gap-12 py-24 lg:grid-cols-[21rem_1fr]">
      <div className="rise lg:sticky lg:top-40 lg:self-start">
        <h2>What works, and <Slash>how sure</Slash> we are</h2>
        <dl className="mt-8 grid gap-4">
          {(Object.keys(MEANING) as Status[]).map((s) => (
            <div key={s}><dt><Chip status={s} /></dt><dd className="mt-1.5 text-soft">{MEANING[s]}</dd></div>
          ))}
        </dl>
        <Art name="clipboard" sizes="13rem" className="bob mt-8 hidden h-auto w-48 lg:block" />
      </div>
      <div className="panel self-start overflow-hidden">
        <table className="block w-full border-collapse md:table">
          <caption className="sr-only">Support status by operating system and agent</caption>
          <thead className="sr-only"><tr><th scope="col">Name</th><th scope="col">Status</th><th scope="col">Notes</th></tr></thead>
          <Rows heading="Operating systems" rows={readSupport('os')} />
          <Rows heading="Agents" rows={readSupport('agents')} />
        </table>
      </div>
    </div></section>
  );
}
