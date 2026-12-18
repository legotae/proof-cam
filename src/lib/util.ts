import { DocType, Item, Zone } from '../types';

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

export interface Filter { zone: Zone | 'all'; type: DocType | 'all'; from: string; to: string }
export const emptyFilter: Filter = { zone: 'all', type: 'all', from: '', to: '' };

export function applyFilter(list: Item[], f: Filter) {
  const a = f.from ? new Date(f.from + 'T00:00:00').getTime() : -Infinity;
  const b = f.to ? new Date(f.to + 'T23:59:59').getTime() : Infinity;
  return list.filter(i => {
    const t = new Date(i.takenAt).getTime();
    return (f.zone === 'all' || i.zone === f.zone) && (f.type === 'all' || i.type === f.type) && t >= a && t <= b;
  });
}

export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
