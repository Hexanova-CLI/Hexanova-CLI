import { Art, Slash } from '@/components/paper';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="tone"><div className="shell flex min-h-svh flex-col items-start justify-center py-24">
      <Art name="faq" sizes="14rem" className="w-56" />
      <h1 className="mt-6">Nobody is <Slash>awake here</Slash></h1>
      <p className="mt-4 text-lg text-soft">This page does not exist. The address may be old or mistyped.</p>
      <Button asChild className="mt-8"><a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/`}>Go to the home page</a></Button>
    </div></main>
  );
}
