"use strict";

const API_BASE = "/api";
const AVATAR_CLASSES = ["avatar-blue", "avatar-violet", "avatar-green"];

const elements = {
  searchForm: document.getElementById("searchForm"),
  searchInput: document.getElementById("searchInput"),
  locationFilter: document.getElementById("locationFilter"),
  jobsCount: document.getElementById("jobsCount"),
  resetFilters: document.getElementById("resetFilters"),
  jobsLoading: document.getElementById("jobsLoading"),
  jobsError: document.getElementById("jobsError"),
  retryJobs: document.getElementById("retryJobs"),
  jobsEmpty: document.getElementById("jobsEmpty"),
  emptyReset: document.getElementById("emptyReset"),
  jobsGrid: document.getElementById("jobsGrid"),
  jobTemplate: document.getElementById("jobCardTemplate"),
  dialog: document.getElementById("applyDialog"),
  closeDialog: document.getElementById("closeDialog"),
  cancelApplication: document.getElementById("cancelApplication"),
  dialogJobLogo: document.getElementById("dialogJobLogo"),
  dialogJobTitle: document.getElementById("dialogJobTitle"),
  dialogJobMeta: document.getElementById("dialogJobMeta"),
  applyForm: document.getElementById("applyForm"),
  applicationJobId: document.getElementById("applicationJobId"),
  formStatus: document.getElementById("formStatus"),
  submitApplication: document.getElementById("submitApplication"),
  toast: document.getElementById("toast"),
};

const FIELD_INPUTS = {
  applicantName: document.getElementById("applicantName"),
  phone: document.getElementById("applicantPhone"),
  message: document.getElementById("applicantMessage"),
};

let jobsById = new Map();
let requestId = 0;
let searchTimer;
let toastTimer;
let lastFocused = null;

function setVisible(element, visible) {
  if (element) element.hidden = !visible;
}

function showState(state) {
  setVisible(elements.jobsLoading, state === "loading");
  setVisible(elements.jobsError, state === "error");
  setVisible(elements.jobsEmpty, state === "empty");
  setVisible(elements.jobsGrid, state === "list");
}

function currentFilters() {
  return {
    q: elements.searchInput.value.trim(),
    location: elements.locationFilter.value,
  };
}

function hasActiveFilters() {
  const { q, location } = currentFilters();
  return Boolean(q) || location !== "all";
}

function initialOf(text) {
  return (text || "?").trim().charAt(0).toUpperCase() || "?";
}

function avatarClass(id) {
  return AVATAR_CLASSES[(Number(id) || 0) % AVATAR_CLASSES.length];
}

function fillLocations(jobs) {
  const select = elements.locationFilter;
  const known = new Set(Array.from(select.options, (option) => option.value));
  const locations = [...new Set(jobs.map((job) => job.location).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "uz"));

  for (const location of locations) {
    if (known.has(location)) continue;
    select.append(new Option(location, location));
  }
}

function renderJobs(jobs) {
  const fragment = document.createDocumentFragment();

  for (const job of jobs) {
    const card = elements.jobTemplate.content.firstElementChild.cloneNode(true);
    const logo = card.querySelector(".job-logo");
    logo.textContent = initialOf(job.company);
    logo.classList.add(avatarClass(job.id));

    card.querySelector(".location-tag").textContent = job.location;
    card.querySelector(".type-tag").textContent = job.jobType;
    card.querySelector(".job-title").textContent = job.title;
    card.querySelector(".job-company").textContent = job.company;
    card.querySelector(".job-description").textContent = job.description;
    card.querySelector(".job-salary").textContent = job.salary || "Kelishiladi";

    const button = card.querySelector(".apply-button");
    button.dataset.jobId = String(job.id);
    button.setAttribute("aria-label", `${job.title} vakansiyasiga ariza yuborish`);

    fragment.append(card);
  }

  elements.jobsGrid.replaceChildren(fragment);
}

async function loadJobs() {
  const thisRequest = ++requestId;
  const { q, location } = currentFilters();
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (location !== "all") params.set("location", location);

  showState("loading");
  elements.jobsCount.textContent = "Yuklanmoqda...";
  setVisible(elements.resetFilters, hasActiveFilters());

  try {
    const query = params.toString();
    const response = await fetch(`${API_BASE}/jobs${query ? `?${query}` : ""}`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    if (thisRequest !== requestId) return;

    const jobs = Array.isArray(payload.jobs) ? payload.jobs : [];
    jobsById = new Map(jobs.map((job) => [String(job.id), job]));
    if (!q && location === "all") fillLocations(jobs);

    elements.jobsCount.textContent = `${jobs.length} ta e'lon`;
    if (jobs.length === 0) {
      elements.jobsGrid.replaceChildren();
      showState("empty");
      return;
    }

    renderJobs(jobs);
    showState("list");
  } catch (error) {
    if (thisRequest !== requestId) return;
    console.error("Vakansiyalarni yuklashda xato:", error);
    elements.jobsCount.textContent = "Xatolik";
    showState("error");
  }
}

function resetFilters() {
  elements.searchInput.value = "";
  elements.locationFilter.value = "all";
  loadJobs();
}

function clearFieldErrors() {
  for (const input of Object.values(FIELD_INPUTS)) {
    input.removeAttribute("aria-invalid");
  }
  elements.formStatus.textContent = "";
  elements.formStatus.classList.remove("success");
}

function openApplication(job) {
  lastFocused = document.activeElement;
  elements.applyForm.reset();
  clearFieldErrors();

  elements.applicationJobId.value = String(job.id);
  elements.dialogJobLogo.textContent = initialOf(job.company);
  elements.dialogJobLogo.classList.remove(...AVATAR_CLASSES);
  elements.dialogJobLogo.classList.add(avatarClass(job.id));
  elements.dialogJobTitle.textContent = job.title;
  elements.dialogJobMeta.textContent = [job.company, job.location, job.salary].filter(Boolean).join(" · ");

  elements.dialog.showModal();
  FIELD_INPUTS.applicantName.focus();
}

function closeApplication() {
  if (elements.dialog.open) elements.dialog.close();
}

function showToast(message) {
  const text = elements.toast.querySelector("p");
  text.textContent = message;
  elements.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    elements.toast.hidden = true;
  }, 4500);
}

async function submitApplication(event) {
  event.preventDefault();
  clearFieldErrors();

  if (!elements.applyForm.reportValidity()) return;

  const body = {
    jobId: Number(elements.applicationJobId.value),
    applicantName: FIELD_INPUTS.applicantName.value.trim(),
    phone: FIELD_INPUTS.phone.value.trim(),
    message: FIELD_INPUTS.message.value.trim(),
  };

  elements.submitApplication.disabled = true;
  elements.submitApplication.textContent = "Yuborilmoqda...";

  try {
    const response = await fetch(`${API_BASE}/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const fields = payload.fields || {};
      let firstInvalid = null;
      for (const [name, input] of Object.entries(FIELD_INPUTS)) {
        if (fields[name]) {
          input.setAttribute("aria-invalid", "true");
          firstInvalid ??= input;
        }
      }
      const fieldMessages = Object.values(fields).join(" ");
      elements.formStatus.textContent = fieldMessages || payload.error || "Arizani yuborib bo'lmadi.";
      firstInvalid?.focus();
      return;
    }

    closeApplication();
    showToast(payload.message || "Arizangiz yuborildi.");
  } catch (error) {
    console.error("Ariza yuborishda xato:", error);
    elements.formStatus.textContent = "Server bilan aloqa yo'q. Keyinroq qayta urinib ko'ring.";
  } finally {
    elements.submitApplication.disabled = false;
    elements.submitApplication.textContent = "Arizani yuborish";
  }
}

elements.searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(searchTimer);
  loadJobs();
});

elements.searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadJobs, 300);
});

elements.locationFilter.addEventListener("change", loadJobs);
elements.resetFilters.addEventListener("click", resetFilters);
elements.emptyReset.addEventListener("click", resetFilters);
elements.retryJobs.addEventListener("click", loadJobs);

elements.jobsGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".apply-button");
  if (!button) return;
  const job = jobsById.get(button.dataset.jobId);
  if (job) openApplication(job);
});

elements.closeDialog.addEventListener("click", closeApplication);
elements.cancelApplication.addEventListener("click", closeApplication);
elements.dialog.addEventListener("click", (event) => {
  if (event.target === elements.dialog) closeApplication();
});
elements.dialog.addEventListener("close", () => {
  if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
});
elements.applyForm.addEventListener("submit", submitApplication);

loadJobs();
