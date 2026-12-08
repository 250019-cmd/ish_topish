# IshTop — ish topish platformasi

Vakansiyalarni qidirish va ariza yuborish uchun jamoaviy loyiha.

- **3 til** — O'zbekcha, Русский, English (bayroqlar bilan; har til o'z nomida yoziladi). Vakansiya matnlari ham tarjima qilingan.
- **3 mavzu** — yorug', qorong'i va avto (telefon/kompyuter sozlamasiga qarab o'zi almashadi).
- Telefon, planshet va kompyuterga moslashgan (320px dan 4K gacha tekshirilgan).
- Kategoriyalar, saralash (yangi / maosh), saqlangan vakansiyalar, Telegram/WhatsApp orqali ulashish.
- Ish beruvchilar uchun **arizalar paneli** (`/admin`) va CSV eksport, ixtiyoriy **Telegram xabarnomasi**.

## Tuzilma

Loyiha uch qismga bo'lingan — har kim o'z papkasida ishlaydi:

```
ish_topish/
├── frontend/                Sayt (HTML, CSS, JavaScript)
│   ├── index.html           Bosh sahifa
│   ├── admin.html, admin.js Arizalar paneli (/admin)
│   ├── style.css            Dizayn tizimi: ranglar, yorug'/qorong'i mavzu, moslashuv
│   ├── script.js            Bosh sahifa: API, filtrlar, saqlanganlar, oynalar, ariza formasi
│   ├── ui.js                Til va mavzu menyulari (bosh sahifa va panel uchun umumiy)
│   ├── i18n.js              Uch tilli lug'at (uz/ru/en) va tilni aniqlash
│   ├── theme.js             Mavzu (yorug'/qorong'i/avto) — sahifa chizilishidan oldin
│   ├── 404.html, 404.js     "Sahifa topilmadi"
│   ├── fonts/               Manrope shrifti (OFL litsenziya, serverning o'zidan)
│   ├── flags/               Bayroqlar: uz.svg, ru.svg, gb.svg
│   ├── favicon.svg
│   └── manifest.webmanifest Telefonda "bosh ekranga qo'shish" uchun
├── backend/                 Node.js server va API
│   ├── app.js               Marshrutlar, tekshiruvlar, statik fayllar, admin API
│   ├── i18n.js              Server xabarlari uch tilda
│   ├── notify.js            Telegram xabarnomasi (ixtiyoriy)
│   ├── index.js             Serverni ishga tushirish (.env ni o'qiydi)
│   ├── .env.example         Sozlamalar namunasi
│   └── test/app.test.js     Testlar
├── database/                Ma'lumotlar bazasi
│   ├── schema.prisma        Asosiy sxema (SQLite): jobs, job_translations, applications
│   ├── schema.sql           schema.prisma'dan yaratilgan SQL (npm run db:sql)
│   ├── search-text.js       Qidiruv matni (3 tilda, katta-kichik harf va apostroflarga chidamli)
│   └── seed.js              14 ta namunaviy vakansiya (uz + ru/en tarjimalar)
└── package.json             Ildiz: npm workspaces va umumiy buyruqlar
```

| Qism | Mas'ul |
| --- | --- |
| Frontend — HTML, CSS | Dilsora |
| Frontend — JavaScript, CSS | Orasta |
| Backend | Nozima |
| Ma'lumotlar bazasi | Dilroza |

## Ishga tushirish

Node.js 20 yoki undan yangi versiya kerak. Barcha buyruqlar **loyiha ildizidan** (`ish_topish/`) ishga tushiriladi:

```bash
npm install     # bitta node_modules ildizda o'rnatiladi (npm workspaces)
npm run setup   # Prisma client, SQLite baza (database/dev.db) va namunaviy vakansiyalar
npm start       # yoki o'zgarishlarni kuzatib turish uchun: npm run dev
```

Kompyuterda oching: http://localhost:5000

Telefondan ochish uchun telefon va kompyuter bitta Wi-Fi'da bo'lishi kerak. Server ishga tushganda terminalda `http://192.168.x.x:5000` ko'rinishidagi manzilni yozadi — shuni telefonda oching.

### Eski nusxadan yangilash

Baza tuzilmasi o'zgargan (hudud va ish turi endi kod: `tashkent`, `full_time`; maosh — son; tarjimalar jadvali qo'shilgan). `git pull` dan keyin:

1. `backend/node_modules` papkasi bo'lsa — o'chiring.
2. `npm install`
3. `npm run db:reset` — bazani yangi sxema bilan **noldan** yaratadi va namunaviy vakansiyalarni qo'shadi.
   Diqqat: eski bazadagi arizalar o'chadi. Kerak bo'lsa, avval `database/dev.db` nusxasini oling.

## Sozlamalar (backend/.env)

`backend/.env.example` faylini `backend/.env` nomi bilan nusxalang va to'ldiring. `.env` GitHub'ga yuklanmaydi.

| O'zgaruvchi | Vazifasi |
| --- | --- |
| `PORT` | Server porti (standart: 5000) |
| `ADMIN_TOKEN` | Arizalar paneli kaliti, kamida 12 belgi. Bo'sh bo'lsa, panel o'chiq |
| `TELEGRAM_BOT_TOKEN` | Ixtiyoriy: @BotFather bergan bot tokeni |
| `TELEGRAM_CHAT_ID` | Ixtiyoriy: xabar boradigan chat ID |

### Arizalar paneli

1. `backend/.env` da `ADMIN_TOKEN` ni yozing (masalan, 20+ belgili tasodifiy matn) va serverni qayta ishga tushiring.
2. http://localhost:5000/admin ni oching va kalitni kiriting.
3. Panelda: arizalar jadvali (telefonda kartochka ko'rinishida), vakansiya bo'yicha filtr, sahifalash, statistika va **CSV yuklab olish** (Excel'da o'zbek/rus harflari to'g'ri ochiladi).

Kalit faqat shu brauzer oynasi yopilguncha eslab qolinadi. 20 marta noto'g'ri kiritilsa, 10 daqiqaga bloklanadi.

### Telegram xabarnomasi

1. Telegram'da @BotFather → `/newbot` → tokenni `TELEGRAM_BOT_TOKEN` ga yozing.
2. Botga `/start` yozing; chat ID'ni bilish uchun @userinfobot dan foydalaning → `TELEGRAM_CHAT_ID`.
3. Serverni qayta ishga tushiring. Endi har bir yangi ariza Telegram'ga keladi.

Telegram ishlamay qolsa ham ariza bazaga saqlanaveradi.

## API

Barcha javoblar tanlangan tilda: `?lang=uz|ru|en` yoki `Accept-Language` sarlavhasi.

| Metod | Yo'l | Tavsif |
| --- | --- | --- |
| GET | `/health` | Server va baza holati |
| GET | `/api/meta` | Statistika; hududlar, ish turlari, kategoriyalar (kod + soni); so'nggi 3 ta vakansiya |
| GET | `/api/jobs?q=&location=&type=&category=&sort=new\|salary&limit=&offset=` | Vakansiyalar. Javobda `total` va `hasMore` bor |
| GET | `/api/jobs?ids=1,5,9` | Saqlangan vakansiyalar (100 tagacha) |
| GET | `/api/jobs/:id` | Bitta vakansiya |
| POST | `/api/applications` | Ariza: `{ jobId, applicantName, phone, message? }` |
| GET | `/api/admin/applications?jobId=&limit=&offset=` | Arizalar (sarlavha: `Authorization: Bearer <ADMIN_TOKEN>`) |

Kodlar:

- Hudud: `tashkent`, `samarkand`, `bukhara`, `fergana`, `namangan`, `andijan`, `remote`
- Ish turi: `full_time`, `part_time`, `internship`, `project`
- Kategoriya: `it`, `design`, `marketing`, `sales`, `education`, `finance`, `healthcare`, `logistics`, `other`

Ariza qoidalari:

- Bitta telefon raqamidan bitta vakansiyaga faqat bitta ariza yuboriladi, takrori `409` qaytaradi (`+998 90 123 45 67`, `901234567`, `998901234567` — bitta raqam deb hisoblanadi).
- Bitta qurilmadan 10 daqiqada 10 tadan ko'p ariza yuborilsa, `429` qaytadi.

## Yangi tarjima yoki matn qo'shish

- Sayt matnlari: `frontend/i18n.js` — har bir kalitni **uch tilda** ham yozing. HTML'da `data-i18n="kalit"`.
- Server xabarlari: `backend/i18n.js`.
- Vakansiya tarjimalari: `job_translations` jadvali (namuna: `database/seed.js`).

## Baza sxemasini o'zgartirish

1. `database/schema.prisma` ni tahrirlang.
2. `npm run db:generate && npm run db:push`
3. `npm run db:sql` — `schema.sql` ni yangilaydi (qo'lda yozmang).

## Testlar

```bash
npm test
```
