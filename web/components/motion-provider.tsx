'use client';

import type { ReactNode } from 'react';
import { LazyMotion, MotionConfig } from 'motion/react';

const EVENTS = ['pointerdown', 'keydown', 'scroll'] as const;

/** Nothing above the fold needs Motion, so load it on the first interaction and keep startup short. */
const features = async () => {
  await new Promise<void>((resolve) => {
    const start = () => {
      EVENTS.forEach((name) => window.removeEventListener(name, start));
      document.documentElement.dataset.active = ''; // Lays out every section, so menu links land exactly. See globals.css.
      resolve();
    };
    EVENTS.forEach((name) => window.addEventListener(name, start, { passive: true }));
  });
  return (await import('@/lib/motion-features')).default;
};

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.24, ease: 'easeOut' }}>{children}</MotionConfig>
    </LazyMotion>
  );
}
