import { isCellBlocked, type EnrichedMapData } from './mapCatalog';

interface Node {
  col: number;
  row: number;
  g: number;
  f: number;
  parent: string | null;
}

function key(c: number, r: number): string {
  return `${c},${r}`;
}

/**
 * Deterministic A* grid pathfinding supporting 4-directional movement on isometric diamond cells.
 */
export function findGridPath(
  map: EnrichedMapData,
  start: [number, number],
  goal: [number, number],
  extraBlockedCells: Array<[number, number]> = []
): Array<[number, number]> {
  const [sc, sr] = start;
  const [gc, gr] = goal;
  if (sc === gc && sr === gr) return [];

  const extraSet = new Set(extraBlockedCells.map(([c, r]) => key(c, r)));
  if (isCellBlocked(map, gc, gr) || extraSet.has(key(gc, gr))) {
    return [];
  }

  const open = new Map<string, Node>();
  const closed = new Set<string>();
  const all = new Map<string, Node>();

  const startNode: Node = {
    col: sc,
    row: sr,
    g: 0,
    f: Math.abs(gc - sc) + Math.abs(gr - sr),
    parent: null
  };
  open.set(key(sc, sr), startNode);
  all.set(key(sc, sr), startNode);

  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];

  let iter = 0;
  while (open.size > 0 && iter < 1500) {
    iter++;
    let best: Node | null = null;
    for (const n of open.values()) {
      if (!best || n.f < best.f) best = n;
    }
    if (!best) break;
    const curKey = key(best.col, best.row);
    if (best.col === gc && best.row === gr) {
      const path: Array<[number, number]> = [];
      let trace: Node | undefined = best;
      while (trace && !(trace.col === sc && trace.row === sr)) {
        path.unshift([trace.col, trace.row]);
        trace = trace.parent ? all.get(trace.parent) : undefined;
      }
      return path;
    }

    open.delete(curKey);
    closed.add(curKey);

    for (const [dc, dr] of dirs) {
      const nc = best.col + dc;
      const nr = best.row + dr;
      const nk = key(nc, nr);
      if (closed.has(nk)) continue;
      if (isCellBlocked(map, nc, nr)) continue;
      if (extraSet.has(nk) && !(nc === gc && nr === gr)) continue;

      const g = best.g + 1;
      const existing = open.get(nk);
      if (!existing || g < existing.g) {
        const node: Node = {
          col: nc,
          row: nr,
          g,
          f: g + Math.abs(gc - nc) + Math.abs(gr - nr),
          parent: curKey
        };
        open.set(nk, node);
        all.set(nk, node);
      }
    }
  }

  return [];
}
