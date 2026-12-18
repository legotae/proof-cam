import { useEffect, useState } from 'react';
import { TYPES, TYPE_LABEL, ZONE_LABEL } from '../config';
import { fetchImageUrl } from '../lib/drive';
import { applyFilter, emptyFilter, fmtDate, fmtTime } from '../lib/util';
import { DocType, Item, Zone } from '../types';
import { Icon } from './Icon';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';

interface Props {
  open: boolean; onClose: () => void; zone: Zone;
  items: Record<Zone, Item[]>; loading: boolean; manual: boolean; refresh: (m?: boolean) => void;
}

export function Gallery({ open, onClose, zone: initial, items, loading, manual, refresh }: Props) {
  const [tab, setTab] = useState<Zone>(initial);
  const [type, setType] = useState<DocType | 'all'>('all');
  const [date, setDate] = useState('');
  const [view, setView] = useState<Item | null>(null);
  const [full, setFull] = useState('');

  useEffect(() => { if (open) setTab(initial); }, [open, initial]);
  useEffect(() => {
    setFull('');
    if (!view) return;
    if (view.thumb?.startsWith('blob:')) { setFull(view.thumb); return; }
    let url = '';
    fetchImageUrl(view.id).then(u => { url = u; setFull(u); }).catch(() => {});
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [view]);

  const list = applyFilter(items[tab], { ...emptyFilter, type, from: date, to: date });
  const skeleton = loading && (manual || items[tab].length === 0);

  return (
    <>
      <Sheet open={open} onClose={onClose} title="คลังภาพ"
        right={<button className={`round light ${loading ? 'spinning' : ''}`} onClick={() => refresh(true)} aria-label="รีเฟรช"><Icon name="refresh" size={18} /></button>}>
        <Segmented light value={tab} onChange={setTab} options={[{ v: 'in', label: ZONE_LABEL.in }, { v: 'out', label: ZONE_LABEL.out }]} />
        <div className="filters">
          <div className="chips scroll">
            {(['all', ...TYPES] as const).map(t => (
              <button key={t} className={`chip light ${t === type ? 'on' : ''}`} onClick={() => setType(t)}>
                {t === 'all' ? 'ทั้งหมด' : TYPE_LABEL[t]}
              </button>
            ))}
          </div>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="กรองตามวันที่" />
        </div>
        <p className="count">{skeleton ? 'กำลังโหลด…' : `${list.length} รายการ`}</p>

        <div className="grid">
          {skeleton
            ? Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="card skel"><div className="ph shimmer" /><div className="l shimmer" /><div className="l s shimmer" /></div>))
            : list.map(i => (
              <button key={i.id} className="card" onClick={() => setView(i)}>
                <div className="ph">
                  {i.thumb && <img src={i.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" />}
                  <em>{TYPE_LABEL[i.type]}</em>
                </div>
                <b>{fmtDate(i.takenAt)}</b>
                <span>{fmtTime(i.takenAt)} น.</span>
              </button>))}
        </div>
        {!skeleton && list.length === 0 && <p className="empty">ยังไม่มีรูปที่ตรงกับตัวกรอง</p>}
      </Sheet>

      <Sheet open={!!view} onClose={() => setView(null)} title={view ? fmtDate(view.takenAt) : ''}>
        {view && (
          <>
            <div className="viewer">{full ? <img src={full} alt="" /> : <div className="shimmer" />}</div>
            <p className="meta">{TYPE_LABEL[view.type]} · {ZONE_LABEL[view.zone]} · {fmtTime(view.takenAt)} น.</p>
            <a className="pill primary block" href={`https://drive.google.com/file/d/${view.id}/view`} target="_blank" rel="noreferrer">เปิดใน Google Drive</a>
          </>
        )}
      </Sheet>
    </>
  );
}
