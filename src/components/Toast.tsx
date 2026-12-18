import { useCallback, useRef, useState } from 'react';
import { Icon } from './Icon';

interface T { id: number; text: string; kind: 'ok' | 'info' | 'err' | 'wait' }

export function useToast() {
  const [list, setList] = useState<T[]>([]);
  const n = useRef(0);
  const dismiss = useCallback((id: number) => setList(l => l.filter(t => t.id !== id)), []);
  const push = useCallback((text: string, kind: T['kind'] = 'info', ms = 2400) => {
    const id = ++n.current;
    setList(l => [...l.slice(-2), { id, text, kind }]);
    if (ms > 0) setTimeout(() => dismiss(id), ms);
    return id;
  }, [dismiss]);
  const node = (
    <div className="toasts">
      {list.map(t => (
        <div key={t.id} className={`toast glass ${t.kind}`}>
          {t.kind === 'wait' ? <i className="spin" /> : <Icon name={t.kind === 'ok' ? 'check' : t.kind === 'err' ? 'warn' : 'pin'} size={18} />}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
  return { node, push, dismiss };
}
