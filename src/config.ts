import { DocType, Zone } from './types';

export const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;

export const FOLDER_IDS: Record<Zone, string> = {
  in: '1SEO4RQpSZR61DUTOpMf6Z32_U64cy0XK',
  out: '1DCI8wAafLobiLeZ_Vqx_jKWJ4_PpzPhN'
};
export const ZONE_LABEL: Record<Zone, string> = { in: 'ในจังหวัด', out: 'นอกจังหวัด' };
export const TYPE_LABEL: Record<DocType, string> = { doc: 'เอกสาร', cd: 'แผ่นซีดี', xray: 'ภาพ X-ray' };
export const TYPES: DocType[] = ['doc', 'cd', 'xray'];
