export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [
  ...root.querySelectorAll(selector),
];

export function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}

export function safeUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(String(value), location.origin);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export function safeDate(
  value,
  options = { day: "numeric", month: "long", year: "numeric" },
) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("uz-UZ", options).format(parsed);
  } catch {
    return "";
  }
}

export function formatNumber(value) {
  const number = Number(value || 0);
  return Number.isFinite(number)
    ? new Intl.NumberFormat("uz-UZ").format(number)
    : "0";
}

export function pageData(payload) {
  if (Array.isArray(payload))
    return { results: payload, next: null, count: payload.length };
  return {
    results: Array.isArray(payload?.results) ? payload.results : [],
    next: payload?.next || null,
    count: Number.isFinite(Number(payload?.count))
      ? Number(payload.count)
      : null,
  };
}

export const storyUrl = (story) =>
  "/news/" + encodeURIComponent(story?.slug || "") + "/";
export const storyAuthor = (story) =>
  story?.author?.full_name || story?.author?.username || "Tahririyat";
export const storyCategory = (story) => story?.category?.name || "Yangiliklar";
export const storyCategorySlug = (story) => story?.category?.slug || "";

export function storyExcerpt(story, limit = 150) {
  const raw = String(story?.short_description || "")
    .replace(/<[^>]*>/g, "")
    .trim();
  return escapeHtml(
    raw.length > limit ? raw.slice(0, limit).trimEnd() + "…" : raw,
  );
}

export function storyImage(story, extraClass = "") {
  const image = safeUrl(story?.image);
  return (
    '<div class="thumb ' +
    escapeHtml(extraClass) +
    '">' +
    (image
      ? '<img src="' +
        escapeHtml(image) +
        '" alt="" loading="lazy" decoding="async">'
      : '<span class="thumb-placeholder" aria-hidden="true"></span>') +
    "</div>"
  );
}

export function storyMeta(story) {
  const date = safeDate(story?.published_at || story?.created_at);
  return (
    '<div class="story-meta"><b>' +
    escapeHtml(storyCategory(story)) +
    "</b> · " +
    escapeHtml(storyAuthor(story)) +
    (date ? " · " + escapeHtml(date) : "") +
    ' · <span class="view-count" aria-label="Ko‘rishlar soni">◉ ' +
    formatNumber(story?.view_count) +
    "</span></div>"
  );
}

export function storyCard(story, kind = "story-card") {
  return (
    '<a class="' +
    kind +
    '" href="' +
    escapeHtml(storyUrl(story)) +
    '">' +
    storyImage(story) +
    '<div class="story-copy"><h3>' +
    escapeHtml(story?.title || "Maqola") +
    "</h3><p>" +
    storyExcerpt(story) +
    "</p>" +
    storyMeta(story) +
    "</div></a>"
  );
}

export function emptyState(message) {
  return '<p class="empty-state">' + escapeHtml(message) + "</p>";
}

export function skeletonCards(count = 3) {
  return Array.from(
    { length: count },
    () =>
      '<div class="skeleton-card" aria-hidden="true"><span></span><i></i><i></i></div>',
  ).join("");
}
