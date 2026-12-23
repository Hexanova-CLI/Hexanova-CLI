import fs from 'node:fs';
import path from 'node:path';

export type Status = 'Tested' | 'Experimental' | 'Planned';
export type SupportRow = { name: string; status: Status; notes: string };
const STATUSES: string[] = ['Tested', 'Experimental', 'Planned'];

/** Read a support table from the repository README at build time, so the site cannot drift from it. */
export function readSupport(section: 'os' | 'agents'): SupportRow[] {
  const readme = fs.readFileSync(path.join(process.cwd(), '..', 'README.md'), 'utf8');
  const body = readme.split(`<!-- support:${section} -->`)[1]?.split(`<!-- /support:${section} -->`)[0];
  if (!body) throw new Error(`README.md has no support:${section} table.`);
  return body.trim().split('\n').slice(2).map((line) => {
    const [name, status, notes] = line.split('|').slice(1, -1).map((cell) => cell.trim().replaceAll('`', ''));
    if (!STATUSES.includes(status)) throw new Error(`Unknown status "${status}" in the README support table.`);
    return { name, status: status as Status, notes };
  });
}
