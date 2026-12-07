const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const searchBtn = document.getElementById("searchBtn");
const jobsCount = document.getElementById("jobsCount");
const cards = document.querySelectorAll(".job-card");
const applyButtons = document.querySelectorAll(".apply-btn");
const postJobBtn = document.getElementById("postJobBtn");

function filterJobs() {
  const query = searchInput.value.toLowerCase().trim();
  const selectedLocation = typeFilter.value;
  let visibleCount = 0;

  cards.forEach((card) => {
    const text = card.innerText.toLowerCase();
    const location = card.dataset.location;

    const matchesText = text.includes(query);
    const matchesLocation =
      selectedLocation === "all" || location === selectedLocation;

    if (matchesText && matchesLocation) {
      card.style.display = "flex";
      visibleCount++;
    } else {
      card.style.display = "none";
    }
  });

  jobsCount.textContent = `${visibleCount} ta e'lon`;
}

if (searchBtn)searchBtn.addEventListener("click", filterJobs);
if (searchInput)searchInput.addEventListener("input", filterJobs);
if (typeFilter)typeFilter.addEventListener("change", filterJobs);


if(postJobBtn)
postJobBtn.addEventListener("click", (e) => {
  e.preventDefault();
  alert("Yangi ish e'loni qo'shish bo'limi tayyorlanmoqda.");
});
const applyModal = document.getElementById("applyModal");
const closeApplyModal = document.getElementById("closeApplyModal");
const applyForm = document.getElementById("applyForm");
let currentJobTitle = "";
function closeModal() {
  if (!applyModal) return;
  applyModal.classList.remove("open");
  applyModal.setAttribute("aria-hidden", "true");
}
applyButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".job-card");
    currentJobTitle = card.querySelector("h3").textContent;

    document.getElementById("modalBadge").textContent = card.querySelector(".badge").textContent;
    document.getElementById("modalJobTitle").textContent = currentJobTitle;
    document.getElementById("modalCompany").textContent = card.querySelector(".company").textContent;
    document.getElementById("modalSalary").textContent = card.querySelector(".salary").textContent;
    document.getElementById("modalDesc").textContent = card.querySelector(".desc").textContent;

    applyModal.classList.add("open");
    applyModal.setAttribute("aria-hidden", "false");
  });
});
if (applyForm){
applyForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("applicantName").value.trim();
  const phone = document.getElementById("applicantPhone").value.trim();
  const note = document.getElementById("applicantNote").value.trim();

  console.log("Ariza:", { jobTitle: currentJobTitle, name, phone, note });
  alert(`Rahmat, ${name}! "${currentJobTitle}" vakansiyasiga arizangiz yuborildi.`);

  applyForm.reset();
  applyModal.classList.remove("open");
});
}
if(closeApplyModal)
closeApplyModal.addEventListener("click", () => {
  applyModal.classList.remove("open");
});

window.addEventListener("click", (e) => {
  if (e.target === applyModal) {
    applyModal.classList.remove("open");
  }
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && applyModal && applyModal.classList.contains("open")) {
    closeModal();
  }
});
const navLinks = document.querySelectorAll(".nav .nav-link");
const profileBtn = document.getElementById("profileBtn");
const heroSection = document.querySelector(".hero");
const jobsSection = document.getElementById("jobsSection");
const aboutSection = document.getElementById("aboutSection");

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    const href = link.getAttribute("href");
    if (href === "#postJob") return;

    e.preventDefault();
    navLinks.forEach((item) => item.classList.remove("active"));
    link.classList.add("active");

    if (href === "#aboutSection") {
      if (heroSection) heroSection.style.display = "none";
      if (jobsSection) jobsSection.style.display = "none";
      if (aboutSection) aboutSection.style.display = "block";
    } else if (href === "#jobsSection") {
      if (heroSection) heroSection.style.display = "block";
      if (jobsSection) jobsSection.style.display = "block";
      if (aboutSection) aboutSection.style.display = "none";
    } else {
      if (heroSection) heroSection.style.display = "block";
      if (jobsSection) jobsSection.style.display = "block";
      if (aboutSection) aboutSection.style.display = "block";
    }
  });
});

const authModal = document.getElementById("authModal");
const closeAuthModal = document.getElementById("closeAuthModal");
const authForm = document.getElementById("authForm");
const authSwitchLink = document.getElementById("authSwitchLink");
let isLoginMode = false;

if (profileBtn && authModal) {
  profileBtn.addEventListener("click", (e) => {
    e.preventDefault();
    authModal.classList.add("open");
    authModal.setAttribute("aria-hidden", "false");
  });
}

if (closeAuthModal && authModal) {
  closeAuthModal.addEventListener("click", () => {
    authModal.classList.remove("open");
    authModal.setAttribute("aria-hidden", "true");
  });
}

if (authSwitchLink) {
  authSwitchLink.addEventListener("click", (e) => {
    e.preventDefault();
    isLoginMode = !isLoginMode;
    document.getElementById("authTitle").textContent = isLoginMode ? "Kirish" : "Ro‘yxatdan o‘tish";
    document.getElementById("authSubmitBtn").textContent = isLoginMode ? "Kirish" : "Ro‘yxatdan o‘tish";
    document.getElementById("nameField").style.display = isLoginMode ? "none" : "block";
    document.getElementById("roleField").style.display = isLoginMode ? "none" : "block";
    document.getElementById("authSwitchText").textContent = isLoginMode ? "Hisobingiz yo‘qmi?" : "Allaqachon hisobingiz bormi?";
    authSwitchLink.textContent = isLoginMode ? "Ro‘yxatdan o‘tish" : "Kirish";
  });
}

if (authForm) {
  authForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("authName").value.trim() || "Foydalanuvchi";
    if (profileBtn) profileBtn.textContent = name;
    alert(isLoginMode ? "Tizimga muvaffaqiyatli kirdingiz!" : `Xush kelibsiz, ${name}! Ro‘yxatdan o‘tdingiz.`);
    authForm.reset();
    authModal.classList.remove("open");
  });
}