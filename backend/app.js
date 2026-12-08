const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");

const MAX_BODY_BYTES = 16 * 1024;
const STATIC_FILES = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ["/script.js", ["script.js", "text/javascript; charset=utf-8"]],
]);

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function setCommonHeaders(res) {
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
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
    throw new HttpError(415, "Content-Type application/json bo'lishi kerak.");
  }

  const chunks = [];
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new HttpError(413, "So'rov hajmi juda katta.");
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "JSON formati noto'g'ri.");
  }
}

function validateApplication(input) {
  const errors = {};
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const jobId = Number(source.jobId);
  const applicantName = typeof source.applicantName === "string" ? source.applicantName.trim() : "";
  const phone = typeof source.phone === "string" ? source.phone.trim() : "";
  const message = typeof source.message === "string" ? source.message.trim() : "";
  const digitCount = phone.replace(/\D/g, "").length;

  if (!Number.isInteger(jobId) || jobId < 1) {
    errors.jobId = "Vakansiya noto'g'ri tanlangan.";
  }
  if (applicantName.length < 2 || applicantName.length > 100) {
    errors.applicantName = "Ism-familiya 2–100 ta belgidan iborat bo'lishi kerak.";
  }
  if (phone.length > 30 || digitCount < 7 || digitCount > 15 || !/^\+?[0-9()\s-]+$/.test(phone)) {
    errors.phone = "Telefon raqamini to'g'ri kiriting.";
  }
  if (message.length > 1000) {
    errors.message = "Izoh 1000 ta belgidan oshmasligi kerak.";
  }

  if (Object.keys(errors).length > 0) {
    throw new HttpError(422, "Kiritilgan ma'lumotlarni tekshiring.", errors);
  }

  return {
    jobId,
    applicantName,
    phone,
    message: message || null,
  };
}

function cleanQuery(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function createApp({ prisma, staticDir = path.resolve(__dirname, ".."), allowedOrigin = "", logger = console } = {}) {
  if (!prisma) {
    throw new TypeError("createApp uchun prisma obyekti kerak.");
  }

  async function serveStatic(req, res, pathname) {
    const definition = STATIC_FILES.get(pathname);
    if (!definition) return false;

    const [fileName, contentType] = definition;
    const content = await fs.readFile(path.join(staticDir, fileName));
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": content.length,
      "Cache-Control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : content);
    return true;
  }

  async function handleRequest(req, res) {
    setCommonHeaders(res);
    const corsAllowed = setCorsHeaders(req, res, allowedOrigin);
    const url = new URL(req.url || "/", "http://localhost");
    const { pathname } = url;

    if (req.method === "OPTIONS") {
      if (!corsAllowed) {
        sendJson(res, 403, { error: "Bu manbaga ruxsat berilmagan." });
        return;
      }
      res.writeHead(204, {
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
        "Access-Control-Max-Age": "600",
      });
      res.end();
      return;
    }

    if (pathname === "/health") {
      if (req.method !== "GET") {
        sendJson(res, 405, { error: "Bu metod qo'llab-quvvatlanmaydi." }, { Allow: "GET" });
        return;
      }
      await prisma.$queryRawUnsafe("SELECT 1");
      sendJson(res, 200, { status: "ok", database: "connected" });
      return;
    }

    if (pathname === "/api/jobs") {
      if (req.method !== "GET") {
        sendJson(res, 405, { error: "Bu metod qo'llab-quvvatlanmaydi." }, { Allow: "GET" });
        return;
      }

      const query = cleanQuery(url.searchParams.get("q"), 100);
      const location = cleanQuery(url.searchParams.get("location"), 80);
      const where = {};

      if (query) {
        where.OR = [
          { title: { contains: query } },
          { company: { contains: query } },
          { description: { contains: query } },
        ];
      }
      if (location) where.location = location;

      const jobs = await prisma.job.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      sendJson(res, 200, { jobs, count: jobs.length });
      return;
    }

    const jobMatch = pathname.match(/^\/api\/jobs\/(\d+)$/);
    if (jobMatch) {
      if (req.method !== "GET") {
        sendJson(res, 405, { error: "Bu metod qo'llab-quvvatlanmaydi." }, { Allow: "GET" });
        return;
      }
      const job = await prisma.job.findUnique({ where: { id: Number(jobMatch[1]) } });
      if (!job) throw new HttpError(404, "Vakansiya topilmadi.");
      sendJson(res, 200, { job });
      return;
    }

    if (pathname === "/api/applications") {
      if (req.method !== "POST") {
        sendJson(res, 405, { error: "Bu metod qo'llab-quvvatlanmaydi." }, { Allow: "POST" });
        return;
      }

      const data = validateApplication(await readJson(req));
      const job = await prisma.job.findUnique({
        where: { id: data.jobId },
        select: { id: true, title: true },
      });
      if (!job) throw new HttpError(404, "Tanlangan vakansiya topilmadi.");

      const application = await prisma.application.create({
        data,
        select: { id: true, jobId: true, appliedAt: true },
      });
      sendJson(res, 201, {
        application,
        message: `“${job.title}” vakansiyasiga arizangiz yuborildi.`,
      });
      return;
    }

    if ((req.method === "GET" || req.method === "HEAD") && await serveStatic(req, res, pathname)) {
      return;
    }

    sendJson(res, 404, { error: "Sahifa topilmadi." });
  }

  return http.createServer((req, res) => {
    handleRequest(req, res).catch((error) => {
      if (res.headersSent) {
        res.destroy();
        return;
      }

      if (error instanceof HttpError) {
        sendJson(res, error.status, {
          error: error.message,
          ...(error.details ? { fields: error.details } : {}),
        });
        return;
      }

      logger.error("Kutilmagan server xatosi:", error);
      sendJson(res, 500, { error: "Ichki server xatosi yuz berdi." });
    });
  });
}

module.exports = {
  HttpError,
  createApp,
  validateApplication,
};
