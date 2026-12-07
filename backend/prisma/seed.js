const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const jobs = [
  {
    title: "Junior Frontend Developer",
    company: "TechStart",
    location: "Toshkent",
    jobType: "To'liq stavka",
    salary: "4 500 000 – 7 000 000 so'm",
    description: "HTML, CSS va JavaScript asoslarini biladigan, jamoada o'sishga tayyor dasturchi kerak.",
  },
  {
    title: "UI/UX dizayner",
    company: "IjodHub",
    location: "Masofaviy",
    jobType: "Masofaviy",
    salary: "5 000 000 – 9 000 000 so'm",
    description: "Veb va mobil mahsulotlar uchun tushunarli interfeyslar va prototiplar tayyorlash.",
  },
  {
    title: "SMM mutaxassisi",
    company: "MarketPro",
    location: "Toshkent",
    jobType: "To'liq stavka",
    salary: "3 500 000 – 6 000 000 so'm",
    description: "Kontent reja tuzish, postlar tayyorlash va ijtimoiy tarmoqlar natijasini tahlil qilish.",
  },
  {
    title: "Mijozlar bilan ishlash menejeri",
    company: "Yuksalish Group",
    location: "Samarqand",
    jobType: "To'liq stavka",
    salary: "4 000 000 – 7 000 000 so'm",
    description: "Mijozlarga xizmatlar haqida ma'lumot berish va murojaatlarni tartibli yuritish.",
  },
];

async function main() {
  const count = await prisma.job.count();
  if (count === 0) {
    await prisma.job.createMany({ data: jobs });
    console.log(`${jobs.length} ta namunaviy vakansiya qo'shildi.`);
  } else {
    console.log("Vakansiyalar mavjud, seed qayta qo'shilmadi.");
  }
}

main()
  .catch((error) => {
    console.error("Seed xatosi:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
