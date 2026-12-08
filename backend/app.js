const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const { promisify } = require("node:util");
const zlib = require("node:zlib");
const { normalizeSearch } = require("../database/search-text");
const { DEFAULT_LANG, message, pickLang } = require("./i18n");

const gzip = promisify(zlib.gzip);

const MAX_BODY_BYTES = 16 * 1024;
const DEFAULT_PAGE_SIZE = 9;
const MAX_PAGE_SIZE = 50;
const MAX_IDS = 100;
const MAX_OFFSET = 10_000;
const MAX_INT = 2_147_483_647;
const MIN_GZIP_BYTES = 1024;
const CODE_PATTERN = /^[a-z_]{1,30}$/;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
const COMPRESSIBLE = new Set([".html", ".css", ".js", ".svg", ".webmanifest", ".txt"]);
// Shrift va bayroqlar deyarli o'zgarmaydi — brauzer uzoq saqlasin.
const LONG_CACHE_PREFIXES = ["/fonts/", "/flags/"];
const STATIC_ALIASES = new Map([
  ["/", "/index.html"],
  ["/admin", "/admin.html"],
  ["/favicon.ico", "/favicon.svg"],
]);

const JOB_ORDER = [{ createdAt: "desc" }, { id: "desc" }];
const SALARY_ORDER = [{ salaryMin: "desc" }, { salaryMax: "desc" }, ...JOB_ORDER];

class HttpError extends Error {
  // key — i18n.js dagi xabar kaliti; fields — { maydon: xabarKaliti }
  constructor(status, key, { fields, params, headers } = {}) {
    super(key);
    this.status = status;
    this.key = key;
    this.fields = fields;
    this.params = params;
    this.headers = headers;
  }
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    Vary: "Accept-Language",
    ...extraHeaders,
  });
  res.end(body);
}

function setCommonHeaders(res) {
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  res.setHeader("Permissions-Policy", "camera=(), geolocation=(), microphone=()");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
}

function setCorsHeaders(req, res, allowedOrigin) {
  const origin = req.headers.origin;

  if (allowedOrigin && origin === allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Vary", "Origin");
  }

  return !origin || !allowedOrigin || origin === allowedOrigin;
}

async function readJson(req) {
  const contentType = req.headers["content-type"] || "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "contentType");
  }

  const chunks = [];
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new HttpError(413, "bodyTooLarge");
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "invalidJson");
  }
}

// Bitta raqam har xil yozilsa ham (+998 90 123 45 67, 901234567, 998901234567)
// bir xil ko'rinishga keltiriladi — takroriy arizani aniqlash shunga bog'liq.
function normalizePhone(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 9) return `+998${digits}`;
  if (digits.length === 12 && digits.startsWith("998")) return `+${digits}`;
  return phone.trim().startsWith("+") ? `+${digits}` : digits;
}

// Ko'rsatish uchun (ism va boshqa matnlarda) apostroflarni o'zgartirmaymiz,
// faqat qidiruvda normalizeSearch ishlatiladi.
function normalizeApostrophes(value) {
  return value.replace(/[‘’ʻʼ`´]/g, "'");
}

function validateApplication(input) {
  const fields = {};
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const jobId = Number(source.jobId);
  const applicantName = typeof source.applicantName === "string" ? source.applicantName.trim().replace(/\s+/g, " ") : "";
  const phone = typeof source.phone === "string" ? source.phone.trim() : "";
  const note = typeof source.message === "string" ? source.message.trim() : "";
  const digitCount = phone.replace(/\D/g, "").length;

  if (!Number.isSafeInteger(jobId) || jobId < 1 || jobId > MAX_INT) fields.jobId = "fieldJobId";
  if (applicantName.length < 2 || applicantName.length > 100) fields.applicantName = "fieldName";
  if (phone.length > 30 || digitCount < 7 || digitCount > 15 || !/^\+?[0-9()\s-]+$/.test(phone)) fields.phone = "fieldPhone";
  if (note.length > 1000) fields.message = "fieldMessage";

  if (Object.keys(fields).length > 0) {
    throw new HttpError(422, "validation", { fields });
  }

  return {
    jobId,
    applicantName,
    phone: normalizePhone(phone),
    message: note || null,
  };
}

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function cleanCode(value) {
  const code = cleanText(value, 30).toLowerCase();
  return code && code !== "all" && CODE_PATTERN.test(code) ? code : "";
}

function clampInt(value, fallback, min, max) {
  const number = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function parseIds(value) {
  if (typeof value !== "string" || !value) return null;
  const ids = [...new Set(value.split(",").map((part) => Number(part.trim())))]
    .filter((id) => Number.isSafeInteger(id) && id > 0 && id <= MAX_INT)
    .slice(0, MAX_IDS);
  return ids;
}

function parseJobFilters(searchParams) {
  const query = normalizeSearch(cleanText(searchParams.get("q"), 100));
  const location = cleanCode(searchParams.get("location"));
  const jobType = cleanCode(searchParams.get("type"));
  const category = cleanCode(searchParams.get("category"));
  const ids = parseIds(searchParams.get("ids"));
  const sort = searchParams.get("sort") === "salary" ? "salary" : "new";
  const where = {};

  if (query) where.searchText = { contains: query };
  if (location) where.location = location;
  if (jobType) where.jobType = jobType;
  if (category) where.category = category;
  if (ids) where.id = { in: ids };

  return {
    where,
    sort,
    orderBy: sort === "salary" ? SALARY_ORDER : JOB_ORDER,
    limit: ids ? Math.max(1, ids.length) : clampInt(searchParams.get("limit"), DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE),
    offset: ids ? 0 : clampInt(searchParams.get("offset"), 0, 0, MAX_OFFSET),
  };
}

function createRateLimiter({ windowMs, max }) {
  const hits = new Map();

  return function check(key, now = Date.now()) {
    const entry = hits.get(key);

    if (!entry || now - entry.start >= windowMs) {
      hits.set(key, { start: now, count: 1 });
      if (hits.size > 5000) {
        for (const [storedKey, value] of hits) {
          if (now - value.start >= windowMs) hits.delete(storedKey);
        }
      }
      return { allowed: true, retryAfter: 0 };
    }

    entry.count += 1;
    if (entry.count > max) {
      return { allowed: false, retryAfter: Math.max(1, Math.ceil((entry.start + windowMs - now) / 1000)) };
    }
    return { allowed: true, retryAfter: 0 };
  };
}

function isUniqueViolation(error) {
  return Boolean(error && typeof error === "object" && error.code === "P2002");
}

// O'zbek tilida tarjima kerak emas (asosiy matn o'zbekcha). Boshqa tilda faqat shu tildagi tarjima olinadi.
function translationSelect(lang) {
  return lang === DEFAULT_LANG
    ? {}
    : { translations: { where: { locale: lang }, select: { title: true, description: true } } };
}

function withTranslations(lang) {
  return lang === DEFAULT_LANG ? {} : { include: translationSelect(lang) };
}

// Bazadagi vakansiyani tanlangan tilga o'giradi (tarjima bo'lmasa — o'zbekcha matn).
function localizeJob(job, { full = true } = {}) {
  const translation = Array.isArray(job.translations) ? job.translations[0] : null;
  const result = {
    id: job.id,
    title: translation?.title || job.title,
    company: job.company,
    location: job.location,
    jobType: job.jobType,
    category: job.category,
    salaryMin: job.salaryMin ?? null,
    salaryMax: job.salaryMax ?? null,
    createdAt: job.createdAt,
  };
  if (full) result.description = translation?.description || job.description;
  return result;
}

function safeEqual(a, b) {
  const hashA = crypto.createHash("sha256").update(String(a)).digest();
  const hashB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function createApp({
  prisma,
  staticDir = path.resolve(__dirname, "..", "frontend"),
  allowedOrigin = "",
  logger = console,
  applicationRateLimit = { windowMs: 10 * 60 * 1000, max: 10 },
  adminToken = "",
  onApplication = null,
} = {}) {
  if (!prisma) {
    throw new TypeError("createApp uchun prisma obyekti kerak.");
  }

  const staticRoot = path.resolve(staticDir);
  const checkApplicationLimit = createRateLimiter(applicationRateLimit);
  const checkAdminFailures = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 20 });

  function ensureMethod(ctx, allowed) {
    if (allowed.includes(ctx.req.method)) return true;
    sendJson(ctx.res, 405, { error: message(ctx.lang, "methodNotAllowed") }, { Allow: allowed.join(", ") });
    return false;
  }

  function resolveStaticPath(pathname) {
    let decoded;
    try {
      decoded = decodeURIComponent(STATIC_ALIASES.get(pathname) || pathname);
    } catch {
      return null;
    }

    if (decoded.includes("\0") || decoded.split(/[\\/]/).some((part) => part.startsWith("."))) {
      return null;
    }

    const filePath = path.resolve(staticRoot, `.${decoded}`);
    if (!filePath.startsWith(staticRoot + path.sep)) return null;
    if (!MIME_TYPES[path.extname(filePath).toLowerCase()]) return null;
    return filePath;
  }

  async function sendFile(req, res, filePath, { status = 200, pathname = "" } = {}) {
    let stat;
    try {
      stat = await fs.stat(filePath);
    } catch (error) {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
      throw error;
    }
    if (!stat.isFile()) return false;

    const extension = path.extname(filePath).toLowerCase();
    const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
    const longCache = LONG_CACHE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
    const headers = {
      "Content-Type": MIME_TYPES[extension],
      "Cache-Control": longCache ? "public, max-age=604800" : "no-cache",
      ETag: etag,
      Vary: "Accept-Encoding",
    };

    if (status === 200 && req.headers["if-none-match"] === etag) {
      res.writeHead(304, headers);
      res.end();
      return true;
    }

    let content = await fs.readFile(filePath);
    const acceptsGzip = /\bgzip\b/i.test(req.headers["accept-encoding"] || "");
    if (COMPRESSIBLE.has(extension) && acceptsGzip && content.length >= MIN_GZIP_BYTES) {
      content = await gzip(content);
      headers["Content-Encoding"] = "gzip";
    }

    headers["Content-Length"] = content.length;
    res.writeHead(status, headers);
    res.end(req.method === "HEAD" ? undefined : content);
    return true;
  }

  async function sendNotFound(ctx) {
    const { req, res } = ctx;
    const wantsHtml = (req.method === "GET" || req.method === "HEAD") && /text\/html/.test(req.headers.accept || "");
    if (wantsHtml && await sendFile(req, res, path.join(staticRoot, "404.html"), { status: 404 })) return;
    sendJson(res, 404, { error: message(ctx.lang, "pageNotFound") });
  }

  async function handleJobs(ctx) {
    if (!ensureMethod(ctx, ["GET"])) return;

    const { where, orderBy, limit, offset, sort } = parseJobFilters(ctx.url.searchParams);
    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        orderBy,
        skip: offset,
        take: limit,
        ...withTranslations(ctx.lang),
      }),
      prisma.job.count({ where }),
    ]);

    sendJson(ctx.res, 200, {
      jobs: jobs.map((job) => localizeJob(job)),
      count: jobs.length,
      total,
      limit,
      offset,
      sort,
      lang: ctx.lang,
      hasMore: offset + jobs.length < total,
    });
  }

  async function handleMeta(ctx) {
    if (!ensureMethod(ctx, ["GET"])) return;

    const groupCount = (field) => prisma.job.groupBy({
      by: [field],
      _count: { _all: true },
      orderBy: { [field]: "asc" },
    });

    const [total, byLocation, byType, byCategory, companies, latest] = await Promise.all([
      prisma.job.count(),
      groupCount("location"),
      groupCount("jobType"),
      groupCount("category"),
      prisma.job.findMany({ distinct: ["company"], select: { company: true } }),
      prisma.job.findMany({
        orderBy: JOB_ORDER,
        take: 3,
        ...withTranslations(ctx.lang),
      }),
    ]);

    const toCounts = (rows, field) => rows.map((row) => ({ code: row[field], count: row._count._all }));

    sendJson(ctx.res, 200, {
      lang: ctx.lang,
      stats: {
        jobs: total,
        companies: companies.length,
        locations: byLocation.length,
        categories: byCategory.length,
      },
      locations: toCounts(byLocation, "location"),
      jobTypes: toCounts(byType, "jobType"),
      categories: toCounts(byCategory, "category"),
      latest: latest.map((job) => localizeJob(job, { full: false })),
    });
  }

  async function handleJob(ctx, id) {
    if (!ensureMethod(ctx, ["GET"])) return;
    if (!Number.isSafeInteger(id) || id > MAX_INT) throw new HttpError(404, "jobNotFound");

    const job = await prisma.job.findUnique({
      where: { id },
      ...withTranslations(ctx.lang),
    });
    if (!job) throw new HttpError(404, "jobNotFound");
    sendJson(ctx.res, 200, { job: localizeJob(job) });
  }

  async function handleApplications(ctx) {
    if (!ensureMethod(ctx, ["POST"])) return;

    const limit = checkApplicationLimit(ctx.req.socket.remoteAddress || "unknown");
    if (!limit.allowed) {
      throw new HttpError(429, "rateLimited", { headers: { "Retry-After": String(limit.retryAfter) } });
    }

    const data = validateApplication(await readJson(ctx.req));
    const job = await prisma.job.findUnique({
      where: { id: data.jobId },
      ...withTranslations(ctx.lang),
    });
    if (!job) throw new HttpError(404, "selectedJobNotFound");

    const existing = await prisma.application.findFirst({
      where: { jobId: data.jobId, phone: data.phone },
      select: { id: true },
    });
    if (existing) throw new HttpError(409, "duplicate");

    let application;
    try {
      application = await prisma.application.create({
        data: { ...data, locale: ctx.lang },
        select: { id: true, jobId: true, appliedAt: true },
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new HttpError(409, "duplicate");
      throw error;
    }

    if (typeof onApplication === "function") {
      // Javobni kutib turmaymiz: xabarnoma ishlamasa ham ariza saqlangan.
      Promise.resolve()
        .then(() => onApplication({
          application: { ...data, ...application, locale: ctx.lang },
          job: { id: job.id, title: job.title, company: job.company },
        }))
        .catch((error) => logger.error("Ariza xabarnomasida xato:", error));
    }

    const localized = localizeJob(job, { full: false });
    sendJson(ctx.res, 201, {
      application,
      message: message(ctx.lang, "applicationSent", { title: localized.title }),
    });
  }

  function requireAdmin(ctx) {
    if (!adminToken) throw new HttpError(503, "adminDisabled");

    const ip = ctx.req.socket.remoteAddress || "unknown";
    const header = ctx.req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

    if (!token || !safeEqual(token, adminToken)) {
      const limit = checkAdminFailures(ip);
      if (!limit.allowed) {
        throw new HttpError(429, "rateLimited", { headers: { "Retry-After": String(limit.retryAfter) } });
      }
      throw new HttpError(401, "unauthorized", { headers: { "WWW-Authenticate": "Bearer" } });
    }
  }

  async function handleAdminApplications(ctx) {
    if (!ensureMethod(ctx, ["GET"])) return;
    requireAdmin(ctx);

    const params = ctx.url.searchParams;
    const jobId = clampInt(params.get("jobId"), 0, 0, MAX_INT);
    const where = jobId ? { jobId } : {};
    const limit = clampInt(params.get("limit"), 50, 1, 200);
    const offset = clampInt(params.get("offset"), 0, 0, MAX_OFFSET);

    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [applications, total, jobs, allTotal, last24h] = await Promise.all([
      prisma.application.findMany({
        where,
        orderBy: [{ appliedAt: "desc" }, { id: "desc" }],
        skip: offset,
        take: limit,
        include: {
          job: {
            select: { id: true, title: true, company: true, ...translationSelect(ctx.lang) },
          },
        },
      }),
      prisma.application.count({ where }),
      prisma.job.findMany({
        orderBy: JOB_ORDER,
        select: { id: true, title: true, company: true, ...translationSelect(ctx.lang), _count: { select: { applications: true } } },
      }),
      prisma.application.count(),
      prisma.application.count({ where: { appliedAt: { gte: dayAgo } } }),
    ]);

    sendJson(ctx.res, 200, {
      total,
      limit,
      offset,
      stats: {
        total: allTotal,
        last24h,
        jobsWithApplications: jobs.filter((job) => job._count.applications > 0).length,
      },
      applications: applications.map((item) => ({
        id: item.id,
        applicantName: item.applicantName,
        phone: item.phone,
        message: item.message,
        locale: item.locale,
        appliedAt: item.appliedAt,
        job: {
          id: item.job.id,
          title: item.job.translations?.[0]?.title || item.job.title,
          company: item.job.company,
        },
      })),
      jobs: jobs.map((job) => ({
        id: job.id,
        title: job.translations?.[0]?.title || job.title,
        company: job.company,
        applications: job._count.applications,
      })),
    });
  }

  async function handleRequest(req, res) {
    setCommonHeaders(res);
    const corsAllowed = setCorsHeaders(req, res, allowedOrigin);
    const url = new URL(req.url || "/", "http://localhost");
    const { pathname } = url;
    const ctx = { req, res, url, lang: pickLang(url.searchParams.get("lang"), req.headers["accept-language"]) };
    res.ctxLang = ctx.lang;

    if (req.method === "OPTIONS") {
      if (!corsAllowed) {
        sendJson(res, 403, { error: message(ctx.lang, "originForbidden") });
        return;
      }
      res.writeHead(204, {
        "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept-Language",
        "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
        "Access-Control-Max-Age": "600",
      });
      res.end();
      return;
    }

    if (pathname === "/health") {
      if (!ensureMethod(ctx, ["GET"])) return;
      await prisma.$queryRawUnsafe("SELECT 1");
      sendJson(res, 200, { status: "ok", database: "connected" });
      return;
    }

    if (pathname === "/api/jobs") return handleJobs(ctx);
    if (pathname === "/api/meta") return handleMeta(ctx);
    if (pathname === "/api/applications") return handleApplications(ctx);
    if (pathname === "/api/admin/applications") return handleAdminApplications(ctx);

    const jobMatch = pathname.match(/^\/api\/jobs\/(\d{1,12})$/);
    if (jobMatch) return handleJob(ctx, Number(jobMatch[1]));

    if (pathname.startsWith("/api/")) {
      sendJson(res, 404, { error: message(ctx.lang, "apiNotFound") });
      return;
    }

    if (req.method === "GET" || req.method === "HEAD") {
      const filePath = resolveStaticPath(pathname);
      if (filePath && await sendFile(req, res, filePath, { pathname })) return;
    }

    await sendNotFound(ctx);
  }

  return http.createServer((req, res) => {
    handleRequest(req, res).catch((error) => {
      if (res.headersSent) {
        res.destroy();
        return;
      }

      const lang = res.ctxLang || DEFAULT_LANG;
      if (error instanceof HttpError) {
        const payload = { error: message(lang, error.key, error.params) };
        if (error.fields) {
          payload.fields = Object.fromEntries(Object.entries(error.fields).map(([field, key]) => [field, message(lang, key)]));
        }
        sendJson(res, error.status, payload, error.headers);
        return;
      }

      logger.error("Kutilmagan server xatosi:", error);
      sendJson(res, 500, { error: message(lang, "serverError") });
    });
  });
}

module.exports = {
  HttpError,
  createApp,
  createRateLimiter,
  localizeJob,
  normalizeApostrophes,
  normalizePhone,
  parseJobFilters,
  validateApplication,
};
