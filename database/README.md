# IshTop — ma'lumotlar bazasi

Mas'ul: Dilroza. Baza — SQLite (`database/dev.db`), sxema — Prisma (`schema.prisma`).

## Fayllar

| Fayl | Vazifasi |
| --- | --- |
| `schema.prisma` | Asosiy sxema. Bazaga tegishli har qanday o'zgarish shu yerdan boshlanadi |
| `schema.sql` | `schema.prisma` dan avtomatik yaratilgan SQL — qo'lda tahrirlanmaydi |
| `seed.js` | 14 ta namunaviy vakansiya (o'zbekcha matn + ruscha va inglizcha tarjima) |
| `search-text.js` | Qidiruv uchun matn tayyorlaydi (3 tilda, katta-kichik harf va apostroflarga chidamli) |
| `dev.db` | Bazaning o'zi. GitHub'ga yuklanmaydi — har kim o'zida `npm run setup` bilan yaratadi |

## Jadvallar

### `jobs` — vakansiyalar

| Ustun | Turi | Izoh |
| --- | --- | --- |
| `id` | Int | Asosiy kalit |
| `title`, `description` | String | O'zbek tilidagi asosiy matn |
| `company` | String | Kompaniya nomi |
| `location` | String | Hudud kodi (pastga qarang) |
| `job_type` | String | Ish turi kodi, standart: `full_time` |
| `category` | String | Kategoriya kodi, standart: `other` |
| `salary_min`, `salary_max` | Int? | Oylik maosh so'mda. Ikkalasi `NULL` bo'lsa — "kelishiladi" |
| `search_text` | String | Qidiruv uchun yig'ma matn (`search-text.js` to'ldiradi) |
| `created_at` | DateTime | E'lon qilingan vaqt |

Indekslar: `location`, `job_type`, `category`, `created_at` — filtr va saralash tez ishlashi uchun.

### `job_translations` — vakansiya tarjimalari

| Ustun | Izoh |
| --- | --- |
| `job_id` | `jobs.id` ga bog'langan; vakansiya o'chsa, tarjimasi ham o'chadi |
| `locale` | `ru` yoki `en` (o'zbekcha matn `jobs` jadvalining o'zida) |
| `title`, `description` | Tarjima qilingan matn |

Bitta vakansiya uchun har bir tilda faqat bitta tarjima bo'ladi (`job_id` + `locale` noyob).

### `applications` — arizalar

| Ustun | Izoh |
| --- | --- |
| `job_id` | Qaysi vakansiyaga ariza; vakansiya o'chsa, arizalar ham o'chadi |
| `applicant_name`, `phone`, `message` | Nomzod ma'lumotlari (`message` ixtiyoriy) |
| `locale` | Nomzod saytni qaysi tilda ishlatgan: `uz`, `ru`, `en` |
| `applied_at` | Ariza vaqti |

Bitta telefon raqamidan bitta vakansiyaga faqat bitta ariza (`job_id` + `phone` noyob). Telefon bazaga bir xil ko'rinishda yoziladi: `+998901234567`.

## Kodlar

Bazada nomlar emas, **kodlar** saqlanadi — sayt ularni tanlangan tilga o'giradi.

| Hudud | Ish turi | Kategoriya |
| --- | --- | --- |
| `tashkent` — Toshkent | `full_time` — to'liq stavka | `it` — IT va dasturlash |
| `samarkand` — Samarqand | `part_time` — yarim stavka | `design` — dizayn |
| `bukhara` — Buxoro | `internship` — amaliyot | `marketing` — marketing |
| `fergana` — Farg'ona | `project` — loyiha asosida | `sales` — savdo va mijozlar |
| `namangan` — Namangan | | `education` — ta'lim |
| `andijan` — Andijon | | `finance` — moliya |
| `remote` — masofaviy | | `healthcare` — tibbiyot |
| | | `logistics` — logistika |
| | | `other` — boshqa |

Yangi kod qo'shilsa, uning uch tildagi nomini `search-text.js` (`LABELS`) va `frontend/i18n.js` ga ham yozish kerak.

## Buyruqlar (loyiha ildizida)

| Buyruq | Nima qiladi |
| --- | --- |
| `npm run setup` | Prisma client, bo'sh baza va namunaviy vakansiyalar |
| `npm run db:push` | `schema.prisma` dagi o'zgarishni bazaga qo'llaydi |
| `npm run db:seed` | Baza bo'sh bo'lsa, namunaviy vakansiyalarni qo'shadi |
| `npm run db:reset` | Bazani **noldan** yaratadi (eski arizalar o'chadi!) |
| `npm run db:sql` | `schema.sql` ni qayta yaratadi |

## Sxemani o'zgartirish tartibi

1. `schema.prisma` ni tahrirlang.
2. `npm run db:generate && npm run db:push`
3. `npm run db:sql` — `schema.sql` yangilanadi.
4. Kerak bo'lsa, `seed.js` dagi namunaviy ma'lumotlarni ham yangilang.
5. `npm test` — backend testlari o'tishini tekshiring.
