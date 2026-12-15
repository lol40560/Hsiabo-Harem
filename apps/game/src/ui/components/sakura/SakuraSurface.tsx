import type { HTMLAttributes, ReactNode } from 'react';
import type { ThemeFamily } from '../../theme/themeResolver';

export type SakuraSurfaceKind = 'hud' | 'card' | 'paper' | 'notebook' | 'album';

export interface SakuraSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  kind?: SakuraSurfaceKind;
  themeFamily?: ThemeFamily;
  children: ReactNode;
}

export function SakuraSurface({
  kind = 'card',
  themeFamily,
  className = '',
  children,
  ...rest
}: SakuraSurfaceProps) {
  return (
    <div
      data-theme-family={themeFamily}
      className={`sakura-surface sakura-surface-${kind} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
