// Namunaviy vakansiyalarni bazaga qo'shadi (baza bo'sh bo'lsagina).
// Ishga tushirish (loyiha ildizida): npm run db:seed
// Bazani tozalab, qaytadan to'ldirish: npm run db:reset
// @prisma/client loyiha ildizidagi node_modules'dan olinadi (npm workspaces).
const { PrismaClient } = require("@prisma/client");
const { buildSearchText } = require("./search-text");

const prisma = new PrismaClient();
const M = 1_000_000;

// title/description — o'zbekcha (asosiy), ru/en — tarjimalar.
const jobs = [
  {
    title: "Junior Frontend dasturchi",
    company: "TechStart",
    location: "tashkent",
    jobType: "full_time",
    category: "it",
    salaryMin: 4.5 * M,
    salaryMax: 7 * M,
    description: "HTML, CSS va JavaScript asoslarini biladigan, jamoada o'sishga tayyor dasturchi kerak. Git bilan ishlash va moslashuvchan (responsive) sahifalar yasash tajribasi afzallik.",
    ru: {
      title: "Junior Frontend-разработчик",
      description: "Ищем разработчика со знанием основ HTML, CSS и JavaScript, готового расти в команде. Опыт работы с Git и вёрстки адаптивных страниц будет преимуществом.",
    },
    en: {
      title: "Junior Frontend Developer",
      description: "We are looking for a developer who knows the basics of HTML, CSS and JavaScript and is ready to grow in a team. Experience with Git and responsive layouts is a plus.",
    },
  },
  {
    title: "UI/UX dizayner",
    company: "IjodHub",
    location: "remote",
    jobType: "full_time",
    category: "design",
    salaryMin: 5 * M,
    salaryMax: 9 * M,
    description: "Veb va mobil mahsulotlar uchun tushunarli interfeyslar va prototiplar tayyorlash. Figma'da ishlash va foydalanuvchi tadqiqotlarini o'tkazish ko'nikmasi kerak.",
    ru: {
      title: "UI/UX-дизайнер",
      description: "Проектирование понятных интерфейсов и прототипов для веб- и мобильных продуктов. Нужны уверенная работа в Figma и навыки пользовательских исследований.",
    },
    en: {
      title: "UI/UX Designer",
      description: "Design clear interfaces and prototypes for web and mobile products. Strong Figma skills and experience with user research are required.",
    },
  },
  {
    title: "SMM mutaxassisi",
    company: "MarketPro",
    location: "tashkent",
    jobType: "full_time",
    category: "marketing",
    salaryMin: 3.5 * M,
    salaryMax: 6 * M,
    description: "Kontent reja tuzish, postlar tayyorlash va ijtimoiy tarmoqlar natijasini tahlil qilish. Instagram va Telegram kanallarini yuritish tajribasi talab etiladi.",
    ru: {
      title: "SMM-специалист",
      description: "Составление контент-плана, подготовка публикаций и анализ результатов в соцсетях. Требуется опыт ведения Instagram и Telegram-каналов.",
    },
    en: {
      title: "SMM Specialist",
      description: "Build content plans, prepare posts and analyse social media performance. Experience running Instagram and Telegram channels is required.",
    },
  },
  {
    title: "Mijozlar bilan ishlash menejeri",
    company: "Yuksalish Group",
    location: "samarkand",
    jobType: "full_time",
    category: "sales",
    salaryMin: 4 * M,
    salaryMax: 7 * M,
    description: "Mijozlarga xizmatlar haqida ma'lumot berish va murojaatlarni tartibli yuritish. Xushmuomalalik va rus tilini bilish afzallik.",
    ru: {
      title: "Менеджер по работе с клиентами",
      description: "Консультирование клиентов по услугам компании и ведение обращений. Приветствуются коммуникабельность и знание русского языка.",
    },
    en: {
      title: "Customer Relations Manager",
      description: "Advise customers on the company's services and handle their requests. Good communication skills and knowledge of Russian are a plus.",
    },
  },
  {
    title: "Backend dasturchi (Node.js)",
    company: "DataSoft",
    location: "tashkent",
    jobType: "full_time",
    category: "it",
    salaryMin: 9 * M,
    salaryMax: 15 * M,
    description: "Node.js va SQL ma'lumotlar bazalari bilan REST API yaratish. Prisma yoki boshqa ORM bilan ishlash tajribasi va testlar yozish ko'nikmasi kerak.",
    ru: {
      title: "Backend-разработчик (Node.js)",
      description: "Разработка REST API на Node.js с SQL-базами данных. Нужен опыт работы с Prisma или другой ORM и навыки написания тестов.",
    },
    en: {
      title: "Backend Developer (Node.js)",
      description: "Build REST APIs with Node.js and SQL databases. Experience with Prisma or another ORM and writing tests is required.",
    },
  },
  {
    title: "Ma'lumotlar bazasi administratori",
    company: "BankTech",
    location: "tashkent",
    jobType: "full_time",
    category: "it",
    salaryMin: null,
    salaryMax: null,
    description: "PostgreSQL bazalarini sozlash, zaxira nusxalarini olish va so'rovlar tezligini oshirish. Ishonchlilik va xavfsizlik bo'yicha mas'uliyat.",
    ru: {
      title: "Администратор баз данных",
      description: "Настройка баз PostgreSQL, резервное копирование и оптимизация запросов. Ответственность за надёжность и безопасность.",
    },
    en: {
      title: "Database Administrator",
      description: "Configure PostgreSQL databases, manage backups and speed up queries. Responsible for reliability and security.",
    },
  },
  {
    title: "Grafik dizayner",
    company: "Brend Studio",
    location: "bukhara",
    jobType: "part_time",
    category: "design",
    salaryMin: 2.5 * M,
    salaryMax: 4 * M,
    description: "Ijtimoiy tarmoqlar va bosma mahsulotlar uchun vizual materiallar tayyorlash. Adobe Illustrator va Photoshop'ni yaxshi bilish kerak.",
    ru: {
      title: "Графический дизайнер",
      description: "Создание визуальных материалов для соцсетей и полиграфии. Требуется хорошее знание Adobe Illustrator и Photoshop.",
    },
    en: {
      title: "Graphic Designer",
      description: "Create visuals for social media and print. Good knowledge of Adobe Illustrator and Photoshop is required.",
    },
  },
  {
    title: "Ingliz tili o'qituvchisi",
    company: "Smart Education",
    location: "fergana",
    jobType: "part_time",
    category: "education",
    salaryMin: 3 * M,
    salaryMax: 5 * M,
    description: "Bolalar va o'smirlar guruhlariga ingliz tilidan dars berish. IELTS 7.0 yoki undan yuqori sertifikat talab etiladi.",
    ru: {
      title: "Преподаватель английского языка",
      description: "Проведение занятий по английскому языку для групп детей и подростков. Требуется сертификат IELTS 7.0 или выше.",
    },
    en: {
      title: "English Teacher",
      description: "Teach English to groups of children and teenagers. An IELTS certificate of 7.0 or higher is required.",
    },
  },
  {
    title: "Buxgalter",
    company: "Agro Invest",
    location: "andijan",
    jobType: "full_time",
    category: "finance",
    salaryMin: 5 * M,
    salaryMax: 7.5 * M,
    description: "Korxona buxgalteriya hisobini yuritish, soliq hisobotlarini tayyorlash va 1C dasturida ishlash.",
    ru: {
      title: "Бухгалтер",
      description: "Ведение бухгалтерского учёта предприятия, подготовка налоговой отчётности и работа в 1С.",
    },
    en: {
      title: "Accountant",
      description: "Maintain the company's accounting records, prepare tax reports and work in 1C.",
    },
  },
  {
    title: "Savdo vakili",
    company: "Namangan Textile",
    location: "namangan",
    jobType: "full_time",
    category: "sales",
    salaryMin: 3.5 * M,
    salaryMax: 6 * M,
    description: "Hududdagi do'konlar bilan hamkorlik o'rnatish, buyurtmalarni qabul qilish va savdo rejasini bajarish. Bonus tizimi mavjud, haydovchilik guvohnomasi afzallik.",
    ru: {
      title: "Торговый представитель",
      description: "Развитие сотрудничества с магазинами региона, приём заказов и выполнение плана продаж. Есть бонусная система, водительские права — преимущество.",
    },
    en: {
      title: "Sales Representative",
      description: "Build partnerships with local shops, take orders and meet sales targets. Bonus scheme available; a driving licence is a plus.",
    },
  },
  {
    title: "Frontend stajyor",
    company: "TechStart",
    location: "tashkent",
    jobType: "internship",
    category: "it",
    salaryMin: 2 * M,
    salaryMax: 2 * M,
    description: "3 oylik amaliyot: tajribali dasturchilar bilan haqiqiy loyihalarda ishlash. Talabalar va yangi boshlovchilar uchun.",
    ru: {
      title: "Стажёр frontend-разработчик",
      description: "Трёхмесячная стажировка: работа над реальными проектами вместе с опытными разработчиками. Для студентов и начинающих.",
    },
    en: {
      title: "Frontend Intern",
      description: "A 3-month internship working on real projects alongside experienced developers. For students and beginners.",
    },
  },
  {
    title: "Kontent muallifi (kopirayter)",
    company: "MediaGroup",
    location: "remote",
    jobType: "project",
    category: "marketing",
    salaryMin: 3 * M,
    salaryMax: 5 * M,
    description: "Sayt, blog va ijtimoiy tarmoqlar uchun o'zbek tilida savodli matnlar yozish. Portfolio talab qilinadi.",
    ru: {
      title: "Копирайтер",
      description: "Написание грамотных текстов на узбекском языке для сайта, блога и соцсетей. Требуется портфолио.",
    },
    en: {
      title: "Copywriter",
      description: "Write clear, well-crafted texts in Uzbek for websites, blogs and social media. A portfolio is required.",
    },
  },
  {
    title: "Hamshira",
    company: "Shifo Medical",
    location: "tashkent",
    jobType: "full_time",
    category: "healthcare",
    salaryMin: 4 * M,
    salaryMax: 6 * M,
    description: "Bemorlarni parvarish qilish, shifokor ko'rsatmalarini bajarish va tibbiy hujjatlarni yuritish. Tibbiyot kolleji diplomi talab etiladi.",
    ru: {
      title: "Медсестра",
      description: "Уход за пациентами, выполнение назначений врача и ведение медицинской документации. Требуется диплом медицинского колледжа.",
    },
    en: {
      title: "Nurse",
      description: "Care for patients, carry out doctors' instructions and keep medical records. A medical college diploma is required.",
    },
  },
  {
    title: "Kuryer",
    company: "Tez Yetkaz",
    location: "samarkand",
    jobType: "part_time",
    category: "logistics",
    salaryMin: 3 * M,
    salaryMax: null,
    description: "Shahar bo'ylab buyurtmalarni o'z vaqtida yetkazib berish. Moslashuvchan ish jadvali, shaxsiy transport afzallik.",
    ru: {
      title: "Курьер",
      description: "Своевременная доставка заказов по городу. Гибкий график, личный транспорт — преимущество.",
    },
    en: {
      title: "Courier",
      description: "Deliver orders across the city on time. Flexible schedule; having your own transport is a plus.",
    },
  },
];

async function main() {
  const count = await prisma.job.count();
  if (count > 0) {
    console.log(`Bazada ${count} ta vakansiya bor, seed qayta qo'shilmadi. Tozalab qayta to'ldirish: npm run db:reset`);
    return;
  }

  // Eng yangisi ro'yxat boshida chiqishi uchun vaqtlarni ketma-ket beramiz.
  const now = Date.now();
  const hour = 60 * 60 * 1000;

  await prisma.$transaction(jobs.map(({ ru, en, ...job }, index) => {
    const translations = [{ locale: "ru", ...ru }, { locale: "en", ...en }];
    return prisma.job.create({
      data: {
        ...job,
        searchText: buildSearchText(job, translations),
        createdAt: new Date(now - index * 7 * hour),
        translations: { create: translations },
      },
    });
  }));

  console.log(`${jobs.length} ta namunaviy vakansiya (uz/ru/en) qo'shildi.`);
}

main()
  .catch((error) => {
    console.error("Seed xatosi:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
