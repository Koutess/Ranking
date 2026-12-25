import { describe, it, expect } from 'vitest';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { newBoard, move, rankByScore, tierFor, isData, Data } from '../src/shared/model';
import { load, save } from '../src/main/storage';

const sample = () => { const b = newBoard(); b.pool = [{ id: 'a', name: 'A', notes: '', score: 50 }, { id: 'b', name: 'B', notes: '', score: 96 }]; return b; };
describe('ranking', () => {
  it('converts scores at boundaries', () => { const t = newBoard().tiers; expect([100, 95, 94, 0].map(s => tierFor(t, s)!.name)).toEqual(['S+', 'S+', 'S', 'F']); });
  it('moves and reorders without losing items', () => {
    const b = sample(), t = b.tiers[0].id;
    const r = move(move(b, 'a', t), 'b', t, 'a');
    expect(r.tiers[0].items.map(i => i.id)).toEqual(['b', 'a']);
    expect(move(r, 'a', 'missing')).toBe(r);
  });
  it('ranks by score', () => { const r = rankByScore(sample()); expect(r.tiers[0].items[0].id).toBe('b'); expect(r.pool).toEqual([]); });
  it('rejects bad imports', () => { expect(isData({ version: 1, boards: [{}] })).toBe(false); });
});
describe('storage', () => {
  it('persists, and recovers from corruption using the backup', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-')), d: Data = { version: 1, boards: [sample()] };
    save(dir, d); save(dir, d); expect(load(dir)).toEqual(d);
    fs.writeFileSync(path.join(dir, 'data.json'), '{bad');
    expect(load(dir)).toEqual(d);
    expect(() => save(dir, { nope: 1 })).toThrow();
  });
});
