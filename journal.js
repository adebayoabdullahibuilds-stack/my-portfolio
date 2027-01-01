const themeToggle = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');
const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
const currentYear = document.querySelector("#current-year");

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  if (themeToggle) {
    const icon = themeToggle.querySelector(".theme-toggle-icon");
    const label = themeToggle.querySelector(".theme-toggle-label");
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
    if (icon) icon.textContent = isDark ? "☀" : "☾";
    if (label) label.textContent = isDark ? "Light mode" : "Dark mode";
  }
  if (themeColor) themeColor.setAttribute("content", isDark ? "#171a18" : "#f5f3ed");
}

let savedTheme = "light";
try {
  const saved = localStorage.getItem("portfolio-theme");
  savedTheme = saved === "dark" || saved === "light"
    ? saved
    : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
} catch {
  savedTheme = "light";
}
applyTheme(savedTheme);

themeToggle?.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  try {
    localStorage.setItem("portfolio-theme", nextTheme);
  } catch {}
});

if (currentYear) currentYear.textContent = String(new Date().getFullYear());

function closeMenu() {
  menuToggle?.setAttribute("aria-expanded", "false");
  primaryNav?.classList.remove("is-open");
}

menuToggle?.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  primaryNav?.classList.toggle("is-open", !isExpanded);
});

primaryNav?.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest("a")) closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && primaryNav?.classList.contains("is-open")) {
    closeMenu();
    menuToggle?.focus();
  }
});

document.addEventListener("click", (event) => {
  if (
    primaryNav?.classList.contains("is-open") &&
    !primaryNav.contains(event.target) &&
    !menuToggle.contains(event.target)
  ) {
    closeMenu();
  }
});

const readingProgress = document.querySelector("#journal-reading-progress");
const articleBody = document.querySelector("#article-body");

function updateReadingProgress() {
  if (!readingProgress) return;
  const start = articleBody?.getBoundingClientRect().top + window.scrollY - 120 || 0;
  const end = articleBody
    ? start + articleBody.offsetHeight - window.innerHeight + 120
    : document.documentElement.scrollHeight - window.innerHeight;
  const position = window.scrollY;
  const progress = end > start
    ? Math.min(100, Math.max(0, ((position - start) / (end - start)) * 100))
    : 0;
  readingProgress.style.width = `${progress}%`;
}

window.addEventListener("scroll", updateReadingProgress, { passive: true });
window.addEventListener("resize", updateReadingProgress);
updateReadingProgress();

const tocLinks = Array.from(document.querySelectorAll(".journal-toc-link"));
const headingLinks = tocLinks
  .map((link) => document.getElementById(link.dataset.headingId))
  .filter(Boolean);

if ("IntersectionObserver" in window && headingLinks.length) {
  const headingObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!visible) return;
      tocLinks.forEach((link) => {
        link.classList.toggle("is-active", link.dataset.headingId === visible.target.id);
      });
    },
    { rootMargin: "-100px 0px -70% 0px", threshold: 0 }
  );
  headingLinks.forEach((heading) => headingObserver.observe(heading));
}

document.querySelector("[data-copy-link]")?.addEventListener("click", async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(window.location.href);
    button.textContent = "Link copied";
    window.setTimeout(() => { button.textContent = "Copy essay link"; }, 1600);
  } catch {
    button.textContent = "Copy unavailable";
  }
});
