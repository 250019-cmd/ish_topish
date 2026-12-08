// Mavzu: "light" (yorug'), "dark" (qorong'i) yoki "auto" (tizim sozlamasi bo'yicha).
// Sahifa chizilishidan oldin ishga tushadi, shuning uchun ochilganda "miltillash" bo'lmaydi.
(function () {
  "use strict";

  var STORAGE_KEY = "ishtop:theme";
  var MODES = ["light", "dark", "auto"];
  var root = document.documentElement;
  var darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var listeners = [];

  function readMode() {
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      return MODES.indexOf(stored) >= 0 ? stored : "auto";
    } catch (error) {
      return "auto";
    }
  }

  var mode = readMode();

  function effectiveTheme() {
    if (mode === "light" || mode === "dark") return mode;
    return darkQuery && darkQuery.matches ? "dark" : "light";
  }

  function render() {
    // data-theme doim aniq qiymat oladi — CSS faqat shunga qaraydi.
    root.dataset.theme = effectiveTheme();
    root.dataset.themeMode = mode;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", effectiveTheme() === "dark" ? "#0b0f0c" : "#f6f7f2");
    for (var i = 0; i < listeners.length; i += 1) listeners[i](mode, effectiveTheme());
  }

  window.IshTopTheme = {
    MODES: MODES,
    get mode() {
      return mode;
    },
    get theme() {
      return effectiveTheme();
    },
    setMode: function (next) {
      if (MODES.indexOf(next) < 0) return;
      mode = next;
      try {
        if (next === "auto") localStorage.removeItem(STORAGE_KEY);
        else localStorage.setItem(STORAGE_KEY, next);
      } catch (error) {
        /* xotira yopiq bo'lsa ham shu sahifada ishlaydi */
      }
      render();
    },
    onChange: function (listener) {
      listeners.push(listener);
    },
    render: render,
  };

  render();
  if (darkQuery) {
    var onSystemChange = function () {
      if (mode === "auto") render();
    };
    if (darkQuery.addEventListener) darkQuery.addEventListener("change", onSystemChange);
    else if (darkQuery.addListener) darkQuery.addListener(onSystemChange);
  }
  // <meta theme-color> theme.js'dan keyin kelsa ham to'g'ri rang olsin.
  document.addEventListener("DOMContentLoaded", render);
})();
