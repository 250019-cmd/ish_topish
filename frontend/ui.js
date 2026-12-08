"use strict";

/* =========================================================================
   IshTop — umumiy interfeys: til va mavzu menyulari.
   index.html va admin.html ikkalasi ham ishlatadi.
   Bog'liqliklar: theme.js (IshTopTheme), i18n.js (IshTopI18n)
   ========================================================================= */
window.IshTopUI = (function () {
  const I18N = window.IshTopI18n;
  const THEME = window.IshTopTheme;
  const dropdowns = [];

  // Klaviatura bilan boshqariladigan ochiladigan menyu (role="menu").
  function setupDropdown(button, menu, onSelect) {
    const items = () => [...menu.querySelectorAll("button")];

    function open() {
      for (const other of dropdowns) if (other.button !== button) other.close(false);
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
      const list = items();
      const checked = list.find((item) => item.getAttribute("aria-checked") === "true") || list[0];
      if (checked) checked.focus();
    }

    function close(returnFocus = true) {
      if (menu.hidden) return;
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
      if (returnFocus) button.focus();
    }

    button.addEventListener("click", () => (menu.hidden ? open() : close()));
    button.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        open();
      }
    });

    menu.addEventListener("click", (event) => {
      const item = event.target.closest("button");
      if (!item) return;
      onSelect(item);
      close();
    });

    menu.addEventListener("keydown", (event) => {
      const list = items();
      const index = list.indexOf(document.activeElement);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        list[(index + 1) % list.length].focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        list[(index - 1 + list.length) % list.length].focus();
      } else if (event.key === "Home") {
        event.preventDefault();
        list[0].focus();
      } else if (event.key === "End") {
        event.preventDefault();
        list[list.length - 1].focus();
      } else if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "Tab") {
        close(false);
      }
    });

    const instance = { button, menu, open, close };
    dropdowns.push(instance);
    return instance;
  }

  document.addEventListener("pointerdown", (event) => {
    for (const dropdown of dropdowns) {
      if (!dropdown.menu.hidden && !dropdown.menu.contains(event.target) && !dropdown.button.contains(event.target)) {
        dropdown.close(false);
      }
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    for (const dropdown of dropdowns) if (!dropdown.menu.hidden) dropdown.close();
  });

  function renderLang() {
    const info = I18N.LANGS[I18N.lang];
    const flag = document.getElementById("langFlag");
    const code = document.getElementById("langCode");
    if (flag) flag.src = info.flag;
    if (code) code.textContent = info.short;
    for (const item of document.querySelectorAll("#langMenu [data-lang]")) {
      item.setAttribute("aria-checked", String(item.dataset.lang === I18N.lang));
    }
    for (const item of document.querySelectorAll(".footer-langs [data-lang]")) {
      item.setAttribute("aria-pressed", String(item.dataset.lang === I18N.lang));
    }
  }

  function renderTheme() {
    const mode = THEME ? THEME.mode : "auto";
    for (const item of document.querySelectorAll("#themeMenu [data-theme-option]")) {
      item.setAttribute("aria-checked", String(item.dataset.themeOption === mode));
    }
    const button = document.getElementById("themeButton");
    if (button) {
      const label = `${I18N.t("theme.label")}: ${I18N.t(`theme.${mode}`)}`;
      button.setAttribute("aria-label", label);
      button.title = label;
    }
  }

  // Sarlavhadagi til/mavzu tugmalarini ishga tushiradi. Til o'zgarganda
  // avval shu yer yangilanadi, keyin sahifaning o'z tinglovchilari.
  function initHeaderControls() {
    const langButton = document.getElementById("langButton");
    const langMenu = document.getElementById("langMenu");
    const themeButton = document.getElementById("themeButton");
    const themeMenu = document.getElementById("themeMenu");

    if (langButton && langMenu) setupDropdown(langButton, langMenu, (item) => I18N.setLang(item.dataset.lang));
    if (themeButton && themeMenu && THEME) setupDropdown(themeButton, themeMenu, (item) => THEME.setMode(item.dataset.themeOption));
    for (const button of document.querySelectorAll(".footer-langs [data-lang]")) {
      button.addEventListener("click", () => I18N.setLang(button.dataset.lang));
    }

    I18N.onChange(() => {
      renderLang();
      renderTheme();
    });
    if (THEME) THEME.onChange(renderTheme);
    renderLang();
    renderTheme();
  }

  return { setupDropdown, initHeaderControls, renderLang, renderTheme };
})();
