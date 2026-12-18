import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera } from './components/Camera';
import { Gallery } from './components/Gallery';
import { Icon } from './components/Icon';
import { Segmented } from './components/Segmented';
import { Sheet } from './components/Sheet';
import { Summary } from './components/Summary';
import { useToast } from './components/Toast';
import { ZONE_LABEL } from './config';
import { hasToken, signIn, uploadPhoto, wasSignedIn } from './lib/drive';
import { useData } from './useData';
import { DocType, Zone } from './types';

interface Pending { blob: Blob; zone: Zone; type: DocType; at: Date }

function readableError(e: unknown): string {
  const message = e instanceof Error ? e.message : String(e);
  if (/insufficientParentPermissions|Insufficient permissions for the specified parent/i.test(message)) {
    return 'บัญชี Google นี้ไม่มีสิทธิ์เพิ่มไฟล์ในโฟลเดอร์ กรุณาแชร์โฟลเดอร์ในจังหวัดและนอกจังหวัดให้บัญชีที่เชื่อมต่อ โดยกำหนดสิทธิ์ Editor/ผู้แก้ไข (ถ้าเป็น Shared Drive ให้ใช้ Contributor ขึ้นไป) แล้วเชื่อมต่อใหม่เพื่อลองส่งอีกครั้ง';
  }
  if (/origin_mismatch|redirect_uri_mismatch|origin.*not allowed/i.test(message)) {
    return `Google ยังไม่อนุญาตโดเมน ${window.location.origin} กรุณาเพิ่มโดเมนนี้ใน Authorized JavaScript origins ของ OAuth Client`;
  }
  if (/invalid_client/i.test(message)) {
    return 'Google Client ID ไม่ถูกต้อง กรุณาตรวจ VITE_GOOGLE_CLIENT_ID ใน Netlify แล้วสั่ง deploy ใหม่';
  }
  if (/popup_failed_to_open/i.test(message)) {
    return 'เปิดหน้าต่าง Google ไม่ได้ กรุณาอนุญาต pop-up แล้วลองอีกครั้ง';
  }
  if (/popup_closed/i.test(message)) {
    return 'หน้าต่างเข้าสู่ระบบ Google ถูกปิดก่อนเสร็จ กรุณาลองอีกครั้ง';
  }
  if (/access_denied/i.test(message)) {
    return 'Google ปฏิเสธการอนุญาต ตรวจว่าบัญชีนี้อยู่ในรายชื่อ Test users หากแอปยังอยู่ในโหมดทดสอบ';
  }
  return message;
}

export default function App() {
  const [zone, setZone] = useState<Zone>(() => (localStorage.getItem('zone') as Zone) || 'in');
  const [sheet, setSheet] = useState<null | 'summary' | 'gallery'>(null);
  const [authed, setAuthed] = useState(hasToken());
  const { node, push, dismiss } = useToast();
  const queue = useRef<Pending[]>([]);

  const onFail = useCallback((e: unknown) => {
    const msg = readableError(e);
    if (/auth|popup|access_denied|Drive 401|Drive 403/i.test(msg)) setAuthed(false);
    push(`โหลดข้อมูลไม่สำเร็จ: ${msg}`, 'err', 7000);
  }, [push]);
  const data = useData(authed, onFail);

  const login = async () => {
    try { await signIn(); setAuthed(true); flush(); }
    catch (e) {
      const message = readableError(e);
      push(`เชื่อมต่อ Google ไม่สำเร็จ: ${message}`, 'err', 7000);
    }
  };
  useEffect(() => { if (!authed && wasSignedIn()) signIn().then(() => setAuthed(true)).catch(() => {}); }, []); // eslint-disable-line

  const send = async (p: Pending) => {
    const wait = push('กำลังบันทึกรูป…', 'wait', 0);
    try {
      const it = await uploadPhoto(p.blob, p.zone, p.type, p.at);
      data.addItem({ ...it, thumb: URL.createObjectURL(p.blob) });
      dismiss(wait);
      push(`บันทึกสำเร็จ · โฟลเดอร์${ZONE_LABEL[p.zone]}`, 'ok');
    } catch (e) {
      dismiss(wait);
      queue.current.push(p);
      setAuthed(false);
      const message = readableError(e);
      push(`บันทึกไม่สำเร็จ: ${message} รูปยังอยู่ชั่วคราวในหน้านี้ อย่าปิดหรือรีเฟรช แล้วเชื่อมต่อใหม่เพื่อลองส่ง`, 'err', 10000);
    }
  };
  const flush = () => { const q = queue.current.splice(0); q.forEach(send); };

  const changeZone = (z: Zone) => {
    if (z === zone) return;
    setZone(z); localStorage.setItem('zone', z);
    navigator.vibrate?.(8);
    push(`บันทึกที่โฟลเดอร์${ZONE_LABEL[z]}`, 'info');
  };

  return (
    <>
      <Camera zone={zone} onSave={(blob, type, at) => send({ blob, zone, type, at })} />

      <div className="topbar">
        <button className="pill glass" onClick={() => setSheet('summary')}>สรุปรายการ</button>
        <Segmented value={zone} onChange={changeZone} options={[{ v: 'in', label: ZONE_LABEL.in }, { v: 'out', label: ZONE_LABEL.out }]} />
        <button className="round glass" onClick={() => setSheet('gallery')} aria-label="คลังภาพ"><Icon name="photos" /></button>
      </div>

      {node}
      <Summary open={sheet === 'summary'} onClose={() => setSheet(null)} items={data.items} toast={push} />
      <Gallery open={sheet === 'gallery'} onClose={() => setSheet(null)} zone={zone} items={data.items}
        loading={data.loading} manual={data.manual} refresh={data.refresh} />

      <Sheet open={!authed} onClose={() => {}} title="เชื่อมต่อ Google Drive">
        <p className="meta">เชื่อมต่อบัญชี Google เพื่อบันทึกรูปลงโฟลเดอร์ในจังหวัดและนอกจังหวัด</p>
        <button className="pill primary block" onClick={login}>เชื่อมต่อ Google</button>
      </Sheet>
    </>
  );
}
