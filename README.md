# ถ่ายหลักฐานรับเอกสาร (PWA)

1. `cp .env.example .env` แล้วใส่ `VITE_GOOGLE_CLIENT_ID`
2. `npm install`
3. `npm run dev` (ทดสอบบนคอม: http://localhost:5173)
4. `npm run build` แล้วนำโฟลเดอร์ `dist` ไป deploy (Vercel / Netlify / Cloudflare Pages) เพื่อใช้บนมือถือ (ต้องเป็น HTTPS)

ID โฟลเดอร์ Google Drive ตั้งที่ `src/config.ts` (`FOLDER_IDS`)
