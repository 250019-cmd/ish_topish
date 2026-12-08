# IshTop — ish topish platformasi

Vakansiyalarni qidirish va ariza yuborish uchun jamoaviy loyiha.

## Tuzilma

| Qism | Fayllar |
| --- | --- |
| Frontend | `index.html`, `style.css`, `script.js` |
| Backend (Node.js + Prisma) | `backend/app.js`, `backend/index.js` |
| Ma'lumotlar bazasi | `backend/prisma/schema.prisma`, `backend/prisma/seed.js`, `schema.sql` |
| Testlar | `backend/test/app.test.js` |

## Ishga tushirish

Node.js 20 yoki undan yangi versiya kerak.

```bash
cd backend
npm install
npm run setup   # Prisma client, SQLite baza (prisma/dev.db) va namunaviy vakansiyalar
npm start       # yoki: npm run dev
```

Brauzerda oching: http://localhost:5000

## API

| Metod | Yo'l | Tavsif |
| --- | --- | --- |
| GET | `/health` | Server va baza holati |
| GET | `/api/jobs?q=&location=` | Vakansiyalar ro'yxati (qidiruv va hudud filtri) |
| GET | `/api/jobs/:id` | Bitta vakansiya |
| POST | `/api/applications` | Ariza yuborish: `{ jobId, applicantName, phone, message? }` |

## Testlar

```bash
cd backend
npm test
```
