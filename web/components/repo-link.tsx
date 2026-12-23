import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { repoUrl } from '@/lib/site';

export function RepoLink({ path = '', children, variant = 'outline' }: { path?: string; children: string; variant?: 'default' | 'outline' }) {
  if (!repoUrl)
    return (
      <span className="inline-flex min-h-11 items-center px-2 font-bold opacity-90">
        {children}: coming soon
      </span>
    );
  return (
    <Button asChild variant={variant}>
      <a href={repoUrl + path} className="group">
        {children}
        <ArrowUpRight aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </a>
    </Button>
  );
}
