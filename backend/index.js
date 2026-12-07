const path = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { createApp } = require("./app");

const prisma = new PrismaClient();
const port = Number(process.env.PORT || 5000);
const host = process.env.HOST || "0.0.0.0";

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT 1–65535 oralig'idagi son bo'lishi kerak.");
}

const server = createApp({
  prisma,
  staticDir: path.resolve(__dirname, ".."),
  allowedOrigin: process.env.ALLOWED_ORIGIN || "",
});

server.listen(port, host, () => {
  console.log(`IshTop http://localhost:${port} manzilida ishga tushdi.`);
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
