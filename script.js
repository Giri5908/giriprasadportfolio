
const menuButton = document.querySelector(".menu-toggle");
const navLinks = document.querySelector("#nav-links");
const themeToggle = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');

if (themeToggle) {
  const root = document.documentElement;
  const themeKey = "portfolio-theme";

  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeToggle.setAttribute("aria-pressed", String(theme === "light"));
    themeColor?.setAttribute("content", theme === "light" ? "#f6f9fc" : "#0a192f");
  }

  let savedTheme;
  try {
    savedTheme = localStorage.getItem(themeKey);
  } catch {
    // The toggle still works when the browser blocks storage.
  }

  applyTheme(savedTheme === "light" ? "light" : "dark");
  themeToggle.hidden = false;

  themeToggle.addEventListener("click", () => {
    const theme = root.dataset.theme === "light" ? "dark" : "light";
    applyTheme(theme);

    try {
      localStorage.setItem(themeKey, theme);
    } catch {
      // Keep the selected theme for this page.
    }
  });
}

menuButton?.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");

  menuButton.setAttribute(
    "aria-expanded",
    String(isOpen)
  );

  menuButton.textContent = isOpen ? "✕" : "☰";
});

navLinks?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");

    menuButton?.setAttribute("aria-expanded", "false");

    if (menuButton) {
      menuButton.textContent = "☰";
    }
  });
});
