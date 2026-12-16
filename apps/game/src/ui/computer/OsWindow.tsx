import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';

export interface OsWindowState {
  id: string;
  title: string;
  icon: ReactNode;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
}

interface OsWindowProps {
  win: OsWindowState;
  focused: boolean;
  workspaceRef: React.RefObject<HTMLDivElement | null>;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  children: ReactNode;
}

function clampPosition(
  nextX: number,
  nextY: number,
  winWidth: number,
  winHeight: number,
  bounds: { width: number; height: number }
): { x: number; y: number } {
  const maxX = Math.max(8, bounds.width - Math.min(winWidth, bounds.width - 8) - 8);
  const maxY = Math.max(8, bounds.height - Math.min(winHeight, bounds.height - 8) - 8);
  return {
    x: Math.max(8, Math.min(nextX, maxX)),
    y: Math.max(8, Math.min(nextY, maxY))
  };
}

export function OsWindow({
  win,
  focused,
  workspaceRef,
  onFocus,
  onMove,
  onMinimize,
  onToggleMaximize,
  onClose,
  children
}: OsWindowProps) {
  const dragRef = useRef<{
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [compactViewport, setCompactViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 900
  );

  useEffect(() => {
    const onResize = () => {
      setCompactViewport(window.innerWidth < 900);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || win.maximized || compactViewport) return;
      const rect = workspaceRef.current?.getBoundingClientRect();
      const bounds = rect
        ? { width: rect.width, height: rect.height }
        : { width: 1080, height: 680 };
      const dx = e.clientX - drag.startClientX;
      const dy = e.clientY - drag.startClientY;
      const clamped = clampPosition(drag.origX + dx, drag.origY + dy, win.width, win.height, bounds);
      onMove(clamped.x, clamped.y);
    };

    const handlePointerUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [compactViewport, onMove, win.height, win.maximized, win.width, workspaceRef]);

  if (win.minimized) {
    return null;
  }

  return (
    <section
      className={`s3-os-window ${focused ? 'focused' : ''} ${win.maximized ? 'maximized' : ''}`}
      data-testid={`computer-window-${win.id}`}
      style={
        compactViewport
          ? { zIndex: win.zIndex }
          : {
              left: `${win.x}px`,
              top: `${win.y}px`,
              width: `${win.width}px`,
              height: `${win.height}px`,
              zIndex: win.zIndex
            }
      }
      onMouseDown={onFocus}
    >
      <header
        className="s3-os-window-titlebar"
        data-testid={`computer-window-titlebar-${win.id}`}
        onDoubleClick={() => {
          if (!compactViewport) onToggleMaximize();
        }}
        onPointerDown={(e) => {
          if (compactViewport || win.maximized) return;
          if ((e.target as HTMLElement).closest('button')) return;
          onFocus();
          dragRef.current = {
            startClientX: e.clientX,
            startClientY: e.clientY,
            origX: win.x,
            origY: win.y
          };
        }}
      >
        <div className="s3-os-window-title">
          {win.icon}
          <span>{win.title}</span>
        </div>
        <div className="s3-os-window-controls">
          <button
            type="button"
            className="s3-os-win-ctrl"
            data-testid={`computer-win-min-${win.id}`}
            aria-label={`最小化 ${win.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onMinimize();
            }}
          >
            <Minus size={13} />
          </button>
          {!compactViewport && (
            <button
              type="button"
              className="s3-os-win-ctrl"
              data-testid={`computer-win-max-${win.id}`}
              aria-label={win.maximized ? `還原 ${win.title}` : `最大化 ${win.title}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleMaximize();
              }}
            >
              {win.maximized ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          )}
          <button
            type="button"
            className="s3-os-win-ctrl close"
            data-testid={`computer-win-close-${win.id}`}
            aria-label={`關閉 ${win.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
          >
            <X size={13} />
          </button>
        </div>
      </header>
      <div className="s3-os-window-content">{children}</div>
    </section>
  );
}
