import { useCallback, useEffect, useRef, useState } from 'react';
import { TYPES, TYPE_LABEL, ZONE_LABEL } from '../config';
import { DocType, Zone } from '../types';

interface Shot { blob: Blob; url: string; at: Date }

export function Camera({ zone, onSave }: { zone: Zone; onSave: (b: Blob, t: DocType, at: Date) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [err, setErr] = useState('');
  const [shot, setShot] = useState<Shot | null>(null);
  const [flash, setFlash] = useState(false);
  const [type, setType] = useState<DocType>(() => (localStorage.getItem('lastType') as DocType) || 'doc');

  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };
  const start = useCallback(async () => {
    stop(); setErr('');
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1920 } }, audio: false
      });
      if (video.current) { video.current.srcObject = stream.current; await video.current.play(); }
    } catch { setErr('เปิดกล้องไม่ได้ กรุณาอนุญาตการใช้กล้องในการตั้งค่า'); }
  }, []);

  useEffect(() => {
    start();
    const vis = () => (document.visibilityState === 'visible' ? start() : stop());
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); stop(); };
  }, [start]);

  const capture = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    setFlash(true); setTimeout(() => setFlash(false), 180);
    navigator.vibrate?.(12);
    c.toBlob(b => { if (b) setShot({ blob: b, url: URL.createObjectURL(b), at: new Date() }); }, 'image/jpeg', 0.92);
  };
  const retake = () => { if (shot) URL.revokeObjectURL(shot.url); setShot(null); };
  const save = () => {
    if (!shot) return;
    localStorage.setItem('lastType', type);
    onSave(shot.blob, type, shot.at);
    setShot(null);
  };

  return (
    <div className="cam">
      <video ref={video} playsInline muted autoPlay />
      {err && <div className="cam-err glass"><p>{err}</p><button className="pill" onClick={start}>ลองอีกครั้ง</button></div>}
      <div className={`flash ${flash ? 'on' : ''}`} />

      <div className="cam-bottom">
        <div className="zone-tag glass">{ZONE_LABEL[zone]}</div>
        <button className="shutter" onClick={capture} aria-label="ถ่ายภาพ"><span /></button>
      </div>

      {shot && (
        <div className="review">
          <img src={shot.url} alt="ตัวอย่างภาพที่ถ่าย" />
          <div className="review-bar">
            <div className="chips">
              {TYPES.map(t => (
                <button key={t} className={`chip glass ${t === type ? 'on' : ''}`} onClick={() => setType(t)}>{TYPE_LABEL[t]}</button>
              ))}
            </div>
            <div className="actions">
              <button className="pill glass" onClick={retake}>ถ่ายใหม่</button>
              <button className="pill primary" onClick={save}>บันทึก</button>
            </div>
            <small>บันทึกไปที่โฟลเดอร์{ZONE_LABEL[zone]}</small>
          </div>
        </div>
      )}
    </div>
  );
}
