const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
const currentYear = document.querySelector("#current-year");
const themeToggle = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');

const projectColors = {
  viara: {
    primary: "#25245B",
    label: "#25245B",
    accent: "#7165D9",
    soft: "#E9E6FF",
  },
  dwellsafe: {
    primary: "#104C38",
    label: "#165F45",
    accent: "#165F45",
    soft: "#EAF3EE",
    dark: {
      primary: "#A6D8BA",
      label: "#A6D8BA",
      accent: "#75C694",
      soft: "#253A30",
    },
  },
  opon: {
    primary: "#9C542B",
    label: "#9C542B",
    accent: "#D99A55",
    soft: "#F7EBDD",
  },
};

const revealSections = document.querySelectorAll(
  ".work-section, .about-section, .toolkit-section, .journey-section, .contact-section"
);
const supportsMotionPreference = typeof window.matchMedia === "function";

if (
  revealSections.length > 0 &&
  "IntersectionObserver" in window &&
  supportsMotionPreference &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  const sectionObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0 }
  );

  revealSections.forEach((section) => {
    sectionObserver.observe(section);
  });

  revealSections.forEach((section) => {
    section.classList.add("section-reveal");
  });
  document.documentElement.classList.add("has-section-reveals");
}

function applyProjectColors(theme) {
  document.querySelectorAll("[data-project-color]").forEach((card) => {
    const project = projectColors[card.dataset.projectColor];

    if (!project) {
      console.error(
        `No project color configuration found for "${card.dataset.projectColor}".`
      );
      return;
    }

    const colors = theme === "dark" && project.dark ? project.dark : project;
    card.style.setProperty("--project-primary", colors.primary);
    card.style.setProperty("--project-label", colors.label);
    card.style.setProperty("--project-accent", colors.accent);
    card.style.setProperty("--project-soft", colors.soft);
  });
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  applyProjectColors(theme);

  if (themeToggle) {
    const themeIcon = themeToggle.querySelector(".theme-toggle-icon");
    const themeLabel = themeToggle.querySelector(".theme-toggle-label");

    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute(
      "aria-label",
      `Switch to ${isDark ? "light" : "dark"} theme`
    );

    if (themeIcon) {
      themeIcon.textContent = isDark ? "☀" : "☾";
    }

    if (themeLabel) {
      themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
    }
  }

  if (themeColor) {
    themeColor.setAttribute("content", isDark ? "#171a18" : "#f5f3ed");
  }
}

function getPreferredTheme() {
  try {
    const preference = localStorage.getItem("portfolio-theme");
    if (preference === "dark" || preference === "light") {
      return preference;
    }
  } catch (error) {
    console.warn("Theme preference could not be read from local storage.", error);
  }

  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }

  return "light";
}

const savedTheme = getPreferredTheme();

applyTheme(savedTheme);

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const nextTheme =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);

    try {
      localStorage.setItem("portfolio-theme", nextTheme);
    } catch (error) {
      console.warn("Theme preference could not be saved to local storage.", error);
    }
  });
}

if (currentYear) {
  currentYear.textContent = String(new Date().getFullYear());
}

if (menuToggle && primaryNav) {
  function closeMenu() {
    menuToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
  }

  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    primaryNav.classList.toggle("is-open", !isExpanded);
  });

  primaryNav.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
      closeMenu();
      menuToggle.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (
      primaryNav.classList.contains("is-open") &&
      !primaryNav.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      closeMenu();
    }
  });
}
