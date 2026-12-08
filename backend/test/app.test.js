const assert = require("node:assert/strict");
const http = require("node:http");
const { after, before, describe, test } = require("node:test");
const path = require("node:path");
const {
  createApp,
  createRateLimiter,
  localizeJob,
  normalizeApostrophes,
  normalizePhone,
  parseJobFilters,
  validateApplication,
} = require("../app");
const { message, pickLang } = require("../i18n");
const { createTelegramNotifier, formatApplicationMessage } = require("../notify");
const { buildSearchText, normalizeSearch } = require("../../database/search-text");

const STATIC_DIR = path.resolve(__dirname, "..", "..", "frontend");
const ADMIN_TOKEN = "test-admin-token-123";
const M = 1_000_000;

function makeJob(job, translations = []) {
  return { ...job, translations, searchText: buildSearchText(job, translations) };
}

const jobs = [
  makeJob(
    { id: 5, title: "Ingliz tili o'qituvchisi", company: "Smart Education", location: "fergana", jobType: "part_time", category: "education", salaryMin: null, salaryMax: null, description: "IELTS 7.0", createdAt: new Date("2026-01-05T00:00:00.000Z") },
    [{ locale: "ru", title: "Преподаватель английского", description: "IELTS 7.0" }, { locale: "en", title: "English teacher", description: "IELTS 7.0" }],
  ),
  makeJob(
    { id: 4, title: "Frontend dasturchi", company: "TechUz", location: "tashkent", jobType: "full_time", category: "it", salaryMin: 6 * M, salaryMax: 9 * M, description: "HTML, CSS va JavaScript", createdAt: new Date("2026-01-04T00:00:00.000Z") },
    [{ locale: "ru", title: "Frontend-разработчик", description: "HTML, CSS и JavaScript" }, { locale: "en", title: "Frontend developer", description: "HTML, CSS and JavaScript" }],
  ),
  makeJob(
    { id: 3, title: "UI/UX dizayner", company: "IjodHub", location: "remote", jobType: "full_time", category: "design", salaryMin: 5 * M, salaryMax: 8 * M, description: "Figma bilan ishlash", createdAt: new Date("2026-01-03T00:00:00.000Z") },
    [{ locale: "ru", title: "UI/UX-дизайнер", description: "Работа в Figma" }],
  ),
  makeJob(
    { id: 2, title: "Buxgalter", company: "TechUz", location: "samarkand", jobType: "full_time", category: "finance", salaryMin: 5 * M, salaryMax: null, description: "1C dasturi", createdAt: new Date("2026-01-02T00:00:00.000Z") },
  ),
  makeJob(
    { id: 1, title: "Frontend stajyor", company: "TechStart", location: "tashkent", jobType: "internship", category: "it", salaryMin: 2 * M, salaryMax: 2 * M, description: "Amaliyot", createdAt: new Date("2026-01-01T00:00:00.000Z") },
  ),
];

/* ---------- Prisma'ning soddalashtirilgan o'rinbosari ---------- */

function matchesWhere(row, where = {}) {
  for (const [field, condition] of Object.entries(where)) {
    const value = row[field];
    if (condition && typeof condition === "object" && !(condition instanceof Date)) {
      if ("contains" in condition && !String(value).includes(condition.contains)) return false;
      if ("in" in condition && !condition.in.includes(value)) return false;
      if ("gte" in condition && !(value >= condition.gte)) return false;
    } else if (value !== condition) {
      return false;
    }
  }
  return true;
}

// SQLite kabi: NULL eng kichik qiymat (DESC'da oxirida).
function compareBy(orderBy = []) {
  const list = Array.isArray(orderBy) ? orderBy : [orderBy];
  return (a, b) => {
    for (const item of list) {
      const [field, direction] = Object.entries(item)[0];
      const av = a[field] ?? -Infinity;
      const bv = b[field] ?? -Infinity;
      if (av < bv) return direction === "desc" ? 1 : -1;
      if (av > bv) return direction === "desc" ? -1 : 1;
    }
    return 0;
  };
}

function withRelations(job, { include, select } = {}) {
  const translationArgs = (include && include.translations) || (select && select.translations);
  const pickTranslations = () => job.translations
    .filter((item) => !translationArgs.where || item.locale === translationArgs.where.locale)
    .map((item) => ({ title: item.title, description: item.description }));

  if (select) {
    const result = {};
    for (const key of Object.keys(select)) {
      if (key === "translations") result.translations = pickTranslations();
      else if (key === "_count") result._count = { applications: job._applications() };
      else result[key] = job[key];
    }
    return result;
  }

  const { translations, _applications, ...rest } = job;
  return translationArgs ? { ...rest, translations: pickTranslations() } : rest;
}

function createMockPrisma() {
  const applications = [];
  const jobRows = jobs.map((job) => ({ ...job, _applications: () => applications.filter((item) => item.jobId === job.id).length }));

  return {
    applications,
    $queryRawUnsafe: async () => [{ ok: 1 }],
    job: {
      findMany: async ({ where, orderBy, skip = 0, take, distinct, include, select } = {}) => {
        let rows = jobRows.filter((job) => matchesWhere(job, where));
        if (orderBy) rows.sort(compareBy(orderBy));
        if (distinct) {
          const seen = new Set();
          rows = rows.filter((row) => {
            const key = distinct.map((field) => row[field]).join("|");
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        }
        rows = rows.slice(skip, take === undefined ? undefined : skip + take);
        return rows.map((row) => withRelations(row, { include, select }));
      },
      count: async ({ where } = {}) => jobRows.filter((job) => matchesWhere(job, where)).length,
      groupBy: async ({ by: [field] }) => {
        const counts = new Map();
        for (const job of jobRows) counts.set(job[field], (counts.get(job[field]) || 0) + 1);
        return [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([value, count]) => ({ [field]: value, _count: { _all: count } }));
      },
      findUnique: async ({ where, include, select }) => {
        const job = jobRows.find((item) => item.id === where.id);
        return job ? withRelations(job, { include, select }) : null;
      },
    },
    application: {
      findFirst: async ({ where }) => applications.find((item) => item.jobId === where.jobId && item.phone === where.phone) || null,
      create: async ({ data }) => {
        const application = { id: applications.length + 1, jobId: data.jobId, appliedAt: new Date() };
        applications.push({ ...data, ...application });
        return application;
      },
      count: async ({ where } = {}) => applications.filter((item) => matchesWhere(item, where)).length,
      findMany: async ({ where, orderBy, skip = 0, take, include } = {}) => {
        const rows = applications.filter((item) => matchesWhere(item, where)).sort(compareBy(orderBy)).slice(skip, take === undefined ? undefined : skip + take);
        return rows.map((item) => {
          const job = jobRows.find((row) => row.id === item.jobId);
          return include && include.job ? { ...item, job: withRelations(job, { select: include.job.select }) } : item;
        });
      },
    },
  };
}

/* ---------- Server yordamchilari ---------- */

async function startServer(options = {}) {
  const prisma = options.prisma || createMockPrisma();
  const server = createApp({ prisma, logger: { error() {} }, staticDir: STATIC_DIR, ...options });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    prisma,
    server,
    baseUrl: `http://127.0.0.1:${port}`,
    port,
    close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}

function rawRequest(port, requestPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path: requestPath, headers }, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
    req.end();
  });
}

function postApplication(baseUrl, body, headers = {}) {
  return fetch(`${baseUrl}/api/applications`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

const getJson = async (url, headers = {}) => (await fetch(url, { headers })).json();
const ids = (payload) => payload.jobs.map((job) => job.id);

/* ---------- Testlar ---------- */

describe("IshTop API: vakansiyalar", () => {
  let ctx;

  before(async () => {
    ctx = await startServer();
  });

  after(async () => {
    await ctx.close();
  });

  test("health endpoint baza holatini qaytaradi", async () => {
    const response = await fetch(`${ctx.baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok", database: "connected" });
  });

  test("GET /api/jobs sahifalab, yangilari birinchi qaytaradi", async () => {
    const first = await getJson(`${ctx.baseUrl}/api/jobs?limit=2`);
    assert.deepEqual(ids(first), [5, 4]);
    assert.equal(first.total, 5);
    assert.equal(first.hasMore, true);
    assert.equal(first.lang, "uz");

    const last = await getJson(`${ctx.baseUrl}/api/jobs?limit=2&offset=4`);
    assert.deepEqual(ids(last), [1]);
    assert.equal(last.hasMore, false);
  });

  test("hudud, ish turi va kategoriya kodlari bo'yicha filtrlaydi", async () => {
    assert.deepEqual(ids(await getJson(`${ctx.baseUrl}/api/jobs?type=internship`)), [1]);
    assert.deepEqual(ids(await getJson(`${ctx.baseUrl}/api/jobs?location=tashkent&type=full_time`)), [4]);
    assert.deepEqual(ids(await getJson(`${ctx.baseUrl}/api/jobs?category=it`)), [4, 1]);
    assert.equal((await getJson(`${ctx.baseUrl}/api/jobs?location=all&type=all&category=all`)).total, 5);
    // Noto'g'ri kod e'tiborsiz qoldiriladi
    assert.equal((await getJson(`${ctx.baseUrl}/api/jobs?location=${encodeURIComponent("Toshkent'; DROP")}`)).total, 5);
  });

  test("maosh bo'yicha saralash: kelishiladigan (null) oxirida", async () => {
    const payload = await getJson(`${ctx.baseUrl}/api/jobs?sort=salary`);
    assert.equal(payload.sort, "salary");
    assert.deepEqual(ids(payload), [4, 3, 2, 1, 5]);
  });

  test("ids= saqlangan vakansiyalarni qaytaradi", async () => {
    const payload = await getJson(`${ctx.baseUrl}/api/jobs?ids=1,3,999,abc`);
    assert.deepEqual(ids(payload), [3, 1]);
    assert.equal(payload.total, 2);
  });

  test("qidiruv uch tilda va katta-kichik harfdan qat'i nazar ishlaydi", async () => {
    assert.deepEqual(ids(await getJson(`${ctx.baseUrl}/api/jobs?q=FRONTEND`)), [4, 1]);
    assert.deepEqual(ids(await getJson(`${ctx.baseUrl}/api/jobs?q=${encodeURIComponent("РАЗРАБОТЧИК")}`)), [4]);
    assert.deepEqual(ids(await getJson(`${ctx.baseUrl}/api/jobs?q=teacher`)), [5]);
    // Hudud nomi har qanday tilda topiladi
    assert.deepEqual(ids(await getJson(`${ctx.baseUrl}/api/jobs?q=${encodeURIComponent("Ташкент")}`)), [4, 1]);
    assert.deepEqual(ids(await getJson(`${ctx.baseUrl}/api/jobs?q=remote`)), [3]);
  });

  test("iPhone apostrofi (’) va ʻ bilan qidiruv ham ishlaydi", async () => {
    for (const q of ["o'qituvchi", "o’qituvchi", "oʻqituvchi", "O‘QITUVCHI"]) {
      assert.deepEqual(ids(await getJson(`${ctx.baseUrl}/api/jobs?q=${encodeURIComponent(q)}`)), [5], q);
    }
  });

  test("vakansiya matni tanlangan tilda qaytadi (tarjima bo'lmasa — o'zbekcha)", async () => {
    const ru = await getJson(`${ctx.baseUrl}/api/jobs?lang=ru&limit=3`);
    assert.equal(ru.lang, "ru");
    assert.deepEqual(ru.jobs.map((job) => job.title), ["Преподаватель английского", "Frontend-разработчик", "UI/UX-дизайнер"]);

    const en = await getJson(`${ctx.baseUrl}/api/jobs?limit=3`, { "Accept-Language": "en-US,en;q=0.9" });
    assert.equal(en.lang, "en");
    assert.deepEqual(en.jobs.map((job) => job.title), ["English teacher", "Frontend developer", "UI/UX dizayner"]);
    assert.equal(en.jobs[0].translations, undefined, "ichki tarjimalar ro'yxati tashqariga chiqmasin");

    const job = await getJson(`${ctx.baseUrl}/api/jobs/4`, { "Accept-Language": "ru" });
    assert.equal(job.job.title, "Frontend-разработчик");
    assert.equal(job.job.description, "HTML, CSS и JavaScript");
    assert.equal(job.job.location, "tashkent", "hudud kod ko'rinishida qoladi");
  });

  test("GET /api/meta statistika, kodlar va so'nggi vakansiyalarni qaytaradi", async () => {
    const meta = await getJson(`${ctx.baseUrl}/api/meta?lang=ru`);
    assert.deepEqual(meta.stats, { jobs: 5, companies: 4, locations: 4, categories: 4 });
    assert.deepEqual(meta.locations.find((item) => item.code === "tashkent"), { code: "tashkent", count: 2 });
    assert.deepEqual(meta.categories.find((item) => item.code === "it"), { code: "it", count: 2 });
    assert.equal(meta.jobTypes.length, 3);
    assert.equal(meta.latest.length, 3);
    assert.equal(meta.latest[0].title, "Преподаватель английского");
    assert.equal(meta.latest[0].description, undefined, "latest faqat qisqa ma'lumot bo'lishi kerak");
  });

  test("mavjud bo'lmagan vakansiya 404 — xabar so'ralgan tilda", async () => {
    for (const id of ["999", "99999999999"]) {
      const response = await fetch(`${ctx.baseUrl}/api/jobs/${id}`);
      assert.equal(response.status, 404);
      assert.match((await response.json()).error, /topilmadi/i);
    }
    const en = await fetch(`${ctx.baseUrl}/api/jobs/999`, { headers: { "Accept-Language": "en" } });
    assert.equal((await en.json()).error, "Job not found.");
  });

  test("noma'lum API manzili JSON 404, noto'g'ri metod 405", async () => {
    const missing = await fetch(`${ctx.baseUrl}/api/nimadir`);
    assert.equal(missing.status, 404);
    assert.match(missing.headers.get("content-type"), /application\/json/);

    const wrongMethod = await fetch(`${ctx.baseUrl}/api/jobs`, { method: "POST" });
    assert.equal(wrongMethod.status, 405);
    assert.equal(wrongMethod.headers.get("allow"), "GET");
  });
});

describe("IshTop API: arizalar", () => {
  let ctx;
  const notified = [];

  before(async () => {
    ctx = await startServer({ onApplication: async (payload) => notified.push(payload) });
  });

  after(async () => {
    await ctx.close();
  });

  test("noto'g'ri ariza 422 va maydon xatolarini so'ralgan tilda qaytaradi", async () => {
    const response = await postApplication(ctx.baseUrl, { jobId: 0, applicantName: "A", phone: "12" }, { "Accept-Language": "ru" });
    const payload = await response.json();
    assert.equal(response.status, 422);
    assert.equal(payload.error, "Проверьте введённые данные.");
    assert.ok(payload.fields.jobId);
    assert.match(payload.fields.applicantName, /от 2 до 100/);
    assert.match(payload.fields.phone, /номер/);
  });

  test("to'g'ri ariza saqlanadi, til yoziladi va Telegram xabarnomasi chaqiriladi", async () => {
    const response = await postApplication(ctx.baseUrl, {
      jobId: 4,
      applicantName: "Nozima   Karimova",
      phone: "+998 90 123 45 67",
      message: "Suhbatga tayyorman.",
    }, { "Accept-Language": "en" });
    const payload = await response.json();
    assert.equal(response.status, 201);
    assert.equal(payload.application.jobId, 4);
    assert.match(payload.message, /Frontend developer/);

    const saved = ctx.prisma.applications.at(-1);
    assert.equal(saved.applicantName, "Nozima Karimova");
    assert.equal(saved.phone, "+998901234567");
    assert.equal(saved.locale, "en");

    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(notified.length, 1);
    assert.equal(notified[0].application.phone, "+998901234567");
    assert.equal(notified[0].job.title, "Frontend dasturchi", "ish beruvchiga asl (o'zbekcha) nom yuboriladi");
  });

  test("bir raqamning har xil yozilishi takroriy ariza deb topiladi (409)", async () => {
    for (const phone of ["+998-90-123-45-67", "90 123 45 67", "998901234567"]) {
      const duplicate = await postApplication(ctx.baseUrl, { jobId: 4, applicantName: "Nozima Karimova", phone });
      assert.equal(duplicate.status, 409, phone);
      assert.match((await duplicate.json()).error, /allaqachon/);
    }
    assert.equal(notified.length, 1, "takroriy arizada xabarnoma yuborilmaydi");
  });

  test("xabarnoma xato bersa ham ariza saqlanadi", async () => {
    const errors = [];
    const local = await startServer({
      onApplication: async () => {
        throw new Error("telegram ishlamayapti");
      },
      logger: { error: (...args) => errors.push(args.join(" ")) },
    });
    try {
      const response = await postApplication(local.baseUrl, { jobId: 3, applicantName: "Ali Valiyev", phone: "+998901110000" });
      assert.equal(response.status, 201);
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(errors.length, 1);
    } finally {
      await local.close();
    }
  });

  test("mavjud bo'lmagan vakansiyaga ariza 404, JSON bo'lmagan so'rov 415", async () => {
    const missing = await postApplication(ctx.baseUrl, { jobId: 999, applicantName: "Ali Valiyev", phone: "+998901112233" });
    assert.equal(missing.status, 404);

    const notJson = await fetch(`${ctx.baseUrl}/api/applications`, { method: "POST", body: "salom" });
    assert.equal(notJson.status, 415);
  });
});

describe("Arizalar paneli (admin API)", () => {
  test("ADMIN_TOKEN sozlanmagan bo'lsa 503", async () => {
    const ctx = await startServer();
    try {
      const response = await fetch(`${ctx.baseUrl}/api/admin/applications`, { headers: { Authorization: `Bearer ${ADMIN_TOKEN}` } });
      assert.equal(response.status, 503);
      assert.match((await response.json()).error, /ADMIN_TOKEN/);
    } finally {
      await ctx.close();
    }
  });

  test("kalitsiz yoki noto'g'ri kalit bilan 401", async () => {
    const ctx = await startServer({ adminToken: ADMIN_TOKEN });
    try {
      const none = await fetch(`${ctx.baseUrl}/api/admin/applications`);
      assert.equal(none.status, 401);
      assert.equal(none.headers.get("www-authenticate"), "Bearer");

      const wrong = await fetch(`${ctx.baseUrl}/api/admin/applications`, { headers: { Authorization: "Bearer noto-gri-kalit", "Accept-Language": "ru" } });
      assert.equal(wrong.status, 401);
      assert.equal((await wrong.json()).error, "Неверный ключ доступа.");
    } finally {
      await ctx.close();
    }
  });

  test("ko'p noto'g'ri urinishdan keyin 429", async () => {
    const ctx = await startServer({ adminToken: ADMIN_TOKEN });
    try {
      let last;
      for (let i = 0; i < 21; i += 1) {
        last = await fetch(`${ctx.baseUrl}/api/admin/applications`, { headers: { Authorization: `Bearer wrong-${i}` } });
      }
      assert.equal(last.status, 429);
    } finally {
      await ctx.close();
    }
  });

  test("to'g'ri kalit bilan arizalar, statistika va vakansiyalar ro'yxati", async () => {
    const ctx = await startServer({ adminToken: ADMIN_TOKEN });
    try {
      await postApplication(ctx.baseUrl, { jobId: 4, applicantName: "Ali Valiyev", phone: "+998901000001" }, { "Accept-Language": "ru" });
      await postApplication(ctx.baseUrl, { jobId: 3, applicantName: "Vali Aliyev", phone: "+998901000002", message: "Salom" });
      await postApplication(ctx.baseUrl, { jobId: 4, applicantName: "Sardor Karimov", phone: "+998901000003" });

      const auth = { Authorization: `Bearer ${ADMIN_TOKEN}` };
      const all = await getJson(`${ctx.baseUrl}/api/admin/applications?lang=en`, auth);
      assert.equal(all.total, 3);
      assert.deepEqual(all.stats, { total: 3, last24h: 3, jobsWithApplications: 2 });
      assert.equal(all.applications.length, 3);
      assert.equal(all.applications.find((item) => item.applicantName === "Ali Valiyev").locale, "ru");
      assert.equal(all.applications.find((item) => item.jobId === undefined && item.job.id === 4).job.title, "Frontend developer");
      assert.deepEqual(all.jobs.find((job) => job.id === 4), { id: 4, title: "Frontend developer", company: "TechUz", applications: 2 });

      const filtered = await getJson(`${ctx.baseUrl}/api/admin/applications?jobId=3`, auth);
      assert.equal(filtered.total, 1);
      assert.equal(filtered.applications[0].message, "Salom");
      assert.equal(filtered.stats.total, 3, "umumiy statistika filtrga bog'liq emas");

      const paged = await getJson(`${ctx.baseUrl}/api/admin/applications?limit=1&offset=1`, auth);
      assert.equal(paged.applications.length, 1);
      assert.equal(paged.limit, 1);
      assert.equal(paged.offset, 1);
    } finally {
      await ctx.close();
    }
  });
});

describe("Statik fayllar (frontend)", () => {
  let ctx;

  before(async () => {
    ctx = await startServer();
  });

  after(async () => {
    await ctx.close();
  });

  test("bosh sahifa va /admin frontend papkasidan beriladi", async () => {
    const home = await fetch(`${ctx.baseUrl}/`);
    assert.equal(home.status, 200);
    assert.match(home.headers.get("content-type"), /text\/html/);
    assert.match(await home.text(), /IshTop/);

    const admin = await fetch(`${ctx.baseUrl}/admin`);
    assert.equal(admin.status, 200);
    assert.match(await admin.text(), /admin\.js/);
  });

  test("CSS, JS, shrift, bayroq, favicon va manifest to'g'ri turda beriladi", async () => {
    const expected = {
      "/style.css": /text\/css/,
      "/script.js": /javascript/,
      "/ui.js": /javascript/,
      "/i18n.js": /javascript/,
      "/theme.js": /javascript/,
      "/admin.js": /javascript/,
      "/fonts/manrope-latin-wght-normal.woff2": /font\/woff2/,
      "/flags/uz.svg": /image\/svg\+xml/,
      "/flags/ru.svg": /image\/svg\+xml/,
      "/flags/gb.svg": /image\/svg\+xml/,
      "/favicon.svg": /image\/svg\+xml/,
      "/favicon.ico": /image\/svg\+xml/,
      "/manifest.webmanifest": /manifest\+json/,
    };
    for (const [file, type] of Object.entries(expected)) {
      const response = await fetch(`${ctx.baseUrl}${file}`);
      assert.equal(response.status, 200, file);
      assert.match(response.headers.get("content-type"), type, file);
    }
  });

  test("shrift va bayroqlar uzoq keshlanadi, qolganlari no-cache", async () => {
    const font = await rawRequest(ctx.port, "/fonts/manrope-cyrillic-wght-normal.woff2");
    assert.equal(font.headers["cache-control"], "public, max-age=604800");
    const flag = await rawRequest(ctx.port, "/flags/ru.svg");
    assert.equal(flag.headers["cache-control"], "public, max-age=604800");
    const script = await rawRequest(ctx.port, "/script.js");
    assert.equal(script.headers["cache-control"], "no-cache");
  });

  test("gzip siqish va ETag (304) ishlaydi", async () => {
    const first = await rawRequest(ctx.port, "/style.css", { "Accept-Encoding": "gzip" });
    assert.equal(first.status, 200);
    assert.equal(first.headers["content-encoding"], "gzip");
    assert.ok(first.headers.etag);

    const second = await rawRequest(ctx.port, "/style.css", { "If-None-Match": first.headers.etag });
    assert.equal(second.status, 304);
    assert.equal(second.body.length, 0);
  });

  test("xavfsizlik sarlavhalari (CSP va boshqalar) qo'yiladi", async () => {
    const response = await rawRequest(ctx.port, "/");
    assert.match(response.headers["content-security-policy"], /default-src 'self'/);
    assert.match(response.headers["content-security-policy"], /font-src 'self'/);
    assert.equal(response.headers["x-content-type-options"], "nosniff");
    assert.equal(response.headers["x-frame-options"], "DENY");
  });

  test("frontend papkasidan tashqaridagi fayllar berilmaydi", async () => {
    for (const attempt of ["/..%5cbackend%5capp.js", "/%2e%2e/backend/app.js", "/../backend/app.js", "/.gitignore", "/backend/app.js"]) {
      const response = await rawRequest(ctx.port, attempt);
      assert.equal(response.status, 404, attempt);
      assert.doesNotMatch(response.body.toString(), /createApp/, attempt);
    }
  });

  test("noma'lum sahifa brauzerga 404 HTML sahifa qaytaradi", async () => {
    const response = await fetch(`${ctx.baseUrl}/yoq-sahifa`, { headers: { Accept: "text/html" } });
    assert.equal(response.status, 404);
    assert.match(await response.text(), /notFound\.title/);
  });
});

describe("Cheklovlar", () => {
  test("ariza yuborishda so'rovlar soni cheklanadi (429)", async () => {
    const ctx = await startServer({ applicationRateLimit: { windowMs: 60_000, max: 2 } });
    try {
      const body = { jobId: 3, applicantName: "Ali Valiyev", phone: "+998900000001" };
      assert.equal((await postApplication(ctx.baseUrl, body)).status, 201);
      assert.equal((await postApplication(ctx.baseUrl, { ...body, phone: "+998900000002" })).status, 201);
      const limited = await postApplication(ctx.baseUrl, { ...body, phone: "+998900000003" });
      assert.equal(limited.status, 429);
      assert.ok(Number(limited.headers.get("retry-after")) > 0);
    } finally {
      await ctx.close();
    }
  });

  test("createRateLimiter vaqt oynasi tugagach qayta ruxsat beradi", () => {
    const check = createRateLimiter({ windowMs: 1000, max: 1 });
    assert.equal(check("ip", 0).allowed, true);
    assert.equal(check("ip", 10).allowed, false);
    assert.equal(check("ip", 1000).allowed, true);
  });
});

describe("Yordamchi funksiyalar", () => {
  test("validateApplication bo'shliqlarni tozalaydi va telefonni bir xil ko'rinishga keltiradi", () => {
    const result = validateApplication({
      jobId: "1",
      applicantName: "  Ali   Valiyev  ",
      phone: " +998 90 000 00 00 ",
      message: "  Salom  ",
    });
    assert.deepEqual(result, {
      jobId: 1,
      applicantName: "Ali Valiyev",
      phone: "+998900000000",
      message: "Salom",
    });
  });

  test("normalizePhone bir raqamning har xil yozilishini bir xil qiladi", () => {
    for (const phone of ["+998 90 123 45 67", "90 123 45 67", "998901234567", "(90) 123-45-67"]) {
      assert.equal(normalizePhone(phone), "+998901234567", phone);
    }
    assert.equal(normalizePhone("+7 912 345 67 89"), "+79123456789");
  });

  test("normalizeApostrophes va normalizeSearch", () => {
    assert.equal(normalizeApostrophes("o’qituvchi oʻqish g‘alaba"), "o'qituvchi o'qish g'alaba");
    assert.equal(normalizeSearch("  ЁЛКА   O’QITUVCHI "), "елка o'qituvchi");
  });

  test("parseJobFilters chegaralar, kodlar, ids va saralash", () => {
    const filters = parseJobFilters(new URLSearchParams({ limit: "500", offset: "-5", q: "  Dizayn  ", category: "IT", sort: "salary" }));
    assert.equal(filters.limit, 50);
    assert.equal(filters.offset, 0);
    assert.deepEqual(filters.where, { searchText: { contains: "dizayn" }, category: "it" });
    assert.equal(filters.sort, "salary");

    const defaults = parseJobFilters(new URLSearchParams({ limit: "abc", sort: "boshqa" }));
    assert.equal(defaults.limit, 9);
    assert.equal(defaults.sort, "new");
    assert.deepEqual(defaults.where, {});

    const saved = parseJobFilters(new URLSearchParams({ ids: "3,3,7,x,-1", offset: "20" }));
    assert.deepEqual(saved.where, { id: { in: [3, 7] } });
    assert.equal(saved.limit, 2);
    assert.equal(saved.offset, 0);
  });

  test("localizeJob tarjimani qo'llaydi va ichki maydonlarni chiqarmaydi", () => {
    const job = localizeJob({ ...jobs[1], translations: [{ title: "Frontend developer", description: "EN" }] }, { full: false });
    assert.equal(job.title, "Frontend developer");
    assert.equal(job.description, undefined);
    assert.equal(job.searchText, undefined);
  });

  test("pickLang va message", () => {
    assert.equal(pickLang("ru", "en"), "ru");
    assert.equal(pickLang("de", "en-US,en;q=0.9"), "en");
    assert.equal(pickLang(null, "fr-FR"), "uz");
    assert.equal(message("en", "applicationSent", { title: "X" }), "Your application for “X” has been sent.");
    assert.equal(message("xx", "jobNotFound"), message("uz", "jobNotFound"));
  });
});

describe("Telegram xabarnomasi", () => {
  test("token yoki chat ID bo'lmasa o'chirilgan", () => {
    assert.equal(createTelegramNotifier({ token: "", chatId: "1" }), null);
    assert.equal(createTelegramNotifier({ token: "t", chatId: "" }), null);
  });

  test("Bot API'ga oddiy matnli xabar yuboradi", async () => {
    const calls = [];
    const notify = createTelegramNotifier({
      token: "123:abc",
      chatId: "42",
      fetchImpl: async (url, options) => {
        calls.push({ url, body: JSON.parse(options.body) });
        return { ok: true };
      },
    });
    await notify({
      application: { applicantName: "Ali <b>Valiyev</b>", phone: "+998901234567", locale: "ru", message: "Salom" },
      job: { title: "Frontend dasturchi", company: "TechUz" },
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://api.telegram.org/bot123:abc/sendMessage");
    assert.equal(calls[0].body.chat_id, "42");
    assert.equal(calls[0].body.parse_mode, undefined);
    assert.match(calls[0].body.text, /Ali <b>Valiyev<\/b>/);
    assert.match(calls[0].body.text, /Frontend dasturchi \(TechUz\)/);
  });

  test("Telegram xatosi tashqariga otilmaydi", async () => {
    const errors = [];
    const notify = createTelegramNotifier({
      token: "t",
      chatId: "1",
      fetchImpl: async () => {
        throw new Error("network");
      },
      logger: { error: (...args) => errors.push(args.join(" ")) },
    });
    await notify({ application: { applicantName: "A", phone: "1", locale: "uz" }, job: { title: "T", company: "C" } });
    assert.equal(errors.length, 1);
  });

  test("formatApplicationMessage izohni faqat bo'lsa qo'shadi", () => {
    const base = { application: { applicantName: "A", phone: "+1", locale: "uz" }, job: { title: "T", company: "C" } };
    assert.doesNotMatch(formatApplicationMessage(base), /Izoh/);
    assert.match(formatApplicationMessage({ ...base, application: { ...base.application, message: "Salom" } }), /Izoh: Salom/);
  });
});
