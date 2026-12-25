import fs from 'fs';
import path from 'path';
import { Data, isData } from '../shared/model';

const read = (f: string): Data | null => { try { const d = JSON.parse(fs.readFileSync(f, 'utf8')); return isData(d) ? d : null; } catch { return null; } };

export function load(dir: string): Data {
  const file = path.join(dir, 'data.json');
  if (!fs.existsSync(file) && !fs.existsSync(file + '.bak')) return { version: 1, boards: [] };
  const main = read(file);
  if (main) return main;
  const backup = read(file + '.bak');
  if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.corrupt-${Date.now()}`);
  if (backup) return backup;
  throw new Error('Saved data is unreadable');
}

export function save(dir: string, data: unknown) {
  if (!isData(data)) throw new Error('Invalid data');
  const file = path.join(dir, 'data.json');
  fs.writeFileSync(file + '.tmp', JSON.stringify(data), { flush: true });
  if (read(file)) fs.copyFileSync(file, file + '.bak');
  fs.renameSync(file + '.tmp', file);
}
