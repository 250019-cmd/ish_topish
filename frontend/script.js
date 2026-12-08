"use strict";

/* =========================================================================
   IshTop — asosiy sahifa skripti
   Bog'liqliklar: theme.js (window.IshTopTheme), i18n.js (window.IshTopI18n)
   ========================================================================= */

const I18N = window.IshTopI18n;
const t = (key, params) => I18N.t(key, params);

const API_BASE = "/api";
const PAGE_SIZE = 9;
const MAX_RELOAD = 50;
const SAVED_KEY = "ishtop:saved";
const APPLIED_KEY = "ishtop:applied";
const MAX_SAVED = 100;
const CODE_RE = /^[a-z_]{1,30}$/;
const IS_LOCAL_HOST = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

// Server ma'lumot bermasa ham filtrlar ishlashi uchun zaxira ro'yxatlar.
const FALLBACK_LOCATIONS = ["tashkent", "samarkand", "bukhara", "fergana", "namangan", "andijan", "remote"];
const FALLBACK_TYPES = ["full_time", "part_time", "internship", "project"];
const CATEGORY_ORDER = ["it", "design", "marketing", "sales", "education", "finance", "healthcare", "logistics", "other"];

const CATEGORY_ICONS = {
  it: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  design: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.5-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.5 1.6-1.5H16a5 5 0 0 0 5-5C21 6.6 17 3 12 3Z"/><circle class="fill" cx="7.5" cy="11.5" r="1.3"/><circle class="fill" cx="10.5" cy="7.5" r="1.3"/><circle class="fill" cx="15" cy="8" r="1.3"/>',
  marketing: '<path d="M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1Z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12"/>',
  sales: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  education: '<path d="m2.5 9 9.5-5 9.5 5-9.5 5-9.5-5Z"/><path d="M6.5 11.3V16c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-4.7M21.5 9v5"/>',
  finance: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
  healthcare: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M12 8v8M8 12h8"/>',
  logistics: '<path d="M2.5 6h11v10.5h-11zM13.5 10h4.2l2.8 3.2v3.3h-7"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  other: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
};

const ICON_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const ICON_SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.35-4.35m2.35-5.4a7.75 7.75 0 1 1-15.5 0 7.75 7.75 0 0 1 15.5 0Z"/></svg>';

const $ = (id) => document.getElementById(id);

const el = {
  header: document.querySelector(".site-header"),
  mainNav: $("mainNav"),
  menuToggle: $("menuToggle"),
  offlineBanner: $("offlineBanner"),
  searchForm: $("searchForm"),
  searchInput: $("searchInput"),
  locationFilter: $("locationFilter"),
  popularChips: $("popularChips"),
  statJobs: $("statJobs"),
  statCompanies: $("statCompanies"),
  statLocations: $("statLocations"),
  statJobsLabel: $("statJobsLabel"),
  statCompaniesLabel: $("statCompaniesLabel"),
  statLocationsLabel: $("statLocationsLabel"),
  latestJobs: $("latestJobs"),
  categoryGrid: $("categoryGrid"),
  jobsSection: $("jobsSection"),
  jobsCount: $("jobsCount"),
  typeFilters: $("typeFilters"),
  sortSelect: $("sortSelect"),
  savedFilter: $("savedFilter"),
  activeFilters: $("activeFilters"),
  jobsLoading: $("jobsLoading"),
  jobsLoadingText: $("jobsLoadingText"),
  jobsError: $("jobsError"),
  retryJobs: $("retryJobs"),
  jobsEmpty: $("jobsEmpty"),
  emptyTitle: $("emptyTitle"),
  emptyText: $("emptyText"),
  emptyReset: $("emptyReset"),
  jobsGrid: $("jobsGrid"),
  loadMoreWrap: $("loadMoreWrap"),
  loadMore: $("loadMore"),
  cardTemplate: $("jobCardTemplate"),
  jobDialog: $("jobDialog"),
  detailLogo: $("detailLogo"),
  detailCompany: $("detailCompany"),
  detailTitle: $("jobDialogTitle"),
  detailSalary: $("detailSalary"),
  detailLocation: $("detailLocation"),
  detailType: $("detailType"),
  detailCategory: $("detailCategory"),
  detailPosted: $("detailPosted"),
  detailDescription: $("detailDescription"),
  detailApplied: $("detailApplied"),
  shareTelegram: $("shareTelegram"),
  shareWhatsapp: $("shareWhatsapp"),
  copyLink: $("copyLink"),
  nativeShare: $("nativeShare"),
  detailSave: $("detailSave"),
  detailSaveText: $("detailSaveText"),
  detailApply: $("detailApply"),
  applyDialog: $("applyDialog"),
  applyForm: $("applyForm"),
  applicationJobId: $("applicationJobId"),
  dialogJobLogo: $("dialogJobLogo"),
  dialogJobTitle: $("dialogJobTitle"),
  dialogJobMeta: $("dialogJobMeta"),
  applicantName: $("applicantName"),
  applicantPhone: $("applicantPhone"),
  applicantMessage: $("applicantMessage"),
  messageCounter: $("messageCounter"),
  formStatus: $("formStatus"),
  submitApplication: $("submitApplication"),
  toast: $("toast"),
  currentYear: $("currentYear"),
};

const FIELDS = {
  applicantName: { input: el.applicantName, error: $("applicantNameError") },
  phone: { input: el.applicantPhone, error: $("applicantPhoneError") },
  message: { input: el.applicantMessage, error: $("applicantMessageError") },
};

const state = {
  filters: { q: "", location: "all", type: "all", category: "all", sort: "new", saved: false },
  jobs: [],
  jobIndex: new Map(),
  total: 0,
  hasMore: false,
  meta: null,
  metaFailed: false,
  loadFailed: false,
  jobsRequest: null,
  jobsSeq: 0,
  metaSeq: 0,
  detailJob: null,
  applyJob: null,
  saved: readIdList(SAVED_KEY),
  applied: readIdList(APPLIED_KEY),
  lastFocus: null,
  submitting: false,
};

let toastTimer = 0;
let searchTimer = 0;

/* ---------- Yordamchi funksiyalar ---------- */

function readIdList(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return new Set(Array.isArray(parsed) ? parsed.map(Number).filter((id) => Number.isSafeInteger(id) && id > 0) : []);
  } catch {
    return new Set();
  }
}

function writeIdList(key, set, max) {
  try {
    localStorage.setItem(key, JSON.stringify([...set].slice(-max)));
  } catch {
    /* xotira yopiq bo'lsa ham shu sessiyada ishlaydi */
  }
}

function svgIcon(inner) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
}

function setVisible(node, visible) {
  if (node) node.hidden = !visible;
}

function cleanCode(value) {
  const code = String(value || "").trim().toLowerCase();
  return CODE_RE.test(code) ? code : "all";
}

function companyInitials(company) {
  const name = String(company || "").replace(/["'«»“”]/g, "").trim();
  if (!name) return "?";
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  const capitals = name.match(/\p{Lu}/gu) || [];
  if (capitals.length >= 2) return capitals.slice(0, 2).join("");
  return name.slice(0, 2).toUpperCase();
}

function companyTone(company) {
  let hash = 0;
  for (const char of String(company || "")) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
  return String(hash % 8);
}

function fillLogo(node, company) {
  node.textContent = companyInitials(company);
  node.dataset.tone = companyTone(company);
}

function numberFormat(options) {
  try {
    return new Intl.NumberFormat(I18N.locale, options);
  } catch {
    return new Intl.NumberFormat("en", options);
  }
}

function formatMillions(value) {
  return numberFormat({ maximumFractionDigits: 1 }).format(value / 1_000_000);
}

function formatSalary(job) {
  const min = Number.isFinite(job.salaryMin) ? job.salaryMin : null;
  const max = Number.isFinite(job.salaryMax) ? job.salaryMax : null;
  if (min === null && max === null) return t("salary.negotiable");
  if (min !== null && max !== null) {
    if (min === max) return t("salary.exact", { min: formatMillions(min) });
    return t("salary.range", { min: formatMillions(min), max: formatMillions(max) });
  }
  if (min !== null) return t("salary.from", { min: formatMillions(min) });
  return t("salary.upTo", { max: formatMillions(max) });
}

function timeAgo(value) {
  const date = new Date(value);
  const diff = Math.max(0, (Date.now() - date.getTime()) / 1000);
  if (!Number.isFinite(diff)) return "";
  const minute = 60;
  const hour = 3600;
  const day = 86400;
  const ago = (n, unit) => t("time.ago", { n, unit: t(`time.${unit}`, { n }) });

  if (diff < minute) return t("time.justNow");
  if (diff < hour) return ago(Math.floor(diff / minute), "minute");
  if (diff < day) return ago(Math.floor(diff / hour), "hour");
  if (diff < 2 * day) return t("time.yesterday");
  if (diff < 7 * day) return ago(Math.floor(diff / day), "day");
  if (diff < 30 * day) return ago(Math.floor(diff / (7 * day)), "week");
  if (diff < 365 * day) return ago(Math.floor(diff / (30 * day)), "month");
  return ago(Math.floor(diff / (365 * day)), "year");
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(I18N.locale, { day: "numeric", month: "long", year: "numeric" }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

function jobUrl(id) {
  return `${window.location.origin}/?job=${encodeURIComponent(id)}`;
}

function hasActiveFilters() {
  const f = state.filters;
  return Boolean(f.q) || f.location !== "all" || f.type !== "all" || f.category !== "all" || f.saved;
}

/* ---------- API ---------- */

async function api(path, options = {}) {
  const headers = { Accept: "application/json", "Accept-Language": I18N.lang, ...(options.headers || {}) };
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch (cause) {
    if (cause && cause.name === "AbortError") throw cause;
    const error = new Error("network");
    error.network = true;
    throw error;
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = new Error((payload && payload.error) || `HTTP ${response.status}`);
    error.status = response.status;
    error.payload = payload || {};
    throw error;
  }
  return payload;
}

/* ---------- URL bilan sinxronlash ---------- */

function readUrl() {
  const params = new URLSearchParams(window.location.search);
  const f = state.filters;
  f.q = (params.get("q") || "").trim().slice(0, 100);
  f.location = cleanCode(params.get("location"));
  f.type = cleanCode(params.get("type"));
  f.category = cleanCode(params.get("category"));
  f.sort = params.get("sort") === "salary" ? "salary" : "new";
  f.saved = params.get("saved") === "1";
  const jobId = Number(params.get("job"));
  return { jobId: Number.isSafeInteger(jobId) && jobId > 0 ? jobId : null };
}

function buildUrl({ jobId } = {}) {
  const current = new URLSearchParams(window.location.search);
  const params = new URLSearchParams();
  const f = state.filters;
  if (current.has("lang")) params.set("lang", I18N.lang);
  if (f.q) params.set("q", f.q);
  if (f.location !== "all") params.set("location", f.location);
  if (f.type !== "all") params.set("type", f.type);
  if (f.category !== "all") params.set("category", f.category);
  if (f.sort !== "new") params.set("sort", f.sort);
  if (f.saved) params.set("saved", "1");
  if (jobId) params.set("job", String(jobId));
  const query = params.toString();
  return `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
}

function currentUrlJobId() {
  const id = Number(new URLSearchParams(window.location.search).get("job"));
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function syncUrl() {
  window.history.replaceState(window.history.state, "", buildUrl({ jobId: currentUrlJobId() }));
}

/* ---------- Meta: statistika, filtrlar, kategoriyalar ---------- */

async function loadMeta() {
  const seq = ++state.metaSeq;
  try {
    const meta = await api("/meta");
    if (seq !== state.metaSeq) return;
    state.meta = meta;
    state.metaFailed = false;
  } catch {
    if (seq !== state.metaSeq) return;
    state.metaFailed = true;
  }
  renderMeta();
}

function metaCodes(group, fallback) {
  const list = state.meta && Array.isArray(state.meta[group]) ? state.meta[group].map((item) => item.code) : [];
  return list.length ? list : fallback;
}

function renderMeta() {
  renderStats();
  renderLocationOptions();
  renderTypeChips();
  renderCategories();
  renderLatest();
}

function renderStats() {
  const stats = state.meta && state.meta.stats;
  const set = (valueNode, labelNode, value, key) => {
    valueNode.textContent = stats ? numberFormat().format(value) : "—";
    labelNode.textContent = t(key, { n: stats ? value : 0 });
  };
  set(el.statJobs, el.statJobsLabel, stats ? stats.jobs : 0, "stats.jobs");
  set(el.statCompanies, el.statCompaniesLabel, stats ? stats.companies : 0, "stats.companies");
  set(el.statLocations, el.statLocationsLabel, stats ? stats.locations : 0, "stats.locations");
}

function renderLocationOptions() {
  const codes = metaCodes("locations", FALLBACK_LOCATIONS);
  const current = state.filters.location;
  const fragment = document.createDocumentFragment();
  const all = new Option(t("search.allRegions"), "all");
  fragment.append(all);
  for (const code of codes) fragment.append(new Option(I18N.label("location", code), code));
  if (current !== "all" && !codes.includes(current)) fragment.append(new Option(I18N.label("location", current), current));
  el.locationFilter.replaceChildren(fragment);
  el.locationFilter.value = current;
}

function renderTypeChips() {
  const codes = ["all", ...metaCodes("jobTypes", FALLBACK_TYPES)];
  const current = state.filters.type;
  if (current !== "all" && !codes.includes(current)) codes.push(current);
  el.typeFilters.replaceChildren(...codes.map((code) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.dataset.type = code;
    button.setAttribute("aria-pressed", String(code === current));
    button.textContent = code === "all" ? t("jobs.allTypes") : I18N.label("jobType", code);
    return button;
  }));
}

function renderCategories() {
  const counts = new Map((state.meta && state.meta.categories ? state.meta.categories : []).map((item) => [item.code, item.count]));
  if (!state.meta) {
    if (state.metaFailed) {
      const message = document.createElement("p");
      message.className = "latest-message";
      message.textContent = t("latest.failed");
      el.categoryGrid.replaceChildren(message);
    }
    return;
  }

  const codes = [...counts.keys()].sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a);
    const ib = CATEGORY_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });

  el.categoryGrid.replaceChildren(...codes.map((code) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "category-tile";
    button.dataset.category = code;
    button.setAttribute("aria-pressed", String(state.filters.category === code));

    const icon = document.createElement("span");
    icon.className = "category-icon";
    icon.innerHTML = svgIcon(CATEGORY_ICONS[code] || CATEGORY_ICONS.other);

    const name = document.createElement("span");
    name.className = "category-name";
    name.textContent = I18N.label("category", code);

    const count = document.createElement("span");
    count.className = "category-count";
    count.textContent = t("categories.count", { n: counts.get(code) || 0 });

    button.append(icon, name, count);
    return button;
  }));
}

function renderLatest() {
  const latest = state.meta && Array.isArray(state.meta.latest) ? state.meta.latest : null;
  if (!latest) {
    if (state.metaFailed) {
      const item = document.createElement("li");
      item.className = "latest-message";
      item.textContent = t("latest.failed");
      el.latestJobs.replaceChildren(item);
    }
    return;
  }
  if (!latest.length) {
    const item = document.createElement("li");
    item.className = "latest-message";
    item.textContent = t("latest.empty");
    el.latestJobs.replaceChildren(item);
    return;
  }

  el.latestJobs.replaceChildren(...latest.map((job) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "latest-item";
    link.href = `/?job=${job.id}`;
    link.dataset.jobId = String(job.id);

    const logo = document.createElement("span");
    logo.className = "company-logo";
    logo.setAttribute("aria-hidden", "true");
    fillLogo(logo, job.company);

    const text = document.createElement("span");
    text.className = "latest-text";
    const title = document.createElement("strong");
    title.textContent = job.title;
    const meta = document.createElement("small");
    meta.textContent = `${job.company} · ${I18N.label("location", job.location)}`;
    text.append(title, meta);

    const salary = document.createElement("span");
    salary.className = "latest-salary";
    salary.textContent = formatSalary(job);

    link.append(logo, text, salary);
    item.append(link);
    return item;
  }));
}

function renderPopular() {
  const items = t("popular.items");
  const list = Array.isArray(items) ? items : [];
  el.popularChips.replaceChildren(...list.map((word) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "popular-chip";
    button.dataset.query = word;
    button.textContent = word;
    return button;
  }));
}

/* ---------- Vakansiyalar ---------- */

function buildJobParams(offset, limit) {
  const f = state.filters;
  const params = new URLSearchParams();
  if (f.saved) {
    params.set("ids", [...state.saved].join(","));
  } else {
    params.set("limit", String(limit));
    params.set("offset", String(offset));
  }
  if (f.q) params.set("q", f.q);
  if (f.location !== "all") params.set("location", f.location);
  if (f.type !== "all") params.set("type", f.type);
  if (f.category !== "all") params.set("category", f.category);
  if (f.sort !== "new") params.set("sort", f.sort);
  return params;
}

function showJobsState(view) {
  const hasCards = state.jobs.length > 0;
  setVisible(el.jobsLoading, view === "loading" && !hasCards);
  setVisible(el.jobsError, view === "error");
  setVisible(el.jobsEmpty, view === "empty");
  setVisible(el.jobsGrid, view === "list" || (view === "loading" && hasCards));
  el.jobsGrid.classList.toggle("is-loading", view === "loading");
  el.jobsGrid.setAttribute("aria-busy", String(view === "loading"));
  el.jobsLoadingText.textContent = view === "loading" ? t("jobs.loadingSr") : "";
  if (view !== "list") setVisible(el.loadMoreWrap, false);
}

async function loadJobs({ append = false, keepCount = false } = {}) {
  if (state.jobsRequest) state.jobsRequest.abort();
  const controller = new AbortController();
  state.jobsRequest = controller;
  const seq = ++state.jobsSeq;

  if (state.filters.saved && state.saved.size === 0) {
    state.jobs = [];
    state.jobIndex.clear();
    state.total = 0;
    state.hasMore = false;
    state.jobsRequest = null;
    renderJobs();
    return;
  }

  const offset = append ? state.jobs.length : 0;
  const limit = keepCount ? Math.min(MAX_RELOAD, Math.max(PAGE_SIZE, state.jobs.length)) : PAGE_SIZE;

  if (append) {
    el.loadMore.disabled = true;
    el.loadMore.innerHTML = `<span class="spinner" aria-hidden="true"></span> `;
    el.loadMore.append(document.createTextNode(t("loadingMore")));
  } else {
    showJobsState("loading");
    el.jobsCount.textContent = t("jobs.loading");
  }

  try {
    const data = await api(`/jobs?${buildJobParams(offset, limit)}`, { signal: controller.signal });
    if (seq !== state.jobsSeq) return;
    const jobs = Array.isArray(data.jobs) ? data.jobs : [];

    if (state.filters.saved && !append) {
      // O'chirilgan vakansiyalar saqlanganlar ro'yxatidan tozalanadi.
      const found = new Set(jobs.map((job) => job.id));
      if (found.size < state.saved.size && !state.filters.q && state.filters.location === "all"
        && state.filters.type === "all" && state.filters.category === "all") {
        state.saved = found;
        writeIdList(SAVED_KEY, state.saved, MAX_SAVED);
        updateSavedCounts();
      }
    }

    if (append) {
      state.jobs.push(...jobs);
    } else {
      state.jobs = jobs;
      state.jobIndex.clear();
    }
    for (const job of jobs) state.jobIndex.set(job.id, job);
    state.total = Number(data.total) || 0;
    state.hasMore = Boolean(data.hasMore);
    state.loadFailed = false;
    renderJobs({ appended: append ? jobs : null });
  } catch (error) {
    if (error && error.name === "AbortError") return;
    if (seq !== state.jobsSeq) return;
    state.loadFailed = true;
    if (append) {
      showToast(t("toast.loadMoreFail"), "error");
      renderLoadMore();
    } else {
      state.jobs = [];
      state.jobIndex.clear();
      showJobsState("error");
      el.jobsCount.textContent = t("jobs.error");
    }
  } finally {
    if (state.jobsRequest === controller) state.jobsRequest = null;
  }
}

function renderJobsCount() {
  if (state.loadFailed && !state.jobs.length) {
    el.jobsCount.textContent = t("jobs.error");
    return;
  }
  if (!state.total) {
    el.jobsCount.textContent = t("jobs.none");
    return;
  }
  el.jobsCount.textContent = hasActiveFilters()
    ? t("jobs.found", { n: state.total })
    : t("jobs.count", { n: state.total });
}

function renderJobs({ appended = null } = {}) {
  delete el.jobsCount.dataset.i18n;
  renderJobsCount();
  renderActiveFilters();

  if (!state.jobs.length) {
    const savedMode = state.filters.saved && state.saved.size === 0;
    el.emptyTitle.dataset.i18n = savedMode ? "emptySaved.title" : "empty.title";
    el.emptyText.dataset.i18n = savedMode ? "emptySaved.text" : "empty.text";
    el.emptyReset.dataset.i18n = savedMode ? "emptySaved.browse" : "empty.reset";
    I18N.apply(el.jobsEmpty);
    el.jobsGrid.replaceChildren();
    showJobsState("empty");
    return;
  }

  if (appended) {
    const fragment = document.createDocumentFragment();
    appended.forEach((job, index) => fragment.append(createJobCard(job, index)));
    el.jobsGrid.append(fragment);
  } else {
    el.jobsGrid.replaceChildren(...state.jobs.map((job, index) => createJobCard(job, index)));
  }
  showJobsState("list");
  renderLoadMore();
}

function renderLoadMore() {
  const remaining = Math.max(0, state.total - state.jobs.length);
  const visible = !state.filters.saved && state.hasMore && remaining > 0;
  setVisible(el.loadMoreWrap, visible);
  el.loadMore.disabled = false;
  el.loadMore.textContent = t("loadMore", { n: remaining });
}

function createJobCard(job, index = 0) {
  const card = el.cardTemplate.content.firstElementChild.cloneNode(true);
  I18N.apply(card);
  card.dataset.jobId = String(job.id);
  card.classList.add("is-new");
  card.style.animationDelay = `${Math.min(index, 8) * 40}ms`;

  fillLogo(card.querySelector(".company-logo"), job.company);
  card.querySelector(".job-company").textContent = job.company;
  card.querySelector(".job-posted").textContent = timeAgo(job.createdAt);

  const titleButton = card.querySelector(".job-title-button");
  titleButton.textContent = job.title;
  titleButton.setAttribute("aria-haspopup", "dialog");

  card.querySelector(".tag-location span").textContent = I18N.label("location", job.location);
  card.querySelector(".tag-type").textContent = I18N.label("jobType", job.jobType);
  const categoryTag = card.querySelector(".tag-category");
  categoryTag.textContent = I18N.label("category", job.category);
  categoryTag.dataset.category = job.category || "other";

  card.querySelector(".job-description").textContent = job.description || "";

  const salary = card.querySelector(".job-salary");
  salary.textContent = formatSalary(job);
  salary.classList.toggle("is-negotiable", job.salaryMin == null && job.salaryMax == null);

  const applyButton = card.querySelector(".apply-button");
  applyButton.setAttribute("aria-label", t("card.applyAria", { title: job.title }));

  updateCardSaved(card, state.saved.has(job.id));
  updateCardApplied(card, state.applied.has(job.id));
  return card;
}

function updateCardSaved(card, saved) {
  const button = card.querySelector(".save-button");
  if (!button) return;
  button.setAttribute("aria-pressed", String(saved));
  const label = t(saved ? "card.unsave" : "card.save");
  button.setAttribute("aria-label", label);
  button.title = label;
}

function updateCardApplied(card, applied) {
  setVisible(card.querySelector(".applied-badge"), applied);
  const button = card.querySelector(".apply-button");
  if (button) button.classList.toggle("is-applied", applied);
}

/* ---------- Faol filtrlar ---------- */

function renderActiveFilters() {
  const f = state.filters;
  const pills = [];
  const addPill = (label, onRemove) => pills.push({ label, onRemove });

  if (f.q) addPill(t("filters.search", { q: f.q }), () => { f.q = ""; el.searchInput.value = ""; });
  if (f.location !== "all") addPill(I18N.label("location", f.location), () => { f.location = "all"; });
  if (f.type !== "all") addPill(I18N.label("jobType", f.type), () => { f.type = "all"; });
  if (f.category !== "all") addPill(I18N.label("category", f.category), () => { f.category = "all"; });
  if (f.saved) addPill(t("saved.toggle"), () => { f.saved = false; });

  if (!pills.length) {
    el.activeFilters.replaceChildren();
    setVisible(el.activeFilters, false);
    return;
  }

  const nodes = pills.map(({ label, onRemove }) => {
    const pill = document.createElement("span");
    pill.className = "filter-pill";
    const text = document.createElement("span");
    text.textContent = label;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.innerHTML = ICON_X;
    remove.setAttribute("aria-label", t("filters.remove", { name: label }));
    remove.title = remove.getAttribute("aria-label");
    remove.addEventListener("click", () => {
      onRemove();
      applyFilters({ focusTarget: el.jobsCount });
    });
    pill.append(text, remove);
    return pill;
  });

  if (pills.length > 1) {
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "clear-filters";
    clear.textContent = t("filters.clearAll");
    clear.addEventListener("click", () => resetFilters());
    nodes.push(clear);
  }

  el.activeFilters.replaceChildren(...nodes);
  setVisible(el.activeFilters, true);
}

function syncFilterControls() {
  const f = state.filters;
  if (document.activeElement !== el.searchInput) el.searchInput.value = f.q;
  el.locationFilter.value = f.location;
  if (el.locationFilter.value !== f.location) el.locationFilter.value = "all";
  el.sortSelect.value = f.sort;
  el.savedFilter.setAttribute("aria-pressed", String(f.saved));
  for (const chip of el.typeFilters.querySelectorAll(".chip")) {
    chip.setAttribute("aria-pressed", String(chip.dataset.type === f.type));
  }
  for (const tile of el.categoryGrid.querySelectorAll(".category-tile[data-category]")) {
    tile.setAttribute("aria-pressed", String(tile.dataset.category === f.category));
  }
}

function applyFilters({ scroll = false, focusTarget = null } = {}) {
  syncFilterControls();
  syncUrl();
  loadJobs();
  if (scroll) scrollToJobs();
  if (focusTarget && typeof focusTarget.focus === "function") {
    focusTarget.setAttribute("tabindex", "-1");
    focusTarget.focus({ preventScroll: true });
  }
}

function resetFilters() {
  Object.assign(state.filters, { q: "", location: "all", type: "all", category: "all", saved: false });
  el.searchInput.value = "";
  applyFilters();
}

function scrollToJobs() {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.jobsSection.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
}

/* ---------- Saqlanganlar ---------- */

function updateSavedCounts() {
  const count = state.saved.size;
  for (const badge of document.querySelectorAll("[data-saved-count]")) {
    badge.textContent = String(count);
    setVisible(badge, count > 0);
  }
}

function toggleSaved(jobId) {
  const saved = !state.saved.has(jobId);
  if (saved) {
    state.saved.add(jobId);
    if (state.saved.size > MAX_SAVED) state.saved.delete(state.saved.values().next().value);
  } else {
    state.saved.delete(jobId);
  }
  writeIdList(SAVED_KEY, state.saved, MAX_SAVED);
  updateSavedCounts();

  for (const card of el.jobsGrid.querySelectorAll(`[data-job-id="${jobId}"]`)) {
    updateCardSaved(card, saved);
    const button = card.querySelector(".save-button");
    button.classList.remove("is-bump");
    void button.offsetWidth;
    button.classList.add("is-bump");
  }
  if (state.detailJob && state.detailJob.id === jobId) renderDetailSave();
  showToast(t(saved ? "toast.saved" : "toast.unsaved"));

  if (state.filters.saved && !saved) {
    state.jobs = state.jobs.filter((job) => job.id !== jobId);
    state.total = Math.max(0, state.total - 1);
    const card = el.jobsGrid.querySelector(`[data-job-id="${jobId}"]`);
    if (card) card.remove();
    if (!state.jobs.length) renderJobs();
    else renderJobsCount();
  }
}

function showSaved() {
  setMenu(false);
  state.filters.saved = true;
  applyFilters({ scroll: true });
}

/* ---------- Vakansiya tafsilotlari ---------- */

async function openJobDetails(jobId, { push = true } = {}) {
  let job = state.jobIndex.get(jobId);
  if (!job || job.description === undefined) {
    try {
      const data = await api(`/jobs/${jobId}`);
      job = data.job;
    } catch (error) {
      showToast(t(error.status === 404 ? "toast.jobNotFound" : "toast.jobLoadFail"), "error");
      if (currentUrlJobId() === jobId) window.history.replaceState(null, "", buildUrl());
      return;
    }
  }

  state.detailJob = job;
  renderDetail();

  if (currentUrlJobId() !== jobId) {
    const url = buildUrl({ jobId });
    // pushed: true — faqat shu holatda yopilganda history.back() qilamiz
    // (aks holda to'g'ridan-to'g'ri ?job= havola bilan kelgan odam saytdan chiqib ketardi).
    if (push) window.history.pushState({ ishtopJob: jobId, pushed: true }, "", url);
    else window.history.replaceState({ ishtopJob: jobId }, "", url);
  }
  if (!el.jobDialog.open) openDialog(el.jobDialog);
}

function renderDetail() {
  const job = state.detailJob;
  if (!job) return;
  fillLogo(el.detailLogo, job.company);
  el.detailCompany.textContent = job.company;
  el.detailTitle.textContent = job.title;
  el.detailSalary.textContent = formatSalary(job);
  el.detailLocation.textContent = I18N.label("location", job.location);
  el.detailType.textContent = I18N.label("jobType", job.jobType);
  el.detailCategory.textContent = I18N.label("category", job.category);
  el.detailPosted.textContent = `${formatDate(job.createdAt)} · ${timeAgo(job.createdAt)}`;
  el.detailDescription.textContent = job.description || "";
  setVisible(el.detailApplied, state.applied.has(job.id));

  const url = jobUrl(job.id);
  const text = `${job.title} — ${job.company}`;
  el.shareTelegram.href = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  el.shareWhatsapp.href = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
  setVisible(el.nativeShare, typeof navigator.share === "function");
  renderDetailSave();
}

function renderDetailSave() {
  const job = state.detailJob;
  if (!job) return;
  const saved = state.saved.has(job.id);
  el.detailSave.setAttribute("aria-pressed", String(saved));
  el.detailSaveText.textContent = t(saved ? "card.unsave" : "card.save");
}

async function copyJobLink() {
  if (!state.detailJob) return;
  const url = jobUrl(state.detailJob.id);
  try {
    await navigator.clipboard.writeText(url);
    showToast(t("toast.copied"));
  } catch {
    showToast(t("toast.link", { url }));
  }
}

async function nativeShareJob() {
  const job = state.detailJob;
  if (!job || typeof navigator.share !== "function") return;
  try {
    await navigator.share({ title: job.title, text: `${job.title} — ${job.company}`, url: jobUrl(job.id) });
  } catch {
    /* foydalanuvchi bekor qildi */
  }
}

/* ---------- Ariza formasi ---------- */

function openApplyDialog(job) {
  state.applyJob = job;
  el.applicationJobId.value = String(job.id);
  fillLogo(el.dialogJobLogo, job.company);
  el.dialogJobTitle.textContent = job.title;
  el.dialogJobMeta.textContent = `${job.company} · ${I18N.label("location", job.location)} · ${formatSalary(job)}`;
  clearFormErrors();
  el.formStatus.textContent = "";
  el.formStatus.className = "form-status";
  updateCounter();
  openDialog(el.applyDialog);
  window.setTimeout(() => {
    if (el.applyDialog.open) el.applicantName.focus();
  }, 60);
}

function clearFormErrors() {
  for (const field of Object.values(FIELDS)) {
    field.input.removeAttribute("aria-invalid");
    field.error.textContent = "";
    field.error.hidden = true;
  }
}

function setFieldError(name, message) {
  const field = FIELDS[name];
  if (!field) return;
  field.input.setAttribute("aria-invalid", "true");
  field.error.textContent = message;
  field.error.hidden = false;
}

function validateForm(values) {
  const errors = {};
  const digits = values.phone.replace(/\D/g, "");
  if (values.applicantName.length < 2) errors.applicantName = t("validate.nameRequired");
  else if (values.applicantName.length > 100) errors.applicantName = t("validate.nameLong");
  if (!values.phone) errors.phone = t("validate.phoneRequired");
  else if (values.phone.length > 30 || digits.length < 7 || digits.length > 15 || !/^\+?[0-9()\s-]+$/.test(values.phone)) {
    errors.phone = t("validate.phoneInvalid");
  }
  if (values.message.length > 1000) errors.message = t("validate.noteLong");
  return errors;
}

// 901234567 yoki 998901234567 -> +998 90 123 45 67
function formatPhone(value) {
  const raw = value.trim();
  if (!/^\+?[0-9()\s-]+$/.test(raw)) return value;
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 9) digits = `998${digits}`;
  if (digits.length !== 12 || !digits.startsWith("998")) return value;
  return `+998 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
}

function updateCounter() {
  const length = el.applicantMessage.value.length;
  el.messageCounter.textContent = `${length} / 1000`;
  el.messageCounter.classList.toggle("is-near", length > 900);
}

function markApplied(jobId) {
  state.applied.add(jobId);
  writeIdList(APPLIED_KEY, state.applied, 200);
  for (const card of el.jobsGrid.querySelectorAll(`[data-job-id="${jobId}"]`)) updateCardApplied(card, true);
  if (state.detailJob && state.detailJob.id === jobId) setVisible(el.detailApplied, true);
}

function setSubmitting(submitting) {
  state.submitting = submitting;
  el.submitApplication.disabled = submitting;
  if (submitting) {
    el.submitApplication.innerHTML = '<span class="spinner" aria-hidden="true"></span> ';
    el.submitApplication.append(document.createTextNode(t("apply.sending")));
  } else {
    el.submitApplication.textContent = t("apply.submit");
  }
}

async function submitApplication(event) {
  event.preventDefault();
  if (state.submitting) return;
  clearFormErrors();
  el.formStatus.textContent = "";
  el.formStatus.className = "form-status";

  el.applicantPhone.value = formatPhone(el.applicantPhone.value);
  const values = {
    jobId: Number(el.applicationJobId.value),
    applicantName: el.applicantName.value.trim().replace(/\s+/g, " "),
    phone: el.applicantPhone.value.trim(),
    message: el.applicantMessage.value.trim(),
  };

  const errors = validateForm(values);
  if (Object.keys(errors).length) {
    for (const [name, message] of Object.entries(errors)) setFieldError(name, message);
    FIELDS[Object.keys(errors)[0]].input.focus();
    return;
  }

  // navigator.onLine'ga qarab to'xtatmaymiz: sayt kompyuterning o'zidan (localhost)
  // ochilganda internetsiz ham ishlaydi. Ulanish bo'lmasa, fetch xatosi pastda ushlanadi.
  setSubmitting(true);
  try {
    const payload = await api("/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    markApplied(values.jobId);
    el.applyForm.reset();
    updateCounter();
    closeDialog(el.applyDialog);
    showToast((payload && payload.message) || t("toast.sent"));
  } catch (error) {
    const payload = error.payload || {};
    const fields = payload.fields || {};
    let firstInvalid = null;

    for (const [name, message] of Object.entries(fields)) {
      if (FIELDS[name]) {
        setFieldError(name, message);
        firstInvalid = firstInvalid || FIELDS[name].input;
      }
    }

    if (error.status === 409) markApplied(values.jobId);

    if (error.network) {
      el.formStatus.textContent = navigator.onLine ? t("net.server") : t("net.offline");
    } else if (!firstInvalid) {
      el.formStatus.textContent = fields.jobId || payload.error || t("net.failed");
    }
    if (firstInvalid) firstInvalid.focus();
  } finally {
    setSubmitting(false);
  }
}

/* ---------- Dialoglar ---------- */

function openDialog(dialog) {
  if (!dialog.open) {
    // Bir dialogdan ikkinchisiga o'tilganda fokus asl tugmaga qaytsin.
    const active = document.activeElement;
    if (!active || !active.closest || !active.closest("dialog")) state.lastFocus = active;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }
  document.body.classList.add("dialog-open");
}

function closeDialog(dialog) {
  if (!dialog.open) return;
  if (typeof dialog.close === "function") dialog.close();
  else {
    dialog.removeAttribute("open");
    dialog.dispatchEvent(new Event("close"));
  }
}

function onDialogClosed(dialog) {
  if (!el.jobDialog.open && !el.applyDialog.open) document.body.classList.remove("dialog-open");

  if (dialog === el.jobDialog) {
    const id = state.detailJob ? state.detailJob.id : null;
    if (currentUrlJobId()) {
      const historyState = window.history.state;
      if (historyState && historyState.pushed && historyState.ishtopJob === id) window.history.back();
      else window.history.replaceState(null, "", buildUrl());
    }
  }

  const target = state.lastFocus;
  if (target && document.contains(target) && !el.jobDialog.open && !el.applyDialog.open) {
    target.focus({ preventScroll: true });
  }
}

for (const dialog of [el.jobDialog, el.applyDialog]) {
  let pressedOnBackdrop = false;
  dialog.addEventListener("close", () => onDialogClosed(dialog));
  // Matn belgilab, sichqonchani tashqarida qo'yib yuborganda oyna yopilib ketmasin.
  dialog.addEventListener("pointerdown", (event) => {
    pressedOnBackdrop = event.target === dialog;
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog && pressedOnBackdrop) closeDialog(dialog);
    else if (event.target.closest("[data-close]")) closeDialog(dialog);
    pressedOnBackdrop = false;
  });
}

/* ---------- Toast ---------- */

function showToast(message, type = "success") {
  el.toast.querySelector("p").textContent = message;
  el.toast.querySelector(".toast-icon").textContent = type === "error" ? "!" : "✓";
  el.toast.classList.toggle("is-error", type === "error");
  el.toast.setAttribute("role", type === "error" ? "alert" : "status");
  el.toast.hidden = true;
  void el.toast.offsetWidth;
  el.toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.toast.hidden = true;
  }, 4200);
}

/* ---------- Mobil menyu ---------- */

function setMenu(open) {
  el.mainNav.classList.toggle("is-open", open);
  el.menuToggle.setAttribute("aria-expanded", String(open));
  el.menuToggle.setAttribute("aria-label", t(open ? "nav.menuClose" : "nav.menuOpen"));
  document.body.classList.toggle("nav-open", open);
}

const desktopNav = window.matchMedia("(min-width: 1041px)");
desktopNav.addEventListener("change", (event) => {
  if (event.matches) setMenu(false);
});

/* ---------- Til o'zgarganda ---------- */

function onLanguageChanged() {
  setMenu(el.mainNav.classList.contains("is-open"));
  renderPopular();
  renderMeta();
  renderJobsCount();
  renderActiveFilters();
  if (!el.loadMoreWrap.hidden) renderLoadMore();
  if (!state.submitting) el.submitApplication.textContent = t("apply.submit");
  updateCounter();

  const url = new URL(window.location.href);
  if (url.searchParams.has("lang")) {
    url.searchParams.set("lang", I18N.lang);
    window.history.replaceState(window.history.state, "", url);
  }

  // Vakansiya matnlari serverda tarjima qilinadi — qayta yuklaymiz.
  loadMeta();
  if (state.jobs.length || state.loadFailed) loadJobs({ keepCount: true });
  if (state.detailJob && el.jobDialog.open) {
    const id = state.detailJob.id;
    api(`/jobs/${id}`).then((data) => {
      if (state.detailJob && state.detailJob.id === id) {
        state.detailJob = data.job;
        renderDetail();
      }
    }).catch(() => {});
  } else if (state.detailJob) {
    renderDetail();
  }
}

/* ---------- Internet aloqasi ---------- */

function updateOnlineState() {
  const online = navigator.onLine;
  // Server shu kompyuterning o'zida bo'lsa, internet kerak emas — ogohlantirish chiqarmaymiz.
  setVisible(el.offlineBanner, !online && !IS_LOCAL_HOST);
  if (online && (state.loadFailed || state.metaFailed)) {
    loadMeta();
    loadJobs();
  }
}

/* ---------- Bo'limni kuzatish (menyuda faol havola) ---------- */

function watchActiveSection() {
  if (!("IntersectionObserver" in window)) return;
  const links = [...el.mainNav.querySelectorAll('a[href^="#"]:not(.nav-cta):not([data-saved-link])')];
  const sections = [...new Set(links.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean))];

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of links) {
        link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
      }
    }
  }, { rootMargin: "-45% 0px -50% 0px" });

  for (const section of sections) observer.observe(section);
}

/* ---------- Hodisalar ---------- */

el.searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  window.clearTimeout(searchTimer);
  state.filters.q = el.searchInput.value.trim().slice(0, 100);
  state.filters.location = el.locationFilter.value || "all";
  el.searchInput.blur();
  applyFilters({ scroll: true });
});

el.searchInput.addEventListener("input", () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    const q = el.searchInput.value.trim().slice(0, 100);
    if (q === state.filters.q) return;
    state.filters.q = q;
    applyFilters();
  }, 400);
});

el.locationFilter.addEventListener("change", () => {
  state.filters.location = el.locationFilter.value || "all";
  applyFilters();
});

el.popularChips.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-query]");
  if (!chip) return;
  state.filters.q = chip.dataset.query;
  el.searchInput.value = chip.dataset.query;
  applyFilters({ scroll: true });
});

el.typeFilters.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-type]");
  if (!chip) return;
  state.filters.type = chip.dataset.type;
  applyFilters();
});

el.categoryGrid.addEventListener("click", (event) => {
  const tile = event.target.closest(".category-tile[data-category]");
  if (!tile) return;
  const code = tile.dataset.category;
  state.filters.category = state.filters.category === code ? "all" : code;
  applyFilters({ scroll: state.filters.category !== "all" });
});

el.sortSelect.addEventListener("change", () => {
  state.filters.sort = el.sortSelect.value === "salary" ? "salary" : "new";
  applyFilters();
});

el.savedFilter.addEventListener("click", () => {
  state.filters.saved = !state.filters.saved;
  applyFilters();
});

for (const link of document.querySelectorAll("[data-saved-link]")) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showSaved();
  });
}

el.retryJobs.addEventListener("click", () => {
  loadMeta();
  loadJobs();
});

el.emptyReset.addEventListener("click", () => resetFilters());
el.loadMore.addEventListener("click", () => loadJobs({ append: true }));

el.jobsGrid.addEventListener("click", (event) => {
  const actionNode = event.target.closest("[data-action]");
  if (!actionNode) return;
  const card = actionNode.closest("[data-job-id]");
  const jobId = Number(card && card.dataset.jobId);
  const job = state.jobIndex.get(jobId);
  if (!job) return;

  const action = actionNode.dataset.action;
  if (action === "save") toggleSaved(jobId);
  else if (action === "apply") openApplyDialog(job);
  else if (action === "details") openJobDetails(jobId);
});

el.latestJobs.addEventListener("click", (event) => {
  const link = event.target.closest("[data-job-id]");
  if (!link) return;
  event.preventDefault();
  openJobDetails(Number(link.dataset.jobId));
});

el.detailSave.addEventListener("click", () => {
  if (state.detailJob) toggleSaved(state.detailJob.id);
});

el.detailApply.addEventListener("click", () => {
  const job = state.detailJob;
  if (!job) return;
  closeDialog(el.jobDialog);
  openApplyDialog(job);
});

el.copyLink.addEventListener("click", copyJobLink);
el.nativeShare.addEventListener("click", nativeShareJob);

el.applyForm.addEventListener("submit", submitApplication);
el.applicantMessage.addEventListener("input", updateCounter);
el.applicantPhone.addEventListener("blur", () => {
  el.applicantPhone.value = formatPhone(el.applicantPhone.value);
});
for (const [name, field] of Object.entries(FIELDS)) {
  field.input.addEventListener("input", () => {
    if (field.input.getAttribute("aria-invalid") === "true") {
      field.input.removeAttribute("aria-invalid");
      field.error.hidden = true;
    }
    if (name && el.formStatus.textContent) el.formStatus.textContent = "";
  });
}

el.menuToggle.addEventListener("click", () => {
  const open = !el.mainNav.classList.contains("is-open");
  setMenu(open);
  if (open) {
    const first = el.mainNav.querySelector("a");
    if (first) first.focus({ preventScroll: true });
  }
});

el.mainNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && el.mainNav.classList.contains("is-open")) {
    setMenu(false);
    el.menuToggle.focus();
  }

  // "/" tugmasi — qidiruvga o'tish
  if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const target = event.target;
    const typing = target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    if (!typing && !el.jobDialog.open && !el.applyDialog.open) {
      event.preventDefault();
      el.searchInput.focus();
    }
  }
});

// Til va mavzu menyulari — ui.js (admin panel bilan umumiy).
window.IshTopUI.initHeaderControls();
I18N.onChange(onLanguageChanged);

let scrollTicking = false;
window.addEventListener("scroll", () => {
  if (scrollTicking) return;
  scrollTicking = true;
  window.requestAnimationFrame(() => {
    el.header.classList.toggle("is-scrolled", window.scrollY > 8);
    scrollTicking = false;
  });
}, { passive: true });

window.addEventListener("popstate", () => {
  const jobId = currentUrlJobId();
  if (jobId && (!el.jobDialog.open || !state.detailJob || state.detailJob.id !== jobId)) {
    openJobDetails(jobId, { push: false });
  } else if (!jobId && el.jobDialog.open) {
    closeDialog(el.jobDialog);
  }
});

window.addEventListener("online", updateOnlineState);
window.addEventListener("offline", updateOnlineState);

/* ---------- Ishga tushirish ---------- */

function init() {
  I18N.apply();
  const { jobId } = readUrl();
  el.currentYear.textContent = String(new Date().getFullYear());
  el.searchInput.value = state.filters.q;
  el.sortSelect.value = state.filters.sort;
  el.header.classList.toggle("is-scrolled", window.scrollY > 8);

  renderPopular();
  renderLocationOptions();
  renderTypeChips();
  syncFilterControls();
  updateSavedCounts();
  updateCounter();
  updateOnlineState();
  watchActiveSection();
  document.documentElement.classList.remove("i18n-pending");

  loadMeta();
  loadJobs();
  if (jobId) openJobDetails(jobId, { push: false });
}

init();
