# ถ่ายหลักฐานรับเอกสาร (PWA)

1. `cp .env.example .env` แล้วใส่ `VITE_GOOGLE_CLIENT_ID`
2. `npm install`
3. `npm run dev` (ทดสอบบนคอม: http://localhost:5173)
4. `npm run build` แล้วนำโฟลเดอร์ `dist` ไป deploy (Vercel / Netlify / Cloudflare Pages) เพื่อใช้บนมือถือ (ต้องเป็น HTTPS)

ID โฟลเดอร์ Google Drive ตั้งที่ `src/config.ts` (`FOLDER_IDS`)

## ตั้งค่า Google OAuth สำหรับ Netlify

1. ใน Netlify ไปที่ **Site configuration > Environment variables** แล้วกำหนด `VITE_GOOGLE_CLIENT_ID` เป็น OAuth Client ID ชนิด **Web application** จาก Google Cloud Console
2. ใน Google Cloud Console เปิดใช้ **Google Drive API** และเพิ่ม URL ของเว็บ เช่น `https://ชื่อเว็บ.netlify.app` ใน **Authorized JavaScript origins** ของ OAuth Client
3. หากหน้า Consent Screen อยู่ในโหมด **Testing** ให้เพิ่มบัญชี Google ที่จะใช้เป็น **Test user**
4. ตรวจว่าได้แชร์โฟลเดอร์ทั้งสองให้บัญชี Google ที่ใช้ล็อกอิน แล้วสั่ง **deploy ใหม่** หลังแก้ Environment variables

ไฟล์ `.env` ใช้สำหรับ build ในเครื่องเท่านั้น และไม่ได้ถูกส่งขึ้น Git/Netlify อัตโนมัติ
