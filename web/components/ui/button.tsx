import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'btn inline-flex min-h-12 shrink-0 items-center justify-center gap-2 px-6 whitespace-nowrap disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4.5 [&_svg]:shrink-0',
  {
    variants: { variant: { default: '', outline: 'btn--white', dark: 'btn--ink', coral: 'btn--coral', yellow: 'btn--yellow', sky: 'btn--sky' } },
    defaultVariants: { variant: 'default' },
  },
);

function Button({ className, variant, asChild = false, ...props }: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, className }))} {...props} />;
}

export { Button, buttonVariants };
