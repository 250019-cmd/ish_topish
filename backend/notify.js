// Yangi ariza kelganda ish beruvchiga Telegram orqali xabar yuborish (ixtiyoriy).
// Yoqish uchun backend/.env faylida TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID ni yozing.
// Sozlanmagan bo'lsa, hech narsa yuborilmaydi. Telegram ishlamasa ham ariza saqlanaveradi.

function formatApplicationMessage({ application, job }) {
  const lines = [
    "🆕 Yangi ariza — IshTop",
    "",
    `Vakansiya: ${job.title} (${job.company})`,
    `Nomzod: ${application.applicantName}`,
    `Telefon: ${application.phone}`,
    `Til: ${application.locale}`,
  ];
  if (application.message) lines.push("", `Izoh: ${application.message}`);
  return lines.join("\n");
}

function createTelegramNotifier({ token, chatId, fetchImpl = globalThis.fetch, logger = console, timeoutMs = 5000 } = {}) {
  if (!token || !chatId) return null;

  return async function notify(payload) {
    try {
      const response = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // parse_mode berilmagan — matn oddiy matn sifatida yuboriladi, belgilar "buzib" yubormaydi.
        body: JSON.stringify({
          chat_id: chatId,
          text: formatApplicationMessage(payload),
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        logger.error(`Telegram xabari yuborilmadi: HTTP ${response.status}`);
      }
    } catch (error) {
      logger.error("Telegram xabari yuborilmadi:", error.message);
    }
  };
}

module.exports = { createTelegramNotifier, formatApplicationMessage };
