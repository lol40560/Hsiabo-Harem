import { useEffect, useRef } from 'react';
import { SakuraButton } from './SakuraButton';

export interface SakuraConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export function SakuraConfirmDialog({
  open,
  title,
  message,
  confirmLabel = '確認',
  cancelLabel = '取消',
  tone = 'default',
  onConfirm,
  onCancel
}: SakuraConfirmDialogProps) {
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement;
    cancelBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const target = document.activeElement === cancelBtnRef.current ? confirmBtnRef.current : cancelBtnRef.current;
        target?.focus();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="sakura-confirm-backdrop"
      data-testid="sakura-confirm-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="sakura-confirm-title"
      onClick={onCancel}
    >
      <div className="sakura-confirm-card" onClick={(e) => e.stopPropagation()}>
        <h3 id="sakura-confirm-title" style={{ margin: 0, fontSize: 16 }}>
          {title}
        </h3>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, opacity: 0.9 }}>{message}</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <SakuraButton
            ref={cancelBtnRef}
            variant="secondary"
            size="sm"
            data-testid="sakura-confirm-cancel"
            onClick={onCancel}
          >
            {cancelLabel}
          </SakuraButton>
          <SakuraButton
            ref={confirmBtnRef}
            variant={tone === 'danger' ? 'danger' : 'primary'}
            size="sm"
            data-testid="sakura-confirm-accept"
            onClick={onConfirm}
          >
            {confirmLabel}
          </SakuraButton>
        </div>
      </div>
    </div>
  );
}
