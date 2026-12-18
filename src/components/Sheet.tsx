import { ReactNode, useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

export function Sheet({ open, onClose, title, right, children }:
  { open: boolean; onClose: () => void; title: string; right?: ReactNode; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  const [show, setShow] = useState(false);
  const [dy, setDy] = useState(0);
  const start = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const r = requestAnimationFrame(() => requestAnimationFrame(() => setShow(true)));
      return () => cancelAnimationFrame(r);
    }
    setShow(false);
    const t = setTimeout(() => setMounted(false), 450);
    return () => clearTimeout(t);
  }, [open]);

  if (!mounted) return null;
  const down = (e: React.PointerEvent) => { start.current = e.clientY; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent) => { if (start.current !== null) setDy(Math.max(0, e.clientY - start.current)); };
  const up = () => { if (dy > 110) onClose(); start.current = null; setDy(0); };

  return (
    <div className={`overlay ${show ? 'show' : ''}`} onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}
        style={show ? { transform: `translateY(${dy}px)`, transition: start.current !== null ? 'none' : undefined } : undefined}>
        <div className="grab" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><b /></div>
        <header>
          <div className="side">{right}</div>
          <h2>{title}</h2>
          <button className="round light" onClick={onClose} aria-label="ปิด"><Icon name="close" size={18} /></button>
        </header>
        <div className="body">{children}</div>
      </div>
    </div>
  );
}
