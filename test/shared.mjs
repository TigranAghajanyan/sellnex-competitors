// Իրական տվյալների մեկ անգամ բեռնում թեստերի համար
import fs from 'fs';
import path from 'path';
import { loadDataset } from '../core/dataset.mjs';

export const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
export function realFiles(day = '2026-12-08') {
  const dir = path.join(ROOT, 'data', day);
  return fs.readdirSync(dir).filter(n => n.endsWith('.csv')).map(n => ({ name: n, text: fs.readFileSync(path.join(dir, n), 'utf8') }));
}
let cache;
export function realData() { return cache || (cache = loadDataset(realFiles())); }
