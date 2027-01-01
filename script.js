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
  document.querySelectorAll(".project-list [data-project-color]").forEach((card) => {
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

const industryCategories = [
  { id: "all", name: "All Industries" },
  { id: "fintech", name: "FinTech" },
  { id: "proptech", name: "PropTech" },
  { id: "agritech", name: "AgriTech" },
  { id: "enterprise", name: "Enterprise Systems" },
  { id: "developer-tools", name: "Developer Tools" },
  { id: "other", name: "Other" },
];

const engineeringCategories = [
  { id: "all", name: "All Disciplines" },
  { id: "backend", name: "Backend Engineering" },
  { id: "frontend", name: "Frontend Engineering" },
  { id: "fullstack", name: "Full-Stack Development" },
  { id: "ai", name: "AI & Machine Learning" },
  { id: "architecture", name: "System Architecture" },
  { id: "database", name: "Database Engineering" },
  { id: "cloud", name: "Cloud & Infrastructure" },
  { id: "desktop", name: "Desktop Development" },
  { id: "pwa", name: "Mobile & PWA" },
  { id: "api", name: "API Integration" },
  { id: "devops", name: "DevOps & Deployment" },
];

const projects = [
  {
    id: "viara",
    slug: "viara",
    brand: "viara",
    name: "Viara",
    tagline: "AI-Powered Personal Finance Assistant",
    description: "A live personal finance product exploring clearer saving and spending habits for young people.",
    industry: { id: "fintech", name: "FinTech" },
    engineering: ["fullstack", "backend", "ai", "database"],
    technologies: ["Python", "Django", "PostgreSQL", "React", "AI / LLMs"],
    status: "live",
    featured: true,
    preview: {
      src: "/images/viara-preview.png",
      alt: "Viara Finance landing page with a sample money dashboard",
    },
    links: {
      live: "https://viara-finance-finance.pxxl.pro/",
      github: "https://github.com/adebayoabdullahibuilds-stack/Viara",
      caseStudy: "/projects/viara",
    },
    problem: "Young people can face irregular income, limited financial guidance and difficulty turning good intentions into consistent savings habits.",
    solution: "Viara is being designed as a finance companion that helps users understand spending, set savings goals and receive practical AI-assisted guidance.",
    features: ["Budget and spending concepts", "Savings goal planning", "Transaction and financial summaries", "AI-assisted financial insights"],
    engineeringNotes: {
      architecture: "The project is at the product and architecture exploration stage, with Django and PostgreSQL being considered for the application and data layers.",
      frontend: "React is the planned interface technology. No public interface should be interpreted as a shipped product yet.",
      backend: "Backend planning includes structured financial data models, transaction workflows and API boundaries.",
      database: "PostgreSQL is identified for relational financial records and savings data.",
      ai: "AI assistance is a planned capability for explaining financial patterns and providing educational guidance; it is not presented as a completed integration.",
    },
    challenges: "The main design challenge is to keep financial guidance understandable and non-judgmental without overstating automated advice.",
    outcomes: "The project documents the problem space, requirements and technical direction. Its next stage is to implement and validate a smaller, clearly scoped MVP.",
  },
  {
    id: "dwellsafe",
    slug: "dwellsafe",
    brand: "dwellsafe",
    name: "DwellSafe",
    tagline: "Transparent Rental Discovery",
    description: "A rental discovery demo for Nigeria with clear listing details, location and rent filters, and transparent verification states.",
    industry: { id: "proptech", name: "PropTech" },
    engineering: ["fullstack", "frontend", "api"],
    technologies: ["React", "TypeScript", "Marketplace UX"],
    status: "mvp",
    featured: true,
    preview: {
      src: "/images/dwellsafe-preview.png",
      alt: "DwellSafe rental discovery homepage with property search and sample listings",
    },
    links: {
      live: "https://dwellsafe.pxxl.pro/",
      github: "https://github.com/adebayoabdullahibuilds-stack/DwellSafe.-",
      caseStudy: "/projects/dwellsafe",
    },
    problem: "Rental searches can involve incomplete listings, misleading agents and uncertainty about property information.",
    solution: "DwellSafe provides a focused interface for exploring fictional Nigerian rental listings and comparing rent, location and visible verification status.",
    features: ["Rental listing discovery", "Location and rent filtering", "Listing comparison details", "Clear verification-status presentation"],
    engineeringNotes: {
      frontend: "The frontend is implemented with React and TypeScript, with responsive layouts and concise listing information.",
      api: "The project has explored listing and verification data structures for a rental marketplace; the public demo uses sample content.",
    },
    challenges: "A key UX challenge is showing enough property detail for comparison while preventing verification labels from implying legal or transactional guarantees.",
    outcomes: "The MVP demonstrates the product direction and transparent listing UX. The public demo uses fictional sample listings and is not a production property-verification service.",
  },
  {
    id: "inventra",
    slug: "inventra",
    brand: "inventra",
    name: "Inventra",
    tagline: "Smarter Inventory. Better Business.",
    description: "A Windows inventory management system with a PySide6 desktop foundation, a SQLite-backed dashboard, and a read-only mobile PWA.",
    industry: { id: "enterprise", name: "Business Operations" },
    engineering: ["desktop", "database", "pwa"],
    technologies: ["Python", "PySide6", "SQLite", "React", "TypeScript"],
    status: "in-development",
    featured: false,
    links: {
      github: "https://github.com/adebayoabdullahibuilds-stack/Inventra",
    },
    problem: "Small and medium businesses need a practical way to track inventory and understand stock activity.",
    solution: "Inventra provides a local-first desktop foundation with a SQLite-backed dashboard and a read-only mobile view; core business workflows remain in development.",
    features: ["SQLite-backed inventory data", "Database-driven dashboard", "Windows desktop application shell", "Read-only responsive mobile dashboard"],
    engineeringNotes: {
      architecture: "The application uses a Python and PySide6 desktop shell with SQLite persistence and a separate read-only React/TypeScript mobile dashboard.",
      database: "SQLite schema migrations, repository adapters, and database integration tests provide the persistence foundation.",
      frontend: "The mobile PWA presents dashboard data through a token-protected local development API and does not write or cache inventory data.",
    },
    challenges: "The product distinguishes implemented foundations from planned inventory workflows; stock posting, sales, valuation, and reporting are not represented as complete.",
    outcomes: "The current phase provides the desktop application foundation, database-backed dashboard, and read-only mobile viewing experience.",
  },
  {
    id: "opon-imo-okoh",
    slug: "opon-imo-okoh",
    brand: "opon",
    name: "Ọ̀pọ́n Ìmọ̀ Ọ̀kọ̀",
    tagline: "Agricultural Intelligence for Smallholder Farmers",
    description: "An agricultural intelligence concept for accessible, AI-assisted support in Yoruba-speaking communities.",
    industry: { id: "agritech", name: "AgriTech" },
    engineering: ["backend", "ai", "cloud", "api"],
    technologies: ["Python", "FastAPI", "Firebase", "Firestore", "Google Cloud"],
    status: "prototype",
    featured: false,
    links: {
      caseStudy: "/projects/opon-imo-okoh",
    },
    problem: "Farmers can struggle to find timely agricultural information, identify crop problems and track basic farm activities.",
    solution: "The project explores practical farmer and farm profiles, crop monitoring and accessible agricultural guidance, including Yoruba-language considerations.",
    features: ["Farmer and farm profiles", "Crop activity concepts", "Pest and disease support exploration", "Accessible agricultural guidance"],
    engineeringNotes: {
      backend: "Python and FastAPI are being explored for the service layer and API boundaries.",
      database: "Firebase and Firestore are being considered for application data and early iteration.",
      cloud: "Google Cloud is part of the proposed deployment direction.",
      ai: "AI-assisted pest and disease identification is a planned area of exploration, not a confirmed shipped feature.",
    },
    challenges: "The key challenge is pairing useful agricultural guidance with local context and language accessibility without presenting uncertain outputs as authoritative.",
    outcomes: "The project is an ongoing exploration following earlier hackathon work. Its focus remains on validated farmer needs and a dependable MVP scope.",
  },
];

const engineeringLabel = (id) =>
  engineeringCategories.find((category) => category.id === id)?.name || id;

const statusLabel = (status) =>
  ({
    live: "Live",
    concept: "Concept",
    "in-development": "In Development",
    prototype: "Prototype",
    mvp: "MVP",
    deployed: "Deployed",
    production: "Production",
  })[status] || status;

function projectCard(project, featured = false) {
  const links = [
    project.links.live
      ? `<a class="project-action" href="${project.links.live}" target="_blank" rel="noopener noreferrer">View Live <span aria-hidden="true">↗</span></a>`
      : "",
    project.links.github
      ? `<a class="project-action project-action--github" href="${project.links.github}" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>`
      : "",
    project.links.caseStudy
      ? `<a class="project-action" href="${project.links.caseStudy}">Case Study <span aria-hidden="true">↗</span></a>`
      : "",
  ].join("");
  const engineeringNote = project.engineeringNotes
    ? Object.entries(project.engineeringNotes)
        .slice(0, 2)
        .map(([key, text]) => {
          const label = key.charAt(0).toUpperCase() + key.slice(1);
          return `<p><strong>${label}:</strong> ${text}</p>`;
        })
        .join("")
    : "";

  return `
    <article class="project-card ${featured ? "featured-project-card" : "directory-project-card"}" data-project-color="${project.brand}">
      ${project.preview ? `<img class="project-card-preview" src="${project.preview.src}" alt="${project.preview.alt}" loading="lazy" decoding="async">` : ""}
      <div class="project-card-head">
        <span class="industry-badge">${project.industry.name}</span>
        <span class="project-status-label">${statusLabel(project.status)}</span>
      </div>
      <h3>${project.name}</h3>
      <p class="project-card-tagline">${project.tagline}</p>
      <p class="project-card-description">${project.description}</p>
      <div class="project-classification">
        <span class="classification-label">Engineering</span>
        <div class="engineering-tags">${project.engineering.map((id) => `<span>${engineeringLabel(id)}</span>`).join("")}</div>
      </div>
      <div class="project-stack">
        <span class="classification-label">Stack</span>
        <p>${project.technologies.join(" · ")}</p>
      </div>
      ${links ? `<div class="project-card-actions">${links}</div>` : ""}
      ${engineeringNote ? `<details class="project-engineering-notes"><summary>Engineering and scope notes</summary><div>${engineeringNote}</div></details>` : ""}
    </article>`;
}

function populateProjectFilters() {
  const industryFilter = document.querySelector("#industry-filter");
  const engineeringFilter = document.querySelector("#engineering-filter");
  if (!industryFilter || !engineeringFilter) return;

  industryFilter.innerHTML = industryCategories
    .map((category) => `<option value="${category.id}">${category.name}</option>`)
    .join("");
  engineeringFilter.innerHTML = engineeringCategories
    .map((category) => `<option value="${category.id}">${category.name}</option>`)
    .join("");
}

function updateProjectDirectory() {
  const search = document.querySelector("#project-search");
  const industry = document.querySelector("#industry-filter");
  const engineering = document.querySelector("#engineering-filter");
  const grid = document.querySelector("#project-grid");
  const results = document.querySelector("#project-results");
  if (!search || !industry || !engineering || !grid || !results) return;

  const query = search.value.trim().toLowerCase();
  const filtered = projects.filter((project) => {
    const matchesQuery =
      !query ||
      project.name.toLowerCase().includes(query) ||
      project.description.toLowerCase().includes(query) ||
      project.tagline.toLowerCase().includes(query);
    const matchesIndustry =
      industry.value === "all" || project.industry.id === industry.value;
    const matchesEngineering =
      engineering.value === "all" || project.engineering.includes(engineering.value);
    return matchesQuery && matchesIndustry && matchesEngineering;
  });

  grid.innerHTML = filtered.length
    ? filtered.map((project) => projectCard(project)).join("")
    : `<div class="project-empty"><strong>No matching projects</strong><p>Try removing a filter or changing your search.</p></div>`;

  const count = filtered.length;
  results.textContent = `${count} ${count === 1 ? "project" : "projects"} found`;

  const params = new URLSearchParams();
  if (query) params.set("q", search.value.trim());
  if (industry.value !== "all") params.set("industry", industry.value);
  if (engineering.value !== "all") params.set("discipline", engineering.value);
  const queryString = params.toString();
  const nextUrl = `${window.location.pathname}${queryString ? `?${queryString}` : ""}${window.location.hash}`;
  window.history.replaceState({}, "", nextUrl);
}

function initializeProjectDirectory() {
  const featuredGrid = document.querySelector("#featured-project-grid");
  if (featuredGrid) {
    featuredGrid.innerHTML = projects
      .filter((project) => project.featured)
      .map((project) => projectCard(project, true))
      .join("");
  }

  populateProjectFilters();
  const search = document.querySelector("#project-search");
  const industry = document.querySelector("#industry-filter");
  const engineering = document.querySelector("#engineering-filter");
  const clear = document.querySelector("#clear-project-filters");
  if (!search || !industry || !engineering) return;

  const params = new URLSearchParams(window.location.search);
  search.value = params.get("q") || "";
  industry.value = industryCategories.some((item) => item.id === params.get("industry"))
    ? params.get("industry")
    : "all";
  engineering.value = engineeringCategories.some((item) => item.id === params.get("discipline"))
    ? params.get("discipline")
    : "all";

  [search, industry, engineering].forEach((control) =>
    control.addEventListener(control === search ? "input" : "change", updateProjectDirectory)
  );
  clear?.addEventListener("click", () => {
    search.value = "";
    industry.value = "all";
    engineering.value = "all";
    updateProjectDirectory();
  });
  updateProjectDirectory();
}

function renderCaseStudy(project) {
  const main = document.querySelector("main");
  if (!main) return;
  document.title = `${project.name} — ${project.industry.name} Case Study | Adebayo Abdullahi`;
  document.querySelector('meta[name="description"]')?.setAttribute(
    "content",
    `${project.description} Engineering case study for ${project.name}.`
  );
  const engineeringSections = [
    ["architecture", "System Architecture"],
    ["frontend", "Frontend Implementation"],
    ["backend", "Backend Implementation"],
    ["database", "Database Design"],
    ["api", "API Architecture"],
    ["cloud", "Cloud & Infrastructure"],
    ["ai", "AI Integration"],
  ]
    .filter(([key]) => project.engineeringNotes[key])
    .map(
      ([key, title]) =>
        `<section class="case-study-section"><h2>${title}</h2><p>${project.engineeringNotes[key]}</p></section>`
    )
    .join("");

  main.innerHTML = `
    <article class="case-study page-wrap">
      <a class="case-study-back" href="/#work">← Back to projects</a>
      <header class="case-study-header">
        <p class="eyebrow">${project.industry.name}</p>
        <h1>${project.name}</h1>
        <p class="case-study-tagline">${project.tagline}</p>
        <div class="case-study-meta">
          <span><b>Status</b>${statusLabel(project.status)}</span>
          <span><b>Engineering</b>${project.engineering.map(engineeringLabel).join(" · ")}</span>
        </div>
        <div class="project-card-actions">
          ${project.links.live ? `<a class="project-action" href="${project.links.live}" target="_blank" rel="noopener noreferrer">View Live <span aria-hidden="true">↗</span></a>` : ""}
          ${project.links.github ? `<a class="project-action project-action--github" href="${project.links.github}" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>` : ""}
        </div>
      </header>
      <section class="case-study-section"><h2>Project Overview</h2><p>${project.description}</p></section>
      <section class="case-study-section"><h2>Problem Statement</h2><p>${project.problem}</p></section>
      <section class="case-study-section"><h2>Solution</h2><p>${project.solution}</p></section>
      <div class="case-study-engineering">${engineeringSections}</div>
      <section class="case-study-section"><h2>Technology Stack</h2><div class="case-study-tags">${project.technologies.map((item) => `<span>${item}</span>`).join("")}</div></section>
      <section class="case-study-section"><h2>Key Features</h2><ul>${project.features.map((feature) => `<li>${feature}</li>`).join("")}</ul></section>
      <section class="case-study-section"><h2>Engineering Challenges &amp; Decisions</h2><p>${project.challenges}</p></section>
      <section class="case-study-section"><h2>Outcomes &amp; Learnings</h2><p>${project.outcomes}</p></section>
    </article>
  `;
  window.scrollTo({ top: 0 });
}

const pathMatch = window.location.pathname.match(/^\/projects\/([^/]+)\/?$/);
if (pathMatch) {
  const project = projects.find((item) => item.slug === decodeURIComponent(pathMatch[1]));
  if (project) {
    renderCaseStudy(project);
  } else {
    const main = document.querySelector("main");
    if (main) {
      main.innerHTML = `<section class="project-empty-page page-wrap"><p class="eyebrow">404</p><h1>Project not found</h1><p>This case study does not exist.</p><a class="button button-dark" href="/#work">Back to projects</a></section>`;
    }
  }
} else {
  initializeProjectDirectory();
}
