"use strict";

/* =========================================================================
   IshTop — arizalar paneli (admin)
   Kirish kaliti: server sozlamasidagi ADMIN_TOKEN (backend/.env).
   Kalit faqat shu brauzer oynasi yopilguncha saqlanadi (sessionStorage).
   ========================================================================= */

const I18N = window.IshTopI18n;
const t = (key, params) => I18N.t(key, params);

const TOKEN_KEY = "ishtop:admin-token";
const PAGE_SIZE = 25;
const EXPORT_PAGE = 200;

const $ = (id) => document.getElementById(id);
const el = {
  loginView: $("loginView"),
  loginForm: $("loginForm"),
  tokenInput: $("tokenInput"),
  loginStatus: $("loginStatus"),
  loginButton: $("loginButton"),
  panelView: $("panelView"),
  adminTotal: $("adminTotal"),
  jobFilter: $("jobFilter"),
  refreshButton: $("refreshButton"),
  exportButton: $("exportButton"),
  exportLabel: $("exportLabel"),
  logoutButton: $("logoutButton"),
  statTotal: $("statTotal"),
  statJobsWith: $("statJobsWith"),
  statToday: $("statToday"),
  panelStatus: $("panelStatus"),
  body: $("applicationsBody"),
  empty: $("adminEmpty"),
  pager: $("pager"),
  prevPage: $("prevPage"),
  nextPage: $("nextPage"),
  pageInfo: $("pageInfo"),
  toast: $("toast"),
};

const state = {
  token: readToken(),
  offset: 0,
  jobId: "",
  data: null,
  seq: 0,
  exporting: false,
};

let toastTimer = 0;

function readToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function storeToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* xotira yopiq bo'lsa ham shu sahifada ishlaydi */
  }
}

function numberFormat() {
  try {
    return new Intl.NumberFormat(I18N.locale);
  } catch {
    return new Intl.NumberFormat("en");
  }
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(I18N.locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

function showToast(message, type = "success") {
  el.toast.querySelector("p").textContent = message;
  el.toast.querySelector(".toast-icon").textContent = type === "error" ? "!" : "✓";
  el.toast.classList.toggle("is-error", type === "error");
  el.toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.toast.hidden = true;
  }, 4000);
}

async function adminFetch(params, token = state.token) {
  let response;
  try {
    response = await fetch(`/api/admin/applications?${params}`, {
      headers: {
        Accept: "application/json",
        "Accept-Language": I18N.lang,
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
  } catch {
    const error = new Error(t("net.server"));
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
    const error = new Error((payload && payload.error) || t("admin.loadFail"));
    error.status = response.status;
    throw error;
  }
  return payload;
}

function pageParams(offset, limit) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (state.jobId) params.set("jobId", state.jobId);
  return params;
}

/* ---------- Ko'rinishlar ---------- */

function showLogin(message = "") {
  el.panelView.hidden = true;
  el.loginView.hidden = false;
  el.loginStatus.textContent = message;
  el.tokenInput.value = "";
  el.tokenInput.toggleAttribute("aria-invalid", Boolean(message));
  window.setTimeout(() => el.tokenInput.focus(), 0);
}

function showPanel() {
  el.loginView.hidden = true;
  el.panelView.hidden = false;
}

async function loadPage({ token = state.token, fromLogin = false } = {}) {
  const seq = ++state.seq;
  el.panelStatus.textContent = "";
  el.refreshButton.disabled = true;

  try {
    const data = await adminFetch(pageParams(state.offset, PAGE_SIZE), token);
    if (seq !== state.seq) return;

    // Sahifa bo'sh qolsa (masalan, oxirgi arizalar o'chirilgan), birinchi sahifaga qaytamiz.
    if (!data.applications.length && state.offset > 0) {
      state.offset = 0;
      loadPage({ token });
      return;
    }

    state.token = token;
    storeToken(token);
    state.data = data;
    showPanel();
    render();
    if (fromLogin) document.getElementById("panelTitle").focus({ preventScroll: true });
  } catch (error) {
    if (seq !== state.seq) return;
    if (error.status === 401 || error.status === 503 || (fromLogin && error.status === 429)) {
      state.token = "";
      storeToken("");
      showLogin(error.message);
      return;
    }
    if (fromLogin) {
      el.loginStatus.textContent = error.message;
      return;
    }
    el.panelStatus.textContent = error.message;
  } finally {
    if (seq === state.seq) {
      el.refreshButton.disabled = false;
      el.loginButton.disabled = false;
    }
  }
}

function render() {
  const data = state.data;
  if (!data) return;
  const format = numberFormat();

  el.adminTotal.textContent = t("admin.total", { n: data.total });
  el.statTotal.textContent = format.format(data.stats ? data.stats.total : data.total);
  el.statJobsWith.textContent = format.format(data.stats ? data.stats.jobsWithApplications : 0);
  el.statToday.textContent = format.format(data.stats ? data.stats.last24h : 0);

  renderJobFilter(data.jobs || []);
  renderRows(data.applications || []);

  const from = data.total ? data.offset + 1 : 0;
  const to = data.offset + data.applications.length;
  el.pager.hidden = data.total <= PAGE_SIZE;
  el.pageInfo.textContent = t("admin.page", { from: format.format(from), to: format.format(to), total: format.format(data.total) });
  el.prevPage.disabled = data.offset === 0;
  el.nextPage.disabled = to >= data.total;
  el.exportButton.disabled = state.exporting || data.total === 0;
}

function renderJobFilter(jobs) {
  const fragment = document.createDocumentFragment();
  fragment.append(new Option(t("admin.allJobs"), ""));
  for (const job of jobs) {
    fragment.append(new Option(`${job.title} — ${job.company} (${job.applications})`, String(job.id)));
  }
  el.jobFilter.replaceChildren(fragment);
  el.jobFilter.value = state.jobId;
  if (el.jobFilter.value !== state.jobId) el.jobFilter.value = "";
}

function cell(label, className) {
  const td = document.createElement("td");
  td.dataset.label = label;
  if (className) td.className = className;
  return td;
}

function renderRows(applications) {
  el.empty.hidden = applications.length > 0;
  el.body.replaceChildren(...applications.map((item) => {
    const row = document.createElement("tr");

    const date = cell(t("admin.colDate"), "cell-date");
    const time = document.createElement("time");
    time.dateTime = item.appliedAt;
    time.textContent = formatDateTime(item.appliedAt);
    date.append(time);

    const name = cell(t("admin.colName"), "cell-name");
    name.textContent = item.applicantName;

    const phone = cell(t("admin.colPhone"), "cell-phone");
    const phoneLink = document.createElement("a");
    phoneLink.href = `tel:${item.phone.replace(/[^\d+]/g, "")}`;
    phoneLink.textContent = item.phone;
    phone.append(phoneLink);

    const job = cell(t("admin.colJob"), "cell-job");
    const jobTitle = document.createElement("strong");
    jobTitle.textContent = item.job.title;
    const jobCompany = document.createElement("small");
    jobCompany.textContent = item.job.company;
    job.append(jobTitle, jobCompany);

    const note = cell(t("admin.colNote"), "cell-note");
    note.textContent = item.message || "—";
    note.classList.toggle("is-empty", !item.message);

    const lang = cell(t("admin.colLang"), "cell-lang");
    const info = I18N.LANGS[item.locale] || I18N.LANGS.uz;
    const langWrap = document.createElement("span");
    const flag = document.createElement("img");
    flag.className = "flag";
    flag.src = info.flag;
    flag.alt = "";
    flag.width = 22;
    flag.height = 16;
    langWrap.append(flag, document.createTextNode(info.short));
    langWrap.title = info.name;
    lang.append(langWrap);

    row.append(date, name, phone, job, note, lang);
    return row;
  }));
}

/* ---------- CSV eksport ---------- */

// Excel formulaga aylantirmasligi uchun (= + - @ bilan boshlangan matn).
function csvCell(value) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

// "+998901234567" -> "998 90 123 45 67": Excel uni son yoki formula deb o'zgartirib yubormaydi.
function csvPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("998")) {
    return `998 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10)}`;
  }
  return digits;
}

async function exportCsv() {
  if (state.exporting) return;
  state.exporting = true;
  el.exportButton.disabled = true;
  el.exportLabel.dataset.i18n = "admin.exporting";
  el.exportLabel.textContent = t("admin.exporting");

  try {
    const rows = [];
    let offset = 0;
    let total = Infinity;
    while (offset < total) {
      const data = await adminFetch(pageParams(offset, EXPORT_PAGE));
      total = data.total;
      rows.push(...data.applications);
      if (!data.applications.length) break;
      offset += data.applications.length;
    }

    const header = [t("admin.colDate"), t("admin.colName"), t("admin.colPhone"), t("admin.colJob"), t("admin.colCompany"), t("admin.colNote"), t("admin.colLang")];
    const lines = [header.map(csvCell).join(",")];
    for (const item of rows) {
      lines.push([
        formatDateTime(item.appliedAt),
        item.applicantName,
        csvPhone(item.phone),
        item.job.title,
        item.job.company,
        item.message || "",
        item.locale,
      ].map(csvCell).join(","));
    }

    // ﻿ — Excel o'zbek/rus harflarini to'g'ri ochishi uchun (UTF-8 BOM).
    const blob = new Blob([`﻿${lines.join("\r\n")}\r\n`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `ishtop-arizalar-${stamp}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (error) {
    if (error.status === 401) {
      state.token = "";
      storeToken("");
      showLogin(error.message);
    } else {
      showToast(error.message, "error");
    }
  } finally {
    state.exporting = false;
    el.exportLabel.dataset.i18n = "admin.export";
    el.exportLabel.textContent = t("admin.export");
    el.exportButton.disabled = !state.data || state.data.total === 0;
  }
}

/* ---------- Hodisalar ---------- */

el.loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const token = el.tokenInput.value.trim();
  if (!token) {
    el.tokenInput.setAttribute("aria-invalid", "true");
    el.tokenInput.focus();
    return;
  }
  el.loginStatus.textContent = "";
  el.loginButton.disabled = true;
  state.offset = 0;
  loadPage({ token, fromLogin: true });
});

el.tokenInput.addEventListener("input", () => {
  el.tokenInput.removeAttribute("aria-invalid");
});

el.jobFilter.addEventListener("change", () => {
  state.jobId = el.jobFilter.value;
  state.offset = 0;
  loadPage();
});

el.refreshButton.addEventListener("click", () => loadPage());
el.exportButton.addEventListener("click", exportCsv);

el.prevPage.addEventListener("click", () => {
  state.offset = Math.max(0, state.offset - PAGE_SIZE);
  loadPage();
});

el.nextPage.addEventListener("click", () => {
  state.offset += PAGE_SIZE;
  loadPage();
});

el.logoutButton.addEventListener("click", () => {
  state.token = "";
  state.data = null;
  state.offset = 0;
  state.jobId = "";
  storeToken("");
  el.body.replaceChildren();
  showLogin();
});

window.IshTopUI.initHeaderControls();
I18N.onChange(() => {
  // Vakansiya nomlari serverda tarjima qilinadi — qayta yuklaymiz.
  if (state.token && !el.panelView.hidden) loadPage();
});

/* ---------- Ishga tushirish ---------- */

I18N.apply();
document.getElementById("panelTitle").setAttribute("tabindex", "-1");
document.documentElement.classList.remove("i18n-pending");

if (state.token) {
  loadPage();
} else {
  showLogin();
}
