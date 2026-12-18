import { useState } from 'react';
import { TYPES, TYPE_LABEL, ZONE_LABEL } from '../config';
import { counts, exportExcel, exportPdf } from '../lib/report';
import { applyFilter, emptyFilter, Filter, fmtDate } from '../lib/util';
import { DocType, Item, Zone } from '../types';
import { Icon } from './Icon';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';

export function Summary({ open, onClose, items, toast }:
  { open: boolean; onClose: () => void; items: Record<Zone, Item[]>; toast: (t: string, k?: 'ok' | 'err') => void }) {
  const [f, setF] = useState<Filter>(emptyFilter);
  const all = [...items.in, ...items.out];
  const list = applyFilter(all, f);
  const rows = counts(list);
  const label = [
    f.zone === 'all' ? 'ทุกโฟลเดอร์' : ZONE_LABEL[f.zone],
    f.type === 'all' ? 'ทุกประเภท' : TYPE_LABEL[f.type],
    f.from || f.to ? `${f.from ? fmtDate(f.from) : 'เริ่มต้น'} – ${f.to ? fmtDate(f.to) : 'ปัจจุบัน'}` : 'ทุกช่วงเวลา'
  ].join(' · ');
  const run = async (kind: 'pdf' | 'xls') => {
    if (!list.length) return toast('ไม่มีรายการให้สรุป', 'err');
    try { kind === 'pdf' ? exportPdf(list, label) : (await exportExcel(list, label), toast('สร้างไฟล์ Excel แล้ว', 'ok')); }
    catch { toast('สร้างไฟล์ไม่สำเร็จ', 'err'); }
  };

  return (
    <Sheet open={open} onClose={onClose} title="สรุปรายการ">
      <Segmented light value={f.zone} onChange={zone => setF({ ...f, zone })}
        options={[{ v: 'all', label: 'ทั้งหมด' }, { v: 'in', label: ZONE_LABEL.in }, { v: 'out', label: ZONE_LABEL.out }]} />
      <div className="chips scroll pad">
        {(['all', ...TYPES] as const).map(t => (
          <button key={t} className={`chip light ${t === f.type ? 'on' : ''}`} onClick={() => setF({ ...f, type: t as DocType | 'all' })}>
            {t === 'all' ? 'ทุกประเภท' : TYPE_LABEL[t]}
          </button>
        ))}
      </div>
      <div className="dates">
        <label>ตั้งแต่<input type="date" value={f.from} onChange={e => setF({ ...f, from: e.target.value })} /></label>
        <label>ถึง<input type="date" value={f.to} onChange={e => setF({ ...f, to: e.target.value })} /></label>
      </div>

      <table className="sum">
        <thead><tr><th>ประเภท</th><th>{ZONE_LABEL.in}</th><th>{ZONE_LABEL.out}</th><th>รวม</th></tr></thead>
        <tbody>
          {rows.map(r => <tr key={r.type}><td>{TYPE_LABEL[r.type]}</td><td>{r.in}</td><td>{r.out}</td><td>{r.in + r.out}</td></tr>)}
          <tr className="tot"><td>รวม</td><td>{list.filter(i => i.zone === 'in').length}</td><td>{list.filter(i => i.zone === 'out').length}</td><td>{list.length}</td></tr>
        </tbody>
      </table>

      <div className="export">
        <button className="pill primary" onClick={() => run('pdf')}><Icon name="pdf" size={18} /> PDF</button>
        <button className="pill primary" onClick={() => run('xls')}><Icon name="xls" size={18} /> Excel</button>
      </div>
    </Sheet>
  );
}
