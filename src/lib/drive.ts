import { CLIENT_ID, FOLDER_IDS } from '../config';
import { DocType, Item, Zone } from '../types';

declare const google: any;
const SCOPE = 'https://www.googleapis.com/auth/drive';
const API = 'https://www.googleapis.com/drive/v3';

let token = '';
let expires = 0;
try {
  const s = JSON.parse(localStorage.getItem('gtoken') || 'null');
  if (s) { token = s.t; expires = s.e; }
} catch { /* ignore */ }

export const hasToken = () => !!token && Date.now() < expires;
export const wasSignedIn = () => !!localStorage.getItem('gsigned');

const gisReady = () => new Promise<void>((res, rej) => {
  const deadline = Date.now() + 10000;
  const t = () => {
    if ((window as any).google?.accounts?.oauth2) return res();
    if (Date.now() >= deadline) return rej(new Error('โหลดบริการเข้าสู่ระบบ Google ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง'));
    setTimeout(t, 100);
  };
  t();
});

export async function signIn(): Promise<string> {
  if (!CLIENT_ID?.trim()) throw new Error('ไม่พบ Google Client ID กรุณาตั้งค่า VITE_GOOGLE_CLIENT_ID แล้ว build แอปใหม่');
  await gisReady();
  return new Promise((res, rej) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      prompt: '',
      callback: (r: any) => {
        if (r.error) return rej(new Error(r.error_description || r.error));
        token = r.access_token;
        expires = Date.now() + (Number(r.expires_in) - 90) * 1000;
        localStorage.setItem('gtoken', JSON.stringify({ t: token, e: expires }));
        localStorage.setItem('gsigned', '1');
        res(token);
      },
      error_callback: (e: any) => rej(new Error(e?.type || 'auth_error'))
    });
    client.requestAccessToken();
  });
}

async function api(url: string, init: RequestInit = {}): Promise<Response> {
  const go = async (t: string) =>
    fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: `Bearer ${t}` } });
  let r = await go(hasToken() ? token : await signIn());
  if (r.status === 401) r = await go(await signIn());
  if (!r.ok) throw new Error(`Drive ${r.status}: ${await r.text()}`);
  return r;
}

const mapItem = (f: any, zone: Zone): Item => {
  const p = f.appProperties || {};
  const m = /_(doc|cd|xray)\.jpg$/.exec(f.name || '');
  return {
    id: f.id, name: f.name, zone,
    type: (p.type || m?.[1] || 'doc') as DocType,
    takenAt: p.takenAt || f.createdTime,
    thumb: f.thumbnailLink?.replace(/=s\d+$/, '=s480')
  };
};

export async function listItems(zone: Zone): Promise<Item[]> {
  const fid = FOLDER_IDS[zone];
  const out: Item[] = [];
  let page = '';
  do {
    const q = `'${fid}' in parents and trashed=false and mimeType contains 'image/'`;
    const url = `${API}/files?q=${encodeURIComponent(q)}&pageSize=1000&orderBy=createdTime desc` +
      `&fields=nextPageToken,files(id,name,createdTime,thumbnailLink,appProperties)` +
      `&supportsAllDrives=true&includeItemsFromAllDrives=true` +
      (page ? `&pageToken=${page}` : '');
    const j = await (await api(url)).json();
    out.push(...(j.files || []).map((f: any) => mapItem(f, zone)));
    page = j.nextPageToken || '';
  } while (page);
  return out.sort((a, b) => b.takenAt.localeCompare(a.takenAt));
}

const pad = (n: number) => String(n).padStart(2, '0');

export async function uploadPhoto(blob: Blob, zone: Zone, type: DocType, at: Date): Promise<Item> {
  const fid = FOLDER_IDS[zone];
  const stamp = `${at.getFullYear()}${pad(at.getMonth() + 1)}${pad(at.getDate())}_${pad(at.getHours())}${pad(at.getMinutes())}${pad(at.getSeconds())}`;
  const name = `${stamp}_${zone}_${type}.jpg`;
  const meta = { name, parents: [fid], appProperties: { type, zone, takenAt: at.toISOString() } };
  const b = 'bnd' + Date.now();
  const body = new Blob([
    `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`,
    `--${b}\r\nContent-Type: image/jpeg\r\n\r\n`, blob, `\r\n--${b}--`
  ]);
  const r = await api(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,createdTime,thumbnailLink,appProperties',
    { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body }
  );
  return mapItem(await r.json(), zone);
}

export async function fetchImageUrl(id: string): Promise<string> {
  const r = await api(`${API}/files/${id}?alt=media`);
  return URL.createObjectURL(await r.blob());
}
