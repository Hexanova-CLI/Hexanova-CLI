'use client';

import * as React from 'react';
import { Slider as SliderPrimitive } from 'radix-ui';
import { CatFace } from '@/components/paper';
import { cn } from '@/lib/utils';

type Props = Omit<React.ComponentProps<typeof SliderPrimitive.Root>, 'value' | 'onValueChange'> & {
  value: number;
  onValueChange: (value: number) => void;
  label: string;
  /** What a screen reader says instead of the bare number. */
  valueText: string;
};

function Slider({ className, value, onValueChange, label, valueText, ...props }: Props) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      value={[value]}
      onValueChange={([next]) => onValueChange(next)}
      className={cn('group relative flex h-11 w-full cursor-pointer touch-none items-center select-none', className)}
      {...props}
    >
      <SliderPrimitive.Track data-slot="slider-track" className="relative h-4 grow -skew-x-12 overflow-hidden border-[3px] border-foreground bg-white">
        <SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-lime" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        data-slot="slider-thumb"
        aria-label={label}
        aria-valuetext={valueText}
        className="relative block w-10 rounded-full transition-transform duration-200 before:absolute before:-inset-1 hover:-translate-y-1 hover:-rotate-6 active:scale-90"
      >
        <CatFace className="w-full" />
      </SliderPrimitive.Thumb>
    </SliderPrimitive.Root>
  );
}

export { Slider };
