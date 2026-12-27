// Made by taim (https://taim.lol) - 2026-12-28
// Feel free to use this code, edit, modify, and publish it. Giving credit is optional :)


const root = document.documentElement;
const THEME_KEY = "taim_theme";

function setTheme(theme) {
  root.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.textContent = theme === "dark" ? "Light" : "Dark";
}

document.addEventListener("DOMContentLoaded", () => {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(saved === "light" || saved === "dark" ? saved : (prefersDark ? "dark" : "light"));

  const toggle = document.getElementById("theme-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
  }

  const copyBtn = document.getElementById("copy-prompt");
  const promptEl = document.getElementById("agent-prompt");
  if (copyBtn && promptEl) {
    copyBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(promptEl.textContent).then(() => {
        const prev = copyBtn.textContent;
        copyBtn.textContent = "Copied";
        setTimeout(() => { copyBtn.textContent = prev; }, 1500);
      });
    });
  }
});
