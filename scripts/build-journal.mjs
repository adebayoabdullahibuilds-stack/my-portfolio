import fs from "node:fs";
import path from "node:path";
import { evaluate } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import { createHighlighter } from "shiki";
import { DOMAIN, loadJournalArticles } from "./validate-journal.mjs";

let highlighterPromise;

async function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["github-light", "github-dark"],
      langs: ["text", "javascript", "typescript", "jsx", "tsx", "python", "bash", "json", "html", "css", "yaml", "sql", "markdown"],
    });
  }
  return highlighterPromise;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("'", "&#39;");
}

function childrenToHtml(children) {
  if (Array.isArray(children)) return children.map(childrenToHtml).join("");
  if (children === null || children === undefined || typeof children === "boolean") return "";
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (children?.toString) return children.toString();
  return "";
}

function propsToAttributes(props = {}) {
  return Object.entries(props)
    .filter(([key, value]) => key !== "children" && key !== "dangerouslySetInnerHTML" && value !== false && value !== null && value !== undefined)
    .map(([key, value]) => {
      let name = key;
      if (name === "className") name = "class";
      if (name === "htmlFor") name = "for";
      if (name === "tabIndex") name = "tabindex";
      if (name === "acceptCharset") name = "accept-charset";
      if (name === "charSet") name = "charset";
      if (name === "crossOrigin") name = "crossorigin";
      if (name === "dangerouslySetInnerHTML") return "";
      if (name.startsWith("aria") || name.startsWith("data")) {
        name = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      }
      if (value === true) return ` ${name}`;
      const normalized = Array.isArray(value) ? value.join(" ") : String(value);
      return ` ${name}="${escapeAttribute(normalized)}"`;
    })
    .join("");
}

const fragment = Symbol("mdx-fragment");
function jsx(type, props = {}) {
  if (type === fragment) return childrenToHtml(props.children);
  if (typeof type !== "string") {
    throw new Error(`Unsupported MDX component "${String(type)}". Only standard Markdown/HTML elements are supported.`);
  }
  if (props.dangerouslySetInnerHTML) {
    return `<${type}${propsToAttributes(props)}>${props.dangerouslySetInnerHTML.__html}</${type}>`;
  }
  const voidElements = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
  if (voidElements.has(type)) return `<${type}${propsToAttributes(props)}>`;
  return `<${type}${propsToAttributes(props)}>${childrenToHtml(props.children)}</${type}>`;
}
function jsxs(type, props = {}) {
  return jsx(type, props);
}

function rehypeShiki() {
  return async (tree) => {
    await walk(tree);
  };

  async function walk(node) {
    if (node.type === "element" && node.tagName === "pre") {
      const code = node.children?.find((child) => child.type === "element" && child.tagName === "code");
      if (!code) return;
      const className = code.properties?.className || [];
      const languageClass = className.find((value) => typeof value === "string" && value.startsWith("language-"));
      const language = languageClass ? languageClass.slice("language-".length) : "text";
      const source = code.children
        ?.map((child) => child.type === "text" ? child.value : "")
        .join("") || "";
      let highlighted;
      try {
        const highlighter = await getHighlighter();
        highlighted = highlighter.codeToHtml(source, {
          lang: highlighter.getLoadedLanguages().includes(language) ? language : "text",
          themes: { light: "github-light", dark: "github-dark" },
        });
      } catch {
        highlighted = `<pre><code>${escapeHtml(source)}</code></pre>`;
      }
      const highlightedCode = highlighted
        .replace(/^<pre[^>]*>/, "")
        .replace(/^<code[^>]*>/, "")
        .replace(/<\/code><\/pre>$/, "")
        .replace(/<\/pre>$/, "");
      node.properties = { className: ["journal-code-block"], "data-language": language };
      node.children = [{
        type: "element",
        tagName: "code",
        properties: {
          className: ["journal-code"],
        },
        children: [{ type: "text", value: source }],
      }];
      return;
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) await walk(child);
    }
  }
}

async function renderArticleBody(article) {
  const result = await evaluate(article.content, {
    jsx,
    jsxs,
    Fragment: fragment,
    baseUrl: article.file,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [
      rehypeSlug,
      [rehypeAutolinkHeadings, { behavior: "wrap", properties: { className: ["journal-heading-anchor"] } }],
      rehypeShiki,
    ],
  });
  return result.default({});
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function baseHead({ title, description, canonical, socialType = "website", article = null }) {
  const descriptionMeta = escapeAttribute(description);
  const titleMeta = escapeAttribute(title);
  const canonicalUrl = escapeAttribute(canonical);
  const personJsonLd = `
    <script type="application/ld+json">
      ${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Person",
        name: "Adebayo Abdullahi",
        url: DOMAIN,
        jobTitle: "Software Engineer & Product Builder",
        description: "A Software Engineer and Product Builder exploring backend engineering, system design, AI-powered applications and the engineering decisions behind practical software products.",
      })}
    </script>`;
  const articleJsonLd = article ? `
    <script type="application/ld+json">
      ${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: article.title,
        description: article.excerpt,
        datePublished: article.publishedAt,
        dateModified: article.updatedAt,
        url: article.canonical,
        mainEntityOfPage: article.canonical,
        author: { "@type": "Person", name: "Adebayo Abdullahi", url: DOMAIN },
      })}
    </script>` : "";

  return `
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f5f3ed">
    <meta name="description" content="${descriptionMeta}">
    <title>${titleMeta}</title>
    <link rel="canonical" href="${canonicalUrl}">
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="alternate" type="application/rss+xml" title="Engineering Journal RSS" href="${DOMAIN}/feed.xml">
    <meta property="og:type" content="${socialType}">
    <meta property="og:title" content="${titleMeta}">
    <meta property="og:description" content="${descriptionMeta}">
    <meta property="og:url" content="${canonicalUrl}">
    <meta property="og:site_name" content="Adebayo Abdullahi">
    ${article?.coverImage ? `<meta property="og:image" content="${escapeAttribute(DOMAIN + article.coverImage)}">` : ""}
    <meta name="twitter:card" content="${article?.coverImage ? "summary_large_image" : "summary"}">
    <meta name="twitter:title" content="${titleMeta}">
    <meta name="twitter:description" content="${descriptionMeta}">
    ${article?.coverImage ? `<meta name="twitter:image" content="${escapeAttribute(DOMAIN + article.coverImage)}">` : ""}
    ${personJsonLd}
    ${articleJsonLd}`;
}

function themeScript() {
  return `<script>
      (function () {
        try {
          var saved = localStorage.getItem("portfolio-theme");
          var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
          var theme = saved === "dark" || saved === "light" ? saved : (prefersDark ? "dark" : "light");
          document.documentElement.dataset.theme = theme;
          var meta = document.querySelector('meta[name="theme-color"]');
          if (meta) meta.setAttribute("content", theme === "dark" ? "#171a18" : "#f5f3ed");
        } catch (e) {}
      })();
    </script>`;
}

function headerTemplate(current = "Journal") {
  return `<header class="site-header">
      <a class="wordmark" href="/" aria-label="Adebayo Abdullahi, home">
        <span class="wordmark-mark">AA</span>
        <span>Adebayo Abdullahi</span>
      </a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav">
        <span class="menu-toggle-label">Menu</span>
        <span class="menu-toggle-icon" aria-hidden="true"></span>
      </button>
      <nav class="primary-nav" id="primary-nav" aria-label="Main navigation">
        <a href="/#work">Work</a>
        <a href="/#about">About</a>
        <a href="/#toolkit">Toolkit</a>
        <a href="/#approach">Approach</a>
        <a href="/journal/"${current === "Journal" ? ' aria-current="page"' : ""}>Journal</a>
        <a class="nav-contact" href="/#contact">Let’s talk <span aria-hidden="true">↗</span></a>
      </nav>
      <button class="theme-toggle" type="button" aria-label="Switch to dark theme" aria-pressed="false">
        <span class="theme-toggle-icon" aria-hidden="true">☾</span>
        <span class="theme-toggle-label">Dark mode</span>
      </button>
    </header>`;
}

function footerTemplate() {
  return `<footer class="site-footer">
      <div class="page-wrap footer-inner">
        <a class="wordmark footer-wordmark" href="/"><span class="wordmark-mark">AA</span><span>Adebayo Abdullahi</span></a>
        <span class="footer-note">Made with curiosity, in Nigeria.</span>
        <a class="back-top" href="/journal/">Journal index ↑</a>
        <span class="copyright">© <span id="current-year">2026</span></span>
      </div>
    </footer>`;
}

function documentTemplate({ head, body }) {
  return `<!doctype html>
<html lang="en">
  <head>
    ${head}
    ${themeScript()}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/styles.css">
    <link rel="stylesheet" href="/journal.css">
  </head>
  <body>
    ${headerTemplate("Journal")}
    ${body}
    ${footerTemplate()}
    <script type="module" src="/journal.js"></script>
  </body>
</html>`;
}

function tagsTemplate(tags) {
  if (!tags.length) return "";
  return `<div class="journal-tags">${tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>`;
}

function indexTemplate(articles) {
  const featured = articles.find((article) => article.featured);
  const featuredHtml = featured ? `
    <article class="journal-featured">
      ${featured.coverImage ? `<img src="${escapeAttribute(featured.coverImage)}" alt="${escapeAttribute(featured.coverAlt)}" loading="eager" decoding="async">` : ""}
      <div class="journal-featured-copy">
        <p class="journal-kicker">Featured article</p>
        <h2><a href="/journal/${encodeURIComponent(featured.slug)}/">${escapeHtml(featured.title)}</a></h2>
        <p>${escapeHtml(featured.excerpt)}</p>
        <time datetime="${featured.publishedAt}">${formatDate(featured.publishedAt)}</time>
        ${tagsTemplate(featured.tags)}
      </div>
    </article>` : "";
  const listingHtml = articles.length ? `
    <div class="journal-list">
      ${articles.map((article) => `
        <article class="journal-list-item">
          <time datetime="${article.publishedAt}">${formatDate(article.publishedAt)}</time>
          <div>
            <h2><a href="/journal/${encodeURIComponent(article.slug)}/">${escapeHtml(article.title)}</a></h2>
            <p>${escapeHtml(article.excerpt)}</p>
            ${tagsTemplate(article.tags)}
          </div>
        </article>`).join("")}
    </div>` : `
    <div class="journal-empty">
      <p>There are no published articles yet.</p>
    </div>`;

  const head = baseHead({
    title: "Engineering Journal | Adebayo Abdullahi",
    description: "Notes on backend engineering, system design, AI-powered applications and the decisions behind practical software products.",
    canonical: `${DOMAIN}/journal/`,
  });
  const body = `<main id="main" class="journal-main page-wrap">
      <a class="journal-back" href="/#home">← Back to portfolio</a>
      <header class="journal-index-header">
        <p class="eyebrow journal-index-kicker">Engineering Journal</p>
        <h1>Building. Understanding.<br><span>Documenting.</span></h1>
        <p class="journal-index-intro">A practical record of software engineering decisions, experiments, lessons and systems.</p>
      </header>
      <aside class="journal-author" aria-label="Journal author">
        <p>Adebayo Abdullahi is a Software Engineer and Product Builder exploring backend engineering, system design, AI-powered applications and the engineering decisions behind practical software products.</p>
      </aside>
      ${featuredHtml}
      ${listingHtml}
    </main>`;
  return documentTemplate({ head, body });
}

async function articleTemplate(article, articles) {
  const bodyHtml = await renderArticleBody(article);
  const updated = article.updatedAt !== article.publishedAt
    ? `<span>Updated <time datetime="${article.updatedAt}">${formatDate(article.updatedAt)}</time></span>`
    : "";
  const category = article.tags?.[0] || "Engineering";
  const readTime = Math.max(
    2,
    Math.ceil(article.content.split(/\s+/).filter(Boolean).length / 220)
  );
  const headings = Array.from(article.content.matchAll(/^#{2,3}\s+(.+)$/gm))
    .map((match) => {
      const label = match[1].replace(/[*_`]/g, "").trim();
      const id = label
        .toLowerCase()
        .replace(/<[^>]*>/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      return { id, label };
    });
  const tocHtml = headings.length
    ? headings.map((heading) => `<a class="journal-toc-link" href="#${heading.id}" data-heading-id="${heading.id}">${escapeHtml(heading.label)}</a>`).join("")
    : `<a class="journal-toc-link" href="#article-body" data-heading-id="article-body">Article overview</a>`;
  const related = articles
    .filter((candidate) => candidate.slug !== article.slug)
    .slice(0, 3);
  const relatedHtml = related.length
    ? related.map((candidate) => {
        const type = candidate.tags?.[0] || "Engineering";
        return `<a class="journal-continue-card" href="/journal/${encodeURIComponent(candidate.slug)}/">
          <span>${escapeHtml(type)}</span>
          <h3>${escapeHtml(candidate.title)}</h3>
          <small>${escapeHtml(candidate.tags?.includes("Project Notes") ? "Browse projects" : "Read essay")} <i aria-hidden="true">↗</i></small>
        </a>`;
      }).join("")
    : `<a class="journal-continue-card" href="/journal/">
        <span>Journal archive</span>
        <h3>Explore engineering notes and project stories</h3>
        <small>View journal <i aria-hidden="true">↗</i></small>
      </a>`;
  const head = baseHead({
    title: `${article.title} — Engineering Journal`,
    description: article.excerpt,
    canonical: article.canonical,
    socialType: "article",
    article,
  });
  const body = `<div class="journal-reading-progress" aria-hidden="true"><span id="journal-reading-progress"></span></div>
    <main id="main" class="journal-main journal-article-main">
      <article class="journal-article">
        <header class="journal-article-masthead page-wrap">
          <div class="journal-article-topline">
            <nav class="journal-breadcrumb" aria-label="Breadcrumb">
              <a href="/journal/">Journal</a>
              <span aria-hidden="true">/</span>
              <span>${escapeHtml(category)}</span>
            </nav>
            <div class="journal-article-tools" aria-label="Article tools">
              <button class="journal-copy-button" type="button" data-copy-link>Copy essay link</button>
              <a class="journal-index-button" href="/journal/">All essays</a>
            </div>
          </div>
          <div class="journal-article-heading">
            <h1>${escapeHtml(article.title)}</h1>
            <p>${escapeHtml(article.excerpt)}</p>
          </div>
          <dl class="journal-article-ledger">
            <div><dt>Author</dt><dd>Adebayo Abdullahi</dd></div>
            <div><dt>Published</dt><dd><time datetime="${article.publishedAt}">${formatDate(article.publishedAt)}</time></dd></div>
            <div><dt>Reading time</dt><dd>${readTime} min read</dd></div>
            <div><dt>Scope</dt><dd>${escapeHtml(category)}</dd></div>
          </dl>
        </header>
        <div class="journal-article-grid page-wrap">
          <aside class="journal-article-sidebar" aria-label="Article contents">
            <div class="journal-toc">
              <h2>Contents</h2>
              <nav aria-label="Table of contents">${tocHtml}</nav>
            </div>
            <div class="journal-sidebar-author">
              <h2>Journal archive</h2>
              <p>Browse independent essays or pick a project above.</p>
              <a href="/journal/">Browse all essays</a>
            </div>
          </aside>
          <div class="journal-article-body" id="article-body">
            ${article.coverImage ? `<figure class="journal-cover"><img src="${escapeAttribute(article.coverImage)}" alt="${escapeAttribute(article.coverAlt)}" loading="eager" decoding="async"></figure>` : ""}
            <div class="journal-content">${bodyHtml}</div>
            <div class="journal-author-card">
              ${article.coverImage ? `<img src="${escapeAttribute(article.coverImage)}" alt="" loading="lazy" aria-hidden="true">` : `<span class="journal-author-monogram" aria-hidden="true">AA</span>`}
              <div>
                <strong>Adebayo Abdullahi</strong>
                <span>Software Engineer building backend systems and practical product interfaces</span>
              </div>
              <a href="/journal/">All essays</a>
            </div>
          </div>
        </div>
        <section class="journal-continue page-wrap" aria-labelledby="continue-reading-title">
          <div class="journal-continue-heading">
            <h2 id="continue-reading-title">Continue Reading</h2>
            <a href="/journal/">View full journal archive</a>
          </div>
          <div class="journal-continue-grid">${relatedHtml}</div>
        </section>
      </article>
    </main>`;
  return documentTemplate({ head, body });
}

function notFoundTemplate() {
  const head = baseHead({
    title: "Article Not Found — Engineering Journal",
    description: "The requested Engineering Journal article could not be found.",
    canonical: `${DOMAIN}/journal/`,
  });
  const body = `<main id="main" class="journal-main page-wrap">
      <section class="journal-empty journal-not-found">
        <p class="eyebrow">404</p>
        <h1>Article not found</h1>
        <p>The requested journal article does not exist or is not published.</p>
        <a class="button button-dark" href="/journal/">Back to the journal</a>
      </section>
    </main>`;
  return documentTemplate({ head, body });
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function rssTemplate(articles) {
  const items = articles.map((article) => {
    const url = `${DOMAIN}/journal/${article.slug}/`;
    const pubDate = new Date(`${article.publishedAt}T00:00:00Z`).toUTCString();
    return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(article.excerpt)}</description>
    </item>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Engineering Journal</title>
    <link>${DOMAIN}/journal/</link>
    <description>Notes on building, understanding and documenting software engineering work.</description>
    <language>en-ng</language>
${items}
  </channel>
</rss>
`;
}

function sitemapTemplate(articles) {
  const urls = [
    { loc: `${DOMAIN}/`, priority: "1.0", changefreq: "monthly", lastmod: "2026-11-13" },
    { loc: `${DOMAIN}/projects/viara`, priority: "0.7", changefreq: "monthly" },
    { loc: `${DOMAIN}/projects/dwellsafe`, priority: "0.7", changefreq: "monthly" },
    { loc: `${DOMAIN}/projects/opon-imo-okoh`, priority: "0.7", changefreq: "monthly" },
    { loc: `${DOMAIN}/journal/`, priority: "0.8", changefreq: "weekly" },
    ...articles.map((article) => ({
      loc: `${DOMAIN}/journal/${article.slug}/`,
      priority: "0.7",
      changefreq: "monthly",
      lastmod: article.updatedAt,
    })),
  ];
  const entries = urls.map((url) => `  <url>
    <loc>${escapeXml(url.loc)}</loc>${url.lastmod ? `\n    <lastmod>${url.lastmod}</lastmod>` : ""}
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

export async function generateJournal() {
  const articles = loadJournalArticles();
  const articlePages = [];
  for (const article of articles) {
    articlePages.push({ article, html: await articleTemplate(article, articles) });
  }
  return {
    articles,
    indexHtml: indexTemplate(articles),
    articlePages,
    notFoundHtml: notFoundTemplate(),
    feedXml: rssTemplate(articles),
    sitemapXml: sitemapTemplate(articles),
  };
}

export async function getJournalPreview(url) {
  const pathname = (url || "/").split("?")[0];
  const generated = await generateJournal();
  if (pathname === "/journal/__not_found__") {
    return { path: pathname, html: generated.notFoundHtml };
  }
  if (pathname === "/journal" || pathname === "/journal/") {
    return { path: "/journal/", html: generated.indexHtml };
  }
  const match = pathname.match(/^\/journal\/([^/]+)\/?$/);
  if (match) {
    const slug = decodeURIComponent(match[1]);
    const page = generated.articlePages.find(({ article }) => article.slug === slug);
    if (page) return { path: pathname, html: page.html };
  }
  return { path: pathname, html: null };
}

export async function buildJournal(outDir = "dist") {
  const generated = await generateJournal();
  const output = path.resolve(process.cwd(), outDir);
  fs.mkdirSync(path.join(output, "journal"), { recursive: true });
  fs.writeFileSync(path.join(output, "journal", "index.html"), generated.indexHtml, "utf8");
  fs.mkdirSync(path.join(output, "journal"), { recursive: true });
  fs.writeFileSync(path.join(output, "journal", "404.html"), generated.notFoundHtml, "utf8");
  for (const { article, html } of generated.articlePages) {
    const articleDirectory = path.join(output, "journal", article.slug);
    fs.mkdirSync(articleDirectory, { recursive: true });
    fs.writeFileSync(path.join(articleDirectory, "index.html"), html, "utf8");
  }
  fs.writeFileSync(path.join(output, "feed.xml"), generated.feedXml, "utf8");
  fs.writeFileSync(path.join(output, "sitemap.xml"), generated.sitemapXml, "utf8");
  console.log(`Engineering Journal: generated ${generated.articlePages.length} published article route${generated.articlePages.length === 1 ? "" : "s"}.`);
  return generated;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(process.cwd(), "scripts", "build-journal.mjs")) {
  buildJournal(process.argv[2] || "dist").catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
