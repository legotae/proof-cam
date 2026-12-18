export type Zone = 'in' | 'out';
export type DocType = 'doc' | 'cd' | 'xray';
export interface Item {
  id: string;
  name: string;
  zone: Zone;
  type: DocType;
  takenAt: string; // ISO
  thumb?: string;
}
