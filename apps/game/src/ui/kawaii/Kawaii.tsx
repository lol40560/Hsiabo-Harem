import type { ReactNode } from 'react';

/** Falling sakura petals (pure CSS, decorative). */
export function PetalLayer() {
  return (
    <div className="k-petals" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}

export function WashiTape({
  tone,
  style
}: {
  tone?: 'sky' | 'butter' | 'mint';
  style?: React.CSSProperties;
}) {
  return <span className={`k-washi ${tone ? `is-${tone}` : ''}`} style={style} aria-hidden="true" />;
}

export function Sticker({
  children,
  tone,
  tiltRight
}: {
  children: ReactNode;
  tone?: 'pink' | 'sky' | 'mint' | 'lav';
  tiltRight?: boolean;
}) {
  return (
    <span className={`k-sticker ${tone ? `is-${tone}` : ''} ${tiltRight ? 'is-tilt-r' : ''}`}>
      {children}
    </span>
  );
}

/** Heart gauge, 0..max hearts (supports half hearts). Qualitative only; never shows raw numbers. */
export function HeartGauge({
  value,
  max = 5,
  label
}: {
  value: number;
  max?: number;
  label?: string;
}) {
  const hearts = Array.from({ length: max }, (_, i) => {
    const remain = value - i;
    const cls = remain >= 1 ? 'is-on' : remain >= 0.5 ? 'is-half' : '';
    return (
      <span key={i} className={`k-heart ${cls}`}>
        ♥
      </span>
    );
  });
  return (
    <span className="k-hearts" role="img" aria-label={label ?? `親密度 ${value} / ${max}`}>
      {hearts}
    </span>
  );
}

export function TypingDots() {
  return (
    <span className="k-typing" aria-label="對方輸入中">
      <i />
      <i />
      <i />
    </span>
  );
}

export function RibbonTitle({ children }: { children: ReactNode }) {
  return <span className="k-ribbon">{children}</span>;
}
