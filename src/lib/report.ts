import { TYPE_LABEL, TYPES, ZONE_LABEL } from '../config';
import { Item } from '../types';
import { fmtDate, fmtTime } from './util';

export function counts(list: Item[]) {
  return TYPES.map(t => ({
    type: t,
    in: list.filter(i => i.type === t && i.zone === 'in').length,
    out: list.filter(i => i.type === t && i.zone === 'out').length
  }));
}

async function deliver(file: File) {
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
  } catch (e) { if ((e as Error).name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

export async function exportExcel(list: Item[], label: string) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const s1 = wb.addWorksheet('สรุป');
  s1.addRow(['สรุปรายการ', label]);
  s1.addRow([]);
  s1.addRow(['ประเภท', ZONE_LABEL.in, ZONE_LABEL.out, 'รวม']).font = { bold: true };
  counts(list).forEach(c => s1.addRow([TYPE_LABEL[c.type], c.in, c.out, c.in + c.out]));
  s1.addRow(['รวมทั้งหมด', list.filter(i => i.zone === 'in').length, list.filter(i => i.zone === 'out').length, list.length]).font = { bold: true };
  s1.columns = [{ width: 22 }, { width: 16 }, { width: 16 }, { width: 10 }];

  const s2 = wb.addWorksheet('รายการ');
  s2.addRow(['ลำดับ', 'วันที่', 'เวลา', 'โฟลเดอร์', 'ประเภท', 'ชื่อไฟล์', 'ลิงก์']).font = { bold: true };
  list.forEach((i, n) => s2.addRow([
    n + 1, fmtDate(i.takenAt), fmtTime(i.takenAt), ZONE_LABEL[i.zone], TYPE_LABEL[i.type], i.name,
    { text: 'เปิดรูป', hyperlink: `https://drive.google.com/file/d/${i.id}/view` }
  ]));
  s2.columns = [{ width: 8 }, { width: 16 }, { width: 8 }, { width: 14 }, { width: 14 }, { width: 30 }, { width: 12 }];

  const buf = await wb.xlsx.writeBuffer();
  await deliver(new File([buf], `สรุปรายการ_${new Date().toISOString().slice(0, 10)}.xlsx`,
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}

export function exportPdf(list: Item[], label: string) {
  const rows = counts(list).map(c =>
    `<tr><td>${TYPE_LABEL[c.type]}</td><td>${c.in}</td><td>${c.out}</td><td>${c.in + c.out}</td></tr>`).join('');
  const detail = list.map((i, n) =>
    `<tr><td>${n + 1}</td><td>${fmtDate(i.takenAt)}</td><td>${fmtTime(i.takenAt)}</td><td>${ZONE_LABEL[i.zone]}</td><td>${TYPE_LABEL[i.type]}</td></tr>`).join('');
  const html = `<!doctype html><html lang="th"><meta charset="utf-8"><style>
    @page{size:A4;margin:16mm}body{font-family:"Sarabun","Noto Sans Thai",-apple-system,sans-serif;color:#111}
    h1{font-size:20px;margin:0}p{color:#555;margin:4px 0 16px}table{border-collapse:collapse;width:100%;margin-bottom:20px}
    th,td{border:1px solid #bbb;padding:6px 10px;text-align:left;font-size:13px}th{background:#eee}</style>
    <h1>สรุปรายการรับเอกสาร / แผ่นซีดี / ภาพ X-ray</h1><p>${label} · ทั้งหมด ${list.length} รายการ</p>
    <table><tr><th>ประเภท</th><th>${ZONE_LABEL.in}</th><th>${ZONE_LABEL.out}</th><th>รวม</th></tr>${rows}</table>
    <table><tr><th>#</th><th>วันที่</th><th>เวลา</th><th>โฟลเดอร์</th><th>ประเภท</th></tr>${detail}</table></html>`;
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  f.contentDocument!.open(); f.contentDocument!.write(html); f.contentDocument!.close();
  setTimeout(() => { f.contentWindow!.focus(); f.contentWindow!.print(); }, 400);
  setTimeout(() => f.remove(), 120000);
}
