const THEME_STORAGE_KEY = "theme";

export function initializeThemeToggle() {
  const toggle = document.getElementById("theme-toggle");
  if (!toggle) {
    return;
  }

  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = savedTheme ? savedTheme === "dark" : prefersDark;

  applyTheme(isDark, toggle);

  toggle.addEventListener("change", () => {
    applyTheme(toggle.checked, toggle);
  });
}

function applyTheme(isDark, toggle) {
  document.body.classList.toggle("dark-theme", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
  toggle.checked = isDark;
  localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
}
