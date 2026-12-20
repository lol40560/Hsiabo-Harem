import { Fragment } from 'react';
import { getDayIndex } from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';
import { getPlayerFacingNextEvent } from '../hudLocalization';

export function GuidanceText({ text }: { text: string }) {
  const state = useGameStore((s) => s.gameState);
  if (!state) return <>{text}</>;
  const next = getPlayerFacingNextEvent(state);
  const hints = new Set<string>();
  if (getDayIndex(state.virtualMinute) === 1 && !state.completedScenes['common.02']) {
    ['校門', '學校', '早自習'].forEach((hint) => hints.add(hint));
  }
  if (next && next.day === getDayIndex(state.virtualMinute)) {
    if (next.locationLabel && next.locationLabel.length >= 2) hints.add(next.locationLabel);
    if (next.title.length >= 2) hints.add(next.title);
  }
  if (hints.size === 0) return <>{text}</>;
  const escaped = [...hints].sort((a, b) => b.length - a.length)
    .map((hint) => hint.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const parts = text.split(new RegExp(`(${escaped.join('|')})`, 'g'));
  return <>{parts.map((part, index) =>
    hints.has(part) ? <mark className="guidance-highlight" key={index}>{part}</mark> : <Fragment key={index}>{part}</Fragment>
  )}</>;
}
