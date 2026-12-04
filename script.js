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

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
  });
});

if (profileBtn) {
  profileBtn.addEventListener("click", (e) => {
    e.preventDefault();
    alert("Profil bo'limi tayyorlanmoqda.");
  });
}