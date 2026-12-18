import { Item, Zone } from '../types';
export const loadCache = (z: Zone): Item[] => {
  try { return JSON.parse(localStorage.getItem('cache_' + z) || '[]'); } catch { return []; }
};
export const saveCache = (z: Zone, items: Item[]) => {
  try { localStorage.setItem('cache_' + z, JSON.stringify(items.map(i => ({ ...i, thumb: i.thumb?.startsWith('blob:') ? undefined : i.thumb })))); } catch { /* เต็ม */ }
};
