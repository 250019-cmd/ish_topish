const os = require("node:os");
const path = require("node:path");

// Loyiha npm workspaces'ga o'tgan: paketlar ildizdagi node_modules'da turadi.
// Eski backend/node_modules qolib ketsa, server eski Prisma client bilan
// eski joydagi bazaga ulanib qoladi — shuning uchun aniq xabar bilan to'xtaymiz.
const prismaClientPath = require.resolve("@prisma/client");
if (prismaClientPath.startsWith(path.join(__dirname, "node_modules") + path.sep)) {
  console.error([
    "Eski backend/node_modules papkasi topildi (loyiha tuzilmasi o'zgargan).",
    "Uni o'chiring va loyiha ildizida qayta o'rnating:",
    "  1) backend/node_modules papkasini o'chiring",
    "  2) loyiha ildizida: npm install && npm run setup",
  ].join("\n"));
  process.exit(1);
}

// backend/.env bo'lsa, undagi sozlamalarni o'qiymiz (namuna: backend/.env.example).
const envFile = path.join(__dirname, ".env");
if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(envFile);
  } catch (error) {
    if (error.code !== "ENOENT") console.warn(".env faylini o'qib bo'lmadi:", error.message);
  }
}

const { PrismaClient } = require("@prisma/client");
const { createApp } = require("./app");
const { createTelegramNotifier } = require("./notify");

const prisma = new PrismaClient();
const port = Number(process.env.PORT || 5000);
const host = process.env.HOST || "0.0.0.0";
const adminToken = (process.env.ADMIN_TOKEN || "").trim();

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT 1–65535 oralig'idagi son bo'lishi kerak.");
}
if (adminToken && adminToken.length < 12) {
  throw new Error("ADMIN_TOKEN kamida 12 ta belgidan iborat bo'lishi kerak.");
}

const telegramNotifier = createTelegramNotifier({
  token: process.env.TELEGRAM_BOT_TOKEN,
  chatId: process.env.TELEGRAM_CHAT_ID,
});

const server = createApp({
  prisma,
  staticDir: path.resolve(__dirname, "..", "frontend"),
  allowedOrigin: process.env.ALLOWED_ORIGIN || "",
  adminToken,
  onApplication: telegramNotifier,
});

function networkAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((item) => item && item.family === "IPv4" && !item.internal)
    .map((item) => item.address);
}

server.listen(port, host, () => {
  console.log(`IshTop ishga tushdi: http://localhost:${port}`);
  console.log(`Arizalar paneli: http://localhost:${port}/admin ${adminToken ? "(yoqilgan)" : "(o'chirilgan — ADMIN_TOKEN sozlanmagan)"}`);
  console.log(`Telegram xabarnomasi: ${telegramNotifier ? "yoqilgan" : "o'chirilgan"}`);
  if (host === "0.0.0.0") {
    for (const address of networkAddresses()) {
      console.log(`Telefon/boshqa qurilmadan (shu Wi-Fi): http://${address}:${port}`);
    }
  }
});

let isClosing = false;
async function shutdown(signal) {
  if (isClosing) return;
  isClosing = true;
  console.log(`${signal} qabul qilindi, server yopilmoqda...`);

  const forceTimer = setTimeout(() => process.exit(1), 10_000);
  forceTimer.unref();

  server.close(async () => {
    await prisma.$disconnect();
    clearTimeout(forceTimer);
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

server.on("error", async (error) => {
  console.error("Serverni ishga tushirib bo'lmadi:", error.message);
  await prisma.$disconnect();
  process.exit(1);
});
