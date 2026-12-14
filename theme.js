"use strict";

(() => {
  const storageKey = "so-tay-cac-thi:v1:theme";
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let preference = null;
  let toggle = null;

  function supportedTheme(theme) {
    return theme === "light" || theme === "dark" ? theme : null;
  }

  try {
    preference = supportedTheme(localStorage.getItem(storageKey));
  } catch {
    // The page can still follow the device setting without storage.
  }

  function renderTheme() {
    const theme = preference ?? (systemDark.matches ? "dark" : "light");
    root.dataset.theme = theme;
    themeColor.content = theme === "dark" ? "#131B2B" : "#f5f8f8";
    toggle?.setAttribute("aria-pressed", String(theme === "dark"));
  }

  renderTheme();
  systemDark.addEventListener("change", renderTheme);

  document.addEventListener("DOMContentLoaded", () => {
    toggle = document.querySelector("#theme-toggle");
    renderTheme();
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      preference = root.dataset.theme === "dark" ? "light" : "dark";
      renderTheme();
      try {
        localStorage.setItem(storageKey, preference);
      } catch {
        // The selected theme stays active for the current visit.
      }
    });
  });

  window.addEventListener("storage", event => {
    if (event.key === storageKey || event.key === null) {
      preference = supportedTheme(event.newValue);
      renderTheme();
    }
  });
})();
