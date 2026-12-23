'use client';

import * as React from 'react';
import { Accordion as AccordionPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

const Accordion = AccordionPrimitive.Root;

const Paw = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
    <path d="M20 19c6 0 11 6 11 11 0 4-3 6-6 5-3-.8-7-.8-10 0-3 1-6-1-6-5 0-5 5-11 11-11z" /><ellipse cx="7" cy="18" rx="4" ry="5.500" /><ellipse cx="15" cy="9.500" rx="4" ry="6" /><ellipse cx="25" cy="9.500" rx="4" ry="6" /><ellipse cx="33" cy="18" rx="4" ry="5.500" />
  </svg>
);

/** The question is a balloon; the answer slides out underneath it. */
function AccordionItem({ question, children, value }: { question: string; value: string; children: React.ReactNode }) {
  return (
    <AccordionPrimitive.Item value={value} data-slot="accordion-item" className="group/item mt-4 first:mt-0">
      <AccordionPrimitive.Header>
        <AccordionPrimitive.Trigger className={cn('panel group flex min-h-16 w-full items-center justify-between gap-5 px-5 py-4 text-left text-lg leading-snug font-extrabold transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-[#f4ffd2] active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0_var(--ink)] data-[state=open]:bg-lime')}>
          {question}
          <Paw className="size-8 shrink-0 fill-foreground transition-transform duration-300 group-hover:-rotate-12 group-data-[state=open]:rotate-180" />
        </AccordionPrimitive.Trigger>
      </AccordionPrimitive.Header>
      <AccordionPrimitive.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
        <div className="mx-3 mb-2 max-w-[64ch] border-l-4 border-foreground py-4 pr-2 pl-5 text-soft">{children}</div>
      </AccordionPrimitive.Content>
    </AccordionPrimitive.Item>
  );
}

export { Accordion, AccordionItem };
