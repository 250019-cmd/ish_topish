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

searchBtn.addEventListener("click", filterJobs);
searchInput.addEventListener("input", filterJobs);
typeFilter.addEventListener("change", filterJobs);

applyButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const jobTitle = btn.parentElement.querySelector("h3").textContent;
    alert(`"${jobTitle}" vakansiyasiga arizangiz qabul qilindi!`);
  });
});

postJobBtn.addEventListener("click", (e) => {
  e.preventDefault();
  alert("Yangi ish e'loni qo'shish bo'limi tayyorlanmoqda.");
});