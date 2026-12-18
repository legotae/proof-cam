import { CLIENT_ID, FOLDER_NAMES } from '../config';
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

const gisReady = () => new Promise<void>(res => {
  const t = () => ((window as any).google?.accounts?.oauth2 ? res() : setTimeout(t, 100));
  t();
});

export async function signIn(): Promise<string> {
  await gisReady();
  return new Promise((res, rej) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      prompt: '',
      callback: (r: any) => {
        if (r.error) return rej(new Error(r.error));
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

async function folderId(zone: Zone): Promise<string> {
  const key = 'fid_' + zone;
  const cached = localStorage.getItem(key);
  if (cached) return cached;
  const q = `name='${FOLDER_NAMES[zone]}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const r = await api(`${API}/files?q=${encodeURIComponent(q)}&fields=files(id,name)`);
  const f = (await r.json()).files?.[0];
  if (!f) throw new Error(`ไม่พบโฟลเดอร์ "${FOLDER_NAMES[zone]}" ใน Google Drive`);
  localStorage.setItem(key, f.id);
  return f.id;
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
  const fid = await folderId(zone);
  const out: Item[] = [];
  let page = '';
  do {
    const q = `'${fid}' in parents and trashed=false and mimeType contains 'image/'`;
    const url = `${API}/files?q=${encodeURIComponent(q)}&pageSize=1000&orderBy=createdTime desc` +
      `&fields=nextPageToken,files(id,name,createdTime,thumbnailLink,appProperties)` +
      (page ? `&pageToken=${page}` : '');
    const j = await (await api(url)).json();
    out.push(...(j.files || []).map((f: any) => mapItem(f, zone)));
    page = j.nextPageToken || '';
  } while (page);
  return out.sort((a, b) => b.takenAt.localeCompare(a.takenAt));
}

const pad = (n: number) => String(n).padStart(2, '0');

export async function uploadPhoto(blob: Blob, zone: Zone, type: DocType, at: Date): Promise<Item> {
  const fid = await folderId(zone);
  const stamp = `${at.getFullYear()}${pad(at.getMonth() + 1)}${pad(at.getDate())}_${pad(at.getHours())}${pad(at.getMinutes())}${pad(at.getSeconds())}`;
  const name = `${stamp}_${zone}_${type}.jpg`;
  const meta = { name, parents: [fid], appProperties: { type, zone, takenAt: at.toISOString() } };
  const b = 'bnd' + Date.now();
  const body = new Blob([
    `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`,
    `--${b}\r\nContent-Type: image/jpeg\r\n\r\n`, blob, `\r\n--${b}--`
  ]);
  const r = await api(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,createdTime,thumbnailLink,appProperties',
    { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body }
  );
  return mapItem(await r.json(), zone);
}

export async function fetchImageUrl(id: string): Promise<string> {
  const r = await api(`${API}/files/${id}?alt=media`);
  return URL.createObjectURL(await r.blob());
}
