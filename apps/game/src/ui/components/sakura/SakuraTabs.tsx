import type { ReactNode } from 'react';

export interface SakuraTabItem<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
  testId?: string;
}

export interface SakuraTabsProps<T extends string> {
  items: Array<SakuraTabItem<T>>;
  activeId: T;
  onSelect: (id: T) => void;
  ariaLabel: string;
}

export function SakuraTabs<T extends string>({
  items,
  activeId,
  onSelect,
  ariaLabel
}: SakuraTabsProps<T>) {
  return (
    <div className="sakura-tabs" role="tablist" aria-label={ariaLabel}>
      {items.map((item) => {
        const selected = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            data-testid={item.testId}
            className={`sakura-tab ${selected ? 'active' : ''}`}
            onClick={() => onSelect(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && <span className="sakura-tab-count">{item.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}
