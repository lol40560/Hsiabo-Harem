import type { HTMLAttributes, ReactNode } from 'react';

export type SakuraBadgeTone = 'neutral' | 'sakura' | 'sky' | 'gold' | 'warn' | 'success';

export interface SakuraBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: SakuraBadgeTone;
  children: ReactNode;
}

export function SakuraBadge({
  tone = 'neutral',
  className = '',
  children,
  ...rest
}: SakuraBadgeProps) {
  return (
    <span className={`sakura-stamp sakura-stamp-${tone} ${className}`.trim()} {...rest}>
      {children}
    </span>
  );
}
