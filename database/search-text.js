// Qidiruv uchun matnni bir xil ko'rinishga keltirish.
// Seed (database/seed.js) va backend (backend/app.js) ikkalasi ham shu funksiyalardan foydalanadi,
// shunda saqlangan matn va qidiruv so'zi bir xil qoidada solishtiriladi.

// Hudud, ish turi va kategoriya nomlari uch tilda — "Ташкент" deb qidirsa ham topilsin.
const LABELS = {
  location: {
    tashkent: ["Toshkent", "Ташкент", "Tashkent"],
    samarkand: ["Samarqand", "Самарканд", "Samarkand"],
    bukhara: ["Buxoro", "Бухара", "Bukhara"],
    fergana: ["Farg'ona", "Фергана", "Fergana"],
    namangan: ["Namangan", "Наманган", "Namangan"],
    andijan: ["Andijon", "Андижан", "Andijan"],
    remote: ["Masofaviy", "Удалённо", "Remote"],
  },
  jobType: {
    full_time: ["To'liq stavka", "Полная занятость", "Full-time"],
    part_time: ["Yarim stavka", "Частичная занятость", "Part-time"],
    internship: ["Amaliyot", "Стажировка", "Internship"],
    project: ["Loyiha asosida", "Проектная работа", "Project-based"],
  },
  category: {
    it: ["IT va dasturlash", "IT и разработка", "IT & Development"],
    design: ["Dizayn", "Дизайн", "Design"],
    marketing: ["Marketing", "Маркетинг", "Marketing"],
    sales: ["Savdo", "Продажи", "Sales"],
    education: ["Ta'lim", "Образование", "Education"],
    finance: ["Moliya", "Финансы", "Finance"],
    healthcare: ["Tibbiyot", "Медицина", "Healthcare"],
    logistics: ["Logistika", "Логистика", "Logistics"],
  },
};

function normalizeSearch(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/ё/g, "е")
    // iPhone ’, o'zbekcha ʻ va boshqa apostroflar oddiy ' ga
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function buildSearchText(job, translations = []) {
  const parts = [
    job.title,
    job.company,
    job.description,
    ...translations.flatMap((item) => [item.title, item.description]),
    ...(LABELS.location[job.location] || []),
    ...(LABELS.jobType[job.jobType] || []),
    ...(LABELS.category[job.category] || []),
  ];
  return normalizeSearch(parts.filter(Boolean).join(" | "));
}

module.exports = { LABELS, buildSearchText, normalizeSearch };
