const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const path = require("node:path");
const { createApp, validateApplication } = require("../app");

const jobs = [
  {
    id: 1,
    title: "Frontend dasturchi",
    company: "TechUz",
    location: "Toshkent",
    jobType: "To'liq stavka",
    salary: "6 000 000 so'm",
    description: "HTML, CSS va JavaScript",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  },
];

const savedApplications = [];
const prisma = {
  $queryRawUnsafe: async () => [{ ok: 1 }],
  job: {
    findMany: async () => jobs,
    findUnique: async ({ where }) => jobs.find((job) => job.id === where.id) || null,
  },
  application: {
    create: async ({ data }) => {
      const application = {
        id: savedApplications.length + 1,
        jobId: data.jobId,
        appliedAt: new Date("2026-01-02T00:00:00.000Z"),
      };
      savedApplications.push({ ...data, ...application });
      return application;
    },
  },
};

const silentLogger = { error() {} };
const server = createApp({
  prisma,
  logger: silentLogger,
  staticDir: path.resolve(__dirname, "../.."),
});
let baseUrl;

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("health endpoint baza holatini qaytaradi", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok", database: "connected" });
});

test("bosh sahifa backend orqali beriladi", async () => {
  const response = await fetch(`${baseUrl}/`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/html/);
  assert.match(await response.text(), /IshTop/);
});

test("GET /api/jobs vakansiyalarni qaytaradi", async () => {
  const response = await fetch(`${baseUrl}/api/jobs`);
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.count, 1);
  assert.equal(payload.jobs[0].title, "Frontend dasturchi");
});

test("mavjud bo'lmagan vakansiya 404 qaytaradi", async () => {
  const response = await fetch(`${baseUrl}/api/jobs/999`);
  assert.equal(response.status, 404);
  assert.match((await response.json()).error, /topilmadi/i);
});

test("noto'g'ri ariza 422 va maydon xatolarini qaytaradi", async () => {
  const response = await fetch(`${baseUrl}/api/applications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId: 0, applicantName: "A", phone: "12" }),
  });
  const payload = await response.json();
  assert.equal(response.status, 422);
  assert.ok(payload.fields.jobId);
  assert.ok(payload.fields.applicantName);
  assert.ok(payload.fields.phone);
});

test("to'g'ri ariza saqlanadi", async () => {
  const response = await fetch(`${baseUrl}/api/applications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jobId: 1,
      applicantName: "Nozima Karimova",
      phone: "+998 90 123 45 67",
      message: "Suhbatga tayyorman.",
    }),
  });
  const payload = await response.json();
  assert.equal(response.status, 201);
  assert.equal(payload.application.jobId, 1);
  assert.equal(savedApplications.at(-1).applicantName, "Nozima Karimova");
});

test("validateApplication bo'shliqlarni tozalaydi", () => {
  const result = validateApplication({
    jobId: "1",
    applicantName: "  Ali Valiyev  ",
    phone: " +998 90 000 00 00 ",
    message: "  Salom  ",
  });
  assert.deepEqual(result, {
    jobId: 1,
    applicantName: "Ali Valiyev",
    phone: "+998 90 000 00 00",
    message: "Salom",
  });
});
