export interface SakuraMeterProps {
  value: number;
  max?: number;
  label: string;
  compact?: boolean;
  lowThreshold?: number;
  tone?: 'energy' | 'sakura' | 'sky' | 'gold';
}

export function SakuraMeter({
  value,
  max = 100,
  label,
  compact = false,
  lowThreshold = 20,
  tone = 'energy'
}: SakuraMeterProps) {
  const clamped = Math.max(0, Math.min(max, value));
  const pct = max > 0 ? Math.round((clamped / max) * 100) : 0;
  const isLow = clamped <= lowThreshold;

  return (
    <div
      className={`sakura-meter ${compact ? 'compact' : ''} ${isLow ? 'is-low' : ''}`.trim()}
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <div className="sakura-meter-track">
        <div
          className={`sakura-meter-fill tone-${isLow ? 'danger' : tone}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="sakura-meter-value num-tabular">
        {clamped}
        {!compact && <span className="sakura-meter-max">/{max}</span>}
      </span>
    </div>
  );
}
