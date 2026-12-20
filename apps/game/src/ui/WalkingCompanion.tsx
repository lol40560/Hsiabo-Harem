import { useEffect, useState } from 'react';
import { AssetImage } from './components/AssetImage';

const COMPANION_ASSETS = {
  idle: 'characters/hsiabo/chibi/se/idle_00.png',
  walking: ['characters/hsiabo/chibi/se/walk_00.png', 'characters/hsiabo/chibi/se/walk_01.png']
};

export function WalkingCompanion({ energy, automated, reducedMotion, onPointerDown, onPointerMove, onPointerCancel, onClickCapture }: {
  energy: number;
  automated: boolean;
  reducedMotion: boolean;
  onPointerDown: React.PointerEventHandler<HTMLButtonElement>;
  onPointerMove: React.PointerEventHandler<HTMLButtonElement>;
  onPointerCancel: React.PointerEventHandler<HTMLButtonElement>;
  onClickCapture: React.MouseEventHandler<HTMLButtonElement>;
}) {
  const [position, setPosition] = useState(0);
  const [direction, setDirection] = useState(1);
  const [tick, setTick] = useState(0);
  const [message, setMessage] = useState(false);
  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setTick((value) => value + 1);
    }, energy < 30 ? 420 : 220);
    return () => window.clearInterval(timer);
  }, [energy, reducedMotion]);
  useEffect(() => {
    if (tick % 35 > 27 || reducedMotion) return;
    setPosition((value) => {
      const next = value + direction * 2;
      if (next >= 100 || next <= 0) {
        setDirection(next >= 100 ? -1 : 1);
        return Math.max(0, Math.min(100, next));
      }
      return next;
    });
  }, [tick, direction, reducedMotion]);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(false), 2600);
    return () => window.clearTimeout(timer);
  }, [message]);
  const idle = reducedMotion || tick % 35 > 27;
  return (
    <div className="companion-track" aria-label="場景小人">
      <div className="companion-position" style={{ left: `${position}%` }}>
        {message && <span className="companion-speech" role="status">{energy < 30 ? '先休息一下吧。' : automated ? '交給我吧！' : '今天也一起加油。'}</span>}
        <button type="button" aria-label="和 Hsiabo 打招呼" onClick={() => setMessage(true)}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerCancel={onPointerCancel} onClickCapture={onClickCapture}
          className={`companion-button ${energy < 30 ? 'is-tired' : ''}`}>
          <AssetImage logicalKey={idle ? COMPANION_ASSETS.idle : COMPANION_ASSETS.walking[tick % 2]}
            alt="" style={{ transform: direction < 0 ? 'scaleX(-1)' : undefined }} />
        </button>
      </div>
    </div>
  );
}
