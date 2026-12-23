import { memo, type ReactNode } from 'react';
import art from '@/lib/art.json';
import { cn } from '@/lib/utils';

/* The small pieces every section shares: pictures, headline slashes, panels, balloons and speed lines. */

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export type ArtName = keyof typeof art;

/** A picture from public/art (made by scripts/art.py). Decorative by default: what it shows must also be written next to it. */
export const Art = memo(function Art({ name, sizes, alt = '', eager = false, first = false, className }: { name: ArtName; sizes: string; alt?: string; eager?: boolean; /** Ask for this one before the others. */ first?: boolean; className?: string }) {
  const { w, h, at } = art[name];
  const url = (width: number) => `${base}/art/${name}-${width}.webp`;
  return (
    <img
      src={url(at[1])} srcSet={at.map((width) => `${url(width)} ${width}w`).join(', ')} sizes={sizes}
      width={w} height={h} alt={alt} draggable={false}
      loading={eager || first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined} decoding="async"
      className={className}
    />
  );
});

export const Slash = ({ children }: { children: ReactNode }) => <span className="slash">{children}</span>;

export type Tone = 'coral' | 'lilac' | 'lime' | 'sky' | 'plain';

export function Frame({ tone, cap, children, className, bodyClassName }: { tone: Tone; cap: string; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <div className={cn('frame', `tone-${tone}`, className)}>
      <span className={cn('frame__cap', cap.includes('/') && 'font-mono text-sm')}>{cap}</span>
      <div className={cn('frame__body p-6 pt-9', bodyClassName)}>{children}</div>
    </div>
  );
}

/* Comic focus lines: wedges that point at the middle. */
const LINES = Array.from({ length: 64 }, (_, i) => {
  const a = (i / 64) * Math.PI * 2 + (i % 3) * 0.03;
  const near = 30 + ((i * 37) % 17), wide = 0.008 + ((i * 13) % 7) * 0.003;
  const at = (r: number, b: number) => `${(50 + r * Math.cos(b)).toFixed(1)} ${(50 + r * Math.sin(b)).toFixed(1)}`;
  return `M${at(near, a)}L${at(90, a - wide)}L${at(90, a + wide)}z`;
}).join('');

export function FocusLines({ className, color = '#fff' }: { className?: string; color?: string }) {
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className={cn('pointer-events-none absolute inset-0 size-full', className)}><path d={LINES} fill={color} /></svg>;
}

/** Kuro's face, used for slider thumbs and small marks. */
export const CatFace = memo(function CatFace({ className }: { className?: string }) {
  return (
    <svg viewBox="0 -1 48 46" aria-hidden="true" className={className}>
      <path d="M6 3 17 10q7-2 14 0L42 3q3 11 1 19c0 12-8 19-19 19S5 34 5 22Q3 14 6 3z" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
      <path d="M6 3 17 10q7-2 14 0L42 3q3 11 1 19c0 12-8 19-19 19S5 34 5 22Q3 14 6 3z" fill="#2a1f45" stroke="#1c1233" strokeWidth="3" strokeLinejoin="round" />
      <path d="M9.500 8.500 15 12l-5 5zM38.500 8.500 33 12l5 5z" fill="#ff7d6e" />
      <g className="catface__eyes"><ellipse cx="15.500" cy="23" rx="5.500" ry="6.500" fill="#ffcb45" /><ellipse cx="32.500" cy="23" rx="5.500" ry="6.500" fill="#ffcb45" /><ellipse cx="16" cy="23" rx="2" ry="5" fill="#1c1233" /><ellipse cx="32" cy="23" rx="2" ry="5" fill="#1c1233" /></g>
      <path d="M22 31h4l-2 2z" fill="#ff7d6e" />
    </svg>
  );
});

/** Points of light that drift upward. */
export const Motes = ({ n = 12, className }: { n?: number; className?: string }) => (
  <div aria-hidden="true" className={cn('motes', className)}>
    {Array.from({ length: n }, (_, i) => <i key={i} style={{ left: `${(i * 61.8 + 7) % 100}%`, animationDelay: `${-(i * 1.7) % 11}s`, animationDuration: `${8 + (i % 4) * 2}s`, scale: String(0.5 + (i % 3) * 0.35) }} />)}
  </div>
);
