// Server javoblaridagi xabarlar uch tilda.
// Til so'rovdagi ?lang= yoki Accept-Language sarlavhasidan aniqlanadi.

const SUPPORTED = ["uz", "ru", "en"];
const DEFAULT_LANG = "uz";

const MESSAGES = {
  uz: {
    methodNotAllowed: "Bu metod qo'llab-quvvatlanmaydi.",
    pageNotFound: "Sahifa topilmadi.",
    apiNotFound: "API manzili topilmadi.",
    jobNotFound: "Vakansiya topilmadi.",
    selectedJobNotFound: "Tanlangan vakansiya topilmadi.",
    contentType: "Content-Type application/json bo'lishi kerak.",
    bodyTooLarge: "So'rov hajmi juda katta.",
    invalidJson: "JSON formati noto'g'ri.",
    validation: "Kiritilgan ma'lumotlarni tekshiring.",
    fieldJobId: "Vakansiya noto'g'ri tanlangan.",
    fieldName: "Ism-familiya 2–100 ta belgidan iborat bo'lishi kerak.",
    fieldPhone: "Telefon raqamini to'g'ri kiriting.",
    fieldMessage: "Izoh 1000 ta belgidan oshmasligi kerak.",
    duplicate: "Bu telefon raqami bilan ushbu vakansiyaga allaqachon ariza yuborilgan.",
    rateLimited: "Juda ko'p urinish bo'ldi. Birozdan keyin qayta urinib ko'ring.",
    serverError: "Ichki server xatosi yuz berdi.",
    originForbidden: "Bu manbaga ruxsat berilmagan.",
    applicationSent: "“{title}” vakansiyasiga arizangiz yuborildi.",
    adminDisabled: "Arizalar paneli o'chirilgan: serverda ADMIN_TOKEN sozlanmagan.",
    unauthorized: "Kirish kaliti noto'g'ri.",
  },
  ru: {
    methodNotAllowed: "Этот метод не поддерживается.",
    pageNotFound: "Страница не найдена.",
    apiNotFound: "Адрес API не найден.",
    jobNotFound: "Вакансия не найдена.",
    selectedJobNotFound: "Выбранная вакансия не найдена.",
    contentType: "Content-Type должен быть application/json.",
    bodyTooLarge: "Слишком большой запрос.",
    invalidJson: "Неверный формат JSON.",
    validation: "Проверьте введённые данные.",
    fieldJobId: "Вакансия выбрана неверно.",
    fieldName: "Имя и фамилия должны содержать от 2 до 100 символов.",
    fieldPhone: "Введите корректный номер телефона.",
    fieldMessage: "Комментарий не должен превышать 1000 символов.",
    duplicate: "С этого номера телефона уже отправлен отклик на эту вакансию.",
    rateLimited: "Слишком много попыток. Повторите немного позже.",
    serverError: "Внутренняя ошибка сервера.",
    originForbidden: "Доступ с этого источника запрещён.",
    applicationSent: "Ваш отклик на вакансию «{title}» отправлен.",
    adminDisabled: "Панель откликов отключена: на сервере не задан ADMIN_TOKEN.",
    unauthorized: "Неверный ключ доступа.",
  },
  en: {
    methodNotAllowed: "This method is not supported.",
    pageNotFound: "Page not found.",
    apiNotFound: "API route not found.",
    jobNotFound: "Job not found.",
    selectedJobNotFound: "The selected job was not found.",
    contentType: "Content-Type must be application/json.",
    bodyTooLarge: "The request is too large.",
    invalidJson: "Invalid JSON.",
    validation: "Please check the information you entered.",
    fieldJobId: "Invalid job selected.",
    fieldName: "Full name must be 2–100 characters long.",
    fieldPhone: "Please enter a valid phone number.",
    fieldMessage: "The note must not exceed 1000 characters.",
    duplicate: "An application for this job has already been sent from this phone number.",
    rateLimited: "Too many attempts. Please try again a little later.",
    serverError: "Internal server error.",
    originForbidden: "Requests from this origin are not allowed.",
    applicationSent: "Your application for “{title}” has been sent.",
    adminDisabled: "The applications panel is disabled: ADMIN_TOKEN is not set on the server.",
    unauthorized: "Invalid access key.",
  },
};

function pickLang(requested, acceptLanguage) {
  if (SUPPORTED.includes(requested)) return requested;
  const header = typeof acceptLanguage === "string" ? acceptLanguage : "";
  for (const part of header.split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (SUPPORTED.includes(code)) return code;
  }
  return DEFAULT_LANG;
}

function message(lang, key, params = {}) {
  const text = (MESSAGES[lang] && MESSAGES[lang][key]) || MESSAGES[DEFAULT_LANG][key] || key;
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

module.exports = { DEFAULT_LANG, MESSAGES, SUPPORTED, message, pickLang };
