import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { WorldScene } from './WorldScene';

/**
 * Mounts Phaser 3 world once and keeps it continuously alive across React modal transitions.
 * Guards against modal/viewport resizes and WebGL context loss (B9).
 */
export function WorldCanvasHost() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || gameRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: el,
      width: el.clientWidth || 1280,
      height: el.clientHeight || 720,
      backgroundColor: '#292638',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      render: {
        antialias: true,
        pixelArt: false
      },
      scene: [WorldScene]
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            for (const entry of entries) {
              const w = Math.round(entry.contentRect.width);
              const h = Math.round(entry.contentRect.height);
              if (w > 0 && h > 0 && game.scale) {
                game.scale.resize(w, h);
              }
            }
          })
        : null;
    ro?.observe(el);

    const onContextRestored = () => {
      const ws = game.scene.getScene('WorldScene') as WorldScene | undefined;
      ws?.forceRecoverVisuals();
    };
    el.addEventListener('webglcontextrestored', onContextRestored, true);

    return () => {
      ro?.disconnect();
      el.removeEventListener('webglcontextrestored', onContextRestored, true);
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="phaser-world-host"
      className="world-canvas-host"
      aria-label="Hsiabo 2.5D 等距校園世界視窗"
    />
  );
}
