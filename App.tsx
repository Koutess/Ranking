import { useEffect, useRef, useState, DragEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { Board, Data, Item, isData, move, newBoard, rankByScore, uid } from '../shared/model';
import './style.css';

declare global { interface Window { studio: { load(): Promise<Data>; save(d: Data): Promise<void> } } }
type Hist = { past: Data[]; now: Data; future: Data[]; key?: string };

const shrink = async (file: File) => {
  const bmp = await createImageBitmap(file), k = Math.min(1, 256 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, bmp.width * k); c.height = Math.max(1, bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return c.toDataURL('image/webp', 0.85);
};

function App() {
  const [h, setH] = useState<Hist>();
  const [current, setCurrent] = useState('');
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const loaded = useRef<Data>(undefined);

  useEffect(() => { window.studio.load().then(d => { loaded.current = d; setH({ past: [], now: d, future: [] }); }, () => setError('Your saved data could not be read. Nothing was overwritten; see Troubleshooting in the README.')); }, []);
  useEffect(() => { if (h && h.now !== loaded.current) window.studio.save(h.now).then(() => setError(''), () => setError('Saving failed. Export a copy now.')); }, [h?.now]);

  /** Edits sharing a key (typing in one field) collapse into one undo step. */
  const commit = (fn: (d: Data) => Data, key?: string) => setH(s => {
    if (!s) return s; const now = fn(s.now);
    return { past: key && key === s.key ? s.past : [...s.past.slice(-99), s.now], now, future: [], key };
  });
  const undo = () => setH(s => s && s.past.length ? { past: s.past.slice(0, -1), now: s.past[s.past.length - 1], future: [s.now, ...s.future] } : s);
  const redo = () => setH(s => s && s.future.length ? { past: [...s.past, s.now], now: s.future[0], future: s.future.slice(1) } : s);
  const create = () => { const b = newBoard(); commit(d => ({ ...d, boards: [...d.boards, b] })); setCurrent(b.id); setQuery(''); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected('');
      if (!e.ctrlKey || (e.target as HTMLElement).matches('input, textarea')) return;
      const k = e.key.toLowerCase();
      if (k === 'z') undo(); else if (k === 'y') redo(); else if (k === 'n') create();
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });

  if (!h) return <main>{error || 'Loading…'}</main>;
  const board = h.now.boards.find(b => b.id === current) ?? h.now.boards[0];
  const edit = (fn: (b: Board) => Board, key?: string) => commit(d => ({ ...d, boards: d.boards.map(b => b.id === board.id ? fn(b) : b) }), key);
  const all = board ? [...board.pool, ...board.tiers.flatMap(t => t.items)] : [];
  const item = all.find(i => i.id === selected);
  const patch = (p: Partial<Item>, key?: string) => edit(b => {
    const f = (l: Item[]) => l.map(i => i.id === selected ? { ...i, ...p } : i);
    return { ...b, pool: f(b.pool), tiers: b.tiers.map(t => ({ ...t, items: f(t.items) })) };
  }, key);
  const add = (items: Item[]) => edit(b => ({ ...b, pool: [...b.pool, ...items] }));
  const drop = (to: string, before?: string) => (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); const id = e.dataTransfer.getData('item'); if (id) edit(b => move(b, id, to, before)); };
  const tile = (i: Item, zone: string) => (
    <button key={i.id} className={'tile' + (i.id === selected ? ' on' : '') + (query && !`${i.name} ${i.notes}`.toLowerCase().includes(query.toLowerCase()) ? ' dim' : '')}
      draggable onDragStart={e => e.dataTransfer.setData('item', i.id)} onDragOver={e => e.preventDefault()} onDrop={drop(zone, i.id)} onClick={() => setSelected(i.id)} title={i.name}>
      {i.image && <img src={i.image} alt="" />}<span>{i.name}</span>
    </button>);

  const exportJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(h.now)], { type: 'application/json' })); a.download = 'ranking-studio-backup.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const importJson = async (f: File) => {
    try {
      const d: unknown = JSON.parse(await f.text()); if (!isData(d)) throw new Error();
      commit(old => ({ ...old, boards: [...old.boards, ...d.boards.map(b => ({ ...b, id: uid() }))] })); setError('');
    } catch { setError('That file is not a Ranking Studio export. Nothing changed.'); }
  };
  const picker = (label: string, accept: string, on: (f: File[]) => void) => (
    <label className="button">{label}<input type="file" hidden multiple accept={accept} onChange={e => { on([...e.target.files!]); e.target.value = ''; }} /></label>);

  return <>
    <nav>
      <h1>Ranking Studio</h1>
      <button onClick={create}>New ranking</button>
      {h.now.boards.map(b => <button key={b.id} className={b === board ? 'on' : ''} onClick={() => { setCurrent(b.id); setSelected(''); }}>{b.title || 'Untitled'}</button>)}
      <footer>{picker('Import', '.json', f => f.forEach(importJson))}<button onClick={exportJson}>Export all</button></footer>
    </nav>
    <main>
      {error && <p role="alert">{error}</p>}
      {!board ? <p>No rankings yet. Choose “New ranking” to start.</p> : <>
        <header>
          <input className="title" aria-label="Board title" value={board.title} onChange={e => edit(b => ({ ...b, title: e.target.value }), 'title' + board.id)} />
          <input placeholder="Search items" value={query} onChange={e => setQuery(e.target.value)} />
          <button onClick={undo} disabled={!h.past.length} title="Ctrl+Z">Undo</button>
          <button onClick={redo} disabled={!h.future.length} title="Ctrl+Y">Redo</button>
          <button onClick={() => { const c = { ...structuredClone(board), id: uid(), title: board.title + ' copy' }; commit(d => ({ ...d, boards: [...d.boards, c] })); setCurrent(c.id); }}>Duplicate</button>
          <button onClick={() => confirm(`Delete “${board.title}”?`) && commit(d => ({ ...d, boards: d.boards.filter(b => b.id !== board.id) }))}>Delete board</button>
        </header>
        {board.tiers.map((t, n) => {
          const set = (p: object, k: string) => edit(b => ({ ...b, tiers: b.tiers.map(x => x.id === t.id ? { ...x, ...p } : x) }), k + t.id);
          return <section key={t.id}>
            <div className="label" style={{ background: t.color }}>
              <input aria-label="Tier name" value={t.name} onChange={e => set({ name: e.target.value }, 'name')} />
              <div>
                <input type="color" aria-label="Tier color" value={t.color} onChange={e => set({ color: e.target.value }, 'color')} />
                <input type="number" aria-label="Minimum score" title="Minimum score" value={t.min} onChange={e => set({ min: Number(e.target.value) }, 'min')} />
                <button title="Move tier up" disabled={!n} onClick={() => edit(b => { const l = [...b.tiers]; [l[n - 1], l[n]] = [l[n], l[n - 1]]; return { ...b, tiers: l }; })}>↑</button>
                <button title="Delete tier (items return to Unranked)" onClick={() => edit(b => ({ ...b, pool: [...b.pool, ...t.items], tiers: b.tiers.filter(x => x.id !== t.id) }))}>×</button>
              </div>
            </div>
            <div className="zone" onDragOver={e => e.preventDefault()} onDrop={drop(t.id)}>{t.items.map(i => tile(i, t.id))}</div>
          </section>;
        })}
        <header>
          <button onClick={() => edit(b => ({ ...b, tiers: [...b.tiers, { id: uid(), name: 'New', color: '#9aa3b5', min: 0, items: [] }] }))}>Add tier</button>
          <button onClick={() => edit(rankByScore)}>Rank by score</button>
          <form onSubmit={e => { e.preventDefault(); const f = e.currentTarget, v = (f.elements.namedItem('n') as HTMLInputElement).value.trim(); if (v) add([{ id: uid(), name: v, notes: '' }]); f.reset(); }}>
            <input name="n" placeholder="Item name" /><button>Add item</button></form>
          {picker('Add images', 'image/png,image/jpeg,image/webp,image/gif', async files => {
            const made: Item[] = [];
            for (const f of files) try { if (f.size > 20e6) throw new Error(); made.push({ id: uid(), name: f.name.replace(/\.\w+$/, ''), image: await shrink(f), notes: '' }); } catch { setError(`Could not add ${f.name} (unreadable or over 20 MB).`); }
            add(made);
          })}
        </header>
        <h2>Unranked</h2>
        <div className="zone pool" onDragOver={e => e.preventDefault()} onDrop={drop('pool')}>{board.pool.map(i => tile(i, 'pool'))}</div>
      </>}
    </main>
    {item && <aside>
      <label>Name<input value={item.name} onChange={e => patch({ name: e.target.value }, 'n' + item.id)} /></label>
      <label>Score (0–100)<input type="number" min={0} max={100} value={item.score ?? ''} onChange={e => patch({ score: e.target.value === '' ? undefined : Math.min(100, Math.max(0, Number(e.target.value))) }, 's' + item.id)} /></label>
      <label>Tier<select value={board.tiers.find(t => t.items.includes(item))?.id ?? 'pool'} onChange={e => edit(b => move(b, item.id, e.target.value))}>
        <option value="pool">Unranked</option>{board.tiers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label>Notes and review<textarea rows={8} value={item.notes} onChange={e => patch({ notes: e.target.value }, 't' + item.id)} /></label>
      <button onClick={() => edit(b => ({ ...b, pool: b.pool.filter(i => i.id !== item.id), tiers: b.tiers.map(t => ({ ...t, items: t.items.filter(i => i.id !== item.id) })) }))}>Delete item</button>
      <button onClick={() => setSelected('')}>Close</button>
    </aside>}
  </>;
}
createRoot(document.getElementById('root')!).render(<App />);
