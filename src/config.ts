import { DocType, Zone } from './types';

export const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;

// ชื่อโฟลเดอร์ใน Google Drive ที่คุณสร้างไว้ (ต้องตรงกับชื่อจริง)
export const FOLDER_NAMES: Record<Zone, string> = { in: 'ในจังหวัด', out: 'นอกจังหวัด' };
export const ZONE_LABEL: Record<Zone, string> = { in: 'ในจังหวัด', out: 'นอกจังหวัด' };
export const TYPE_LABEL: Record<DocType, string> = { doc: 'เอกสาร', cd: 'แผ่นซีดี', xray: 'ภาพ X-ray' };
export const TYPES: DocType[] = ['doc', 'cd', 'xray'];
