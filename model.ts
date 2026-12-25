export type Item = { id: string; name: string; image?: string; score?: number; notes: string };
export type Tier = { id: string; name: string; color: string; min: number; items: Item[] };
export type Board = { id: string; title: string; tiers: Tier[]; pool: Item[] };
export type Data = { version: 1; boards: Board[] };

export const uid = () => Math.random().toString(36).slice(2, 10);
const defaults: [string, string, number][] = [['S+','#f0718b',95],['S','#f29e6d',85],['A','#e9c46a',75],['B','#90c978',60],['C','#62bfae',45],['D','#6f9fe0',30],['F','#a18ad6',0]];
export const newBoard = (title = 'Untitled ranking'): Board => ({ id: uid(), title, pool: [], tiers: defaults.map(([name, color, min]) => ({ id: uid(), name, color, min, items: [] })) });

export const tierFor = (tiers: Tier[], score: number) => [...tiers].sort((a, b) => b.min - a.min).find(t => score >= t.min);

/** Move an item to a tier (or 'pool'), before `beforeId` or at the end. */
export function move(b: Board, itemId: string, to: string, beforeId?: string): Board {
  const item = [...b.pool, ...b.tiers.flatMap(t => t.items)].find(i => i.id === itemId);
  if (!item || itemId === beforeId || (to !== 'pool' && !b.tiers.some(t => t.id === to))) return b;
  const place = (list: Item[], here: boolean) => {
    const out = list.filter(i => i.id !== itemId);
    if (here) { const at = out.findIndex(i => i.id === beforeId); out.splice(at < 0 ? out.length : at, 0, item); }
    return out;
  };
  return { ...b, pool: place(b.pool, to === 'pool'), tiers: b.tiers.map(t => ({ ...t, items: place(t.items, t.id === to) })) };
}

/** Place every scored item by score, highest first. Unscored items stay put. */
export function rankByScore(b: Board): Board {
  const scored = [...b.pool, ...b.tiers.flatMap(t => t.items)].filter(i => i.score !== undefined).sort((a, c) => c.score! - a.score!);
  return scored.reduce((acc, i) => { const t = tierFor(acc.tiers, i.score!); return t ? move(acc, i.id, t.id) : acc; }, b);
}

export function isData(d: unknown): d is Data {
  const x = d as Data;
  const str = (v: unknown) => typeof v === 'string';
  const item = (i: Item) => !!i && str(i.id) && str(i.name) && str(i.notes)
    && (i.image === undefined || (str(i.image) && i.image.startsWith('data:image/')))
    && (i.score === undefined || Number.isFinite(i.score));
  const list = (l: unknown) => Array.isArray(l) && l.every(item);
  return !!x && x.version === 1 && Array.isArray(x.boards) && x.boards.every(b => !!b && str(b.id) && str(b.title) && list(b.pool)
    && Array.isArray(b.tiers) && b.tiers.every(t => !!t && str(t.id) && str(t.name) && str(t.color) && Number.isFinite(t.min) && list(t.items)));
}
