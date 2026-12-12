import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export const DOMAIN = "https://adebayoabdullahi.pxxlspace.cv";

function walk(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return entry.isFile() && entry.name.endsWith(".mdx") ? [fullPath] : [];
  });
}

function fail(file, message) {
  throw new Error(`Invalid journal article "${path.relative(process.cwd(), file)}": ${message}`);
}

function normalizeDate(value) {
  if (value instanceof Date && !Number.isNaN(value.valueOf())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value ? value : null;
}

function isValidDate(value) {
  return normalizeDate(value) !== null;
}

function isUrlSafeSlug(value) {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export function loadJournalArticles(rootDirectory = path.join(process.cwd(), "content", "journal")) {
  const articles = [];
  const slugs = new Map();

  for (const file of walk(rootDirectory)) {
    let parsed;
    try {
      parsed = matter(fs.readFileSync(file, "utf8"));
    } catch (error) {
      fail(file, `could not parse frontmatter (${error.message})`);
    }

    const data = parsed.data || {};
    if (!isUrlSafeSlug(data.slug)) fail(file, "slug must be lowercase, URL-safe and use hyphen-separated words");
    if (slugs.has(data.slug)) {
      fail(file, `slug "${data.slug}" duplicates ${path.relative(process.cwd(), slugs.get(data.slug))}`);
    }
    slugs.set(data.slug, file);

    if (typeof data.title !== "string" || !data.title.trim()) fail(file, "title must be a non-empty string");
    if (typeof data.excerpt !== "string" || !data.excerpt.trim()) fail(file, "excerpt must be a non-empty string");
    const publishedAt = normalizeDate(data.publishedAt);
    const updatedAt = data.updatedAt === undefined ? publishedAt : normalizeDate(data.updatedAt);
    if (!publishedAt) fail(file, "publishedAt must be a valid YYYY-MM-DD date");
    if (typeof data.draft !== "boolean") fail(file, "draft must be a boolean");
    if (data.updatedAt !== undefined && !updatedAt) {
      fail(file, "updatedAt must be a valid YYYY-MM-DD date");
    }
    if (data.tags !== undefined && (!Array.isArray(data.tags) || data.tags.some((tag) => typeof tag !== "string" || !tag.trim()))) {
      fail(file, "tags must be an array of non-empty strings");
    }
    if (data.coverImage !== undefined && data.coverImage !== "" && (typeof data.coverImage !== "string" || !/^\/images\/journal\/[^?#]+$/.test(data.coverImage))) {
      fail(file, 'coverImage must be an absolute /images/journal/ path');
    }
    if (data.coverAlt !== undefined && typeof data.coverAlt !== "string") {
      fail(file, "coverAlt must be a string");
    }
    if (data.canonical !== undefined && typeof data.canonical !== "string") {
      fail(file, "canonical must be a string");
    }
    if (data.featured !== undefined && typeof data.featured !== "boolean") {
      fail(file, "featured must be a boolean");
    }
    if (data.canonical && !/^https:\/\/[^/]/.test(data.canonical)) {
      fail(file, "canonical must be an absolute HTTPS URL");
    }

    articles.push({
      file,
      content: parsed.content,
      title: data.title.trim(),
      slug: data.slug,
      excerpt: data.excerpt.trim(),
      publishedAt,
      updatedAt: updatedAt || publishedAt,
      draft: data.draft,
      tags: Array.isArray(data.tags) ? data.tags : [],
      featured: data.featured === true,
      coverImage: data.coverImage || "",
      coverAlt: data.coverAlt || "",
      canonical: data.canonical || `${DOMAIN}/journal/${data.slug}/`,
    });
  }

  return articles
    .filter((article) => !article.draft)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug));
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(process.cwd(), "scripts", "validate-journal.mjs")) {
  const articles = loadJournalArticles();
  console.log(`Validated ${articles.length} published journal article${articles.length === 1 ? "" : "s"}.`);
}
