import { useCallback, useEffect, useRef, useState } from 'react';
import { listItems, hasToken } from './lib/drive';
import { loadCache, saveCache } from './lib/cache';
import { sleep } from './lib/util';
import { Item, Zone } from './types';

export function useData(authed: boolean, onFail: (e: unknown) => void) {
  const [items, setItems] = useState<Record<Zone, Item[]>>(() => ({ in: loadCache('in'), out: loadCache('out') }));
  const [loading, setLoading] = useState(false);
  const [manual, setManual] = useState(false);
  const busy = useRef(false);

  const refresh = useCallback(async (isManual = false) => {
    if (busy.current) return;
    busy.current = true; setLoading(true); setManual(isManual);
    try {
      const [res] = await Promise.all([Promise.all([listItems('in'), listItems('out')]), sleep(isManual ? 700 : 0)]);
      const next = { in: res[0], out: res[1] };
      setItems(next); saveCache('in', next.in); saveCache('out', next.out);
    } catch (e) { onFail(e); }
    finally { busy.current = false; setLoading(false); setManual(false); }
  }, [onFail]);

  useEffect(() => {
    if (!authed) return;
    refresh();
    const tick = () => { if (document.visibilityState === 'visible' && hasToken()) refresh(); };
    const iv = setInterval(tick, 60000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', tick); };
  }, [authed, refresh]);

  const addItem = (it: Item) =>
    setItems(p => { const n = { ...p, [it.zone]: [it, ...p[it.zone]] }; saveCache(it.zone, n[it.zone]); return n; });

  return { items, loading, manual, refresh, addItem };
}
