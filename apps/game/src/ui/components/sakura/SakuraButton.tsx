import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

export type SakuraButtonVariant = 'primary' | 'secondary' | 'paper' | 'ghost' | 'danger';
export type SakuraButtonSize = 'sm' | 'md' | 'touch';

export interface SakuraButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: SakuraButtonVariant;
  size?: SakuraButtonSize;
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
}

export function SakuraButton({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ref,
  children,
  ...rest
}: SakuraButtonProps) {
  const variantClass =
    variant === 'primary'
      ? 'sakura-btn-primary'
      : variant === 'paper'
      ? 'sakura-btn-paper'
      : variant === 'ghost'
      ? 'sakura-btn-ghost'
      : variant === 'danger'
      ? 'sakura-btn-danger'
      : 'sakura-btn-secondary';

  const sizeClass =
    size === 'sm' ? 'sakura-btn-sm' : size === 'touch' ? 'sakura-btn-touch' : 'sakura-btn-md';

  return (
    <button
      ref={ref}
      type={type}
      className={`sakura-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
