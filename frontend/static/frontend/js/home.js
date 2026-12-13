import {
  escapeHtml,
  pageData,
  storyExcerpt,
  storyImage,
  storyMeta,
  storyUrl,
  emptyState,
} from "./utils.js";
import { storyRow } from "./stories.js";
import { advertisementsPromise, insertInFeedAds } from "./ads.js";

const $ = (selector) => document.querySelector(selector);
const seen = new Set();

function takeUnique(items, count) {
  const selected = [];
  for (const item of items) {
    const key = String(item.slug || item.id);
    if (seen.has(key)) continue;
    seen.add(key);
    selected.push(item);
    if (selected.length === count) break;
  }
  return selected;
}

function showHomeError(error) {
  console.warn("Homepage rendering failed", error);
  const lead = $(".lead-grid");
  if (lead)
    lead.innerHTML =
      '<div class="retry-panel" role="alert"><p>Yangiliklarni yuklab bo‘lmadi. Internetga ulanishingizni tekshiring.</p><button class="retry-button" type="button">Qayta urinish</button></div>';
  $(".retry-button")?.addEventListener("click", () => location.reload(), {
    once: true,
  });
}

function renderHome(feed) {
  const stories = feed.results;
  const leadGrid = $(".lead-grid");
  if (!stories.length) {
    if (leadGrid) leadGrid.hidden = true;
    $("#home-content").hidden = true;
    $("#home-empty").hidden = false;
    $("#home-empty").textContent = "Hozircha e’lon qilingan yangiliklar yo‘q.";
    return;
  }
  const lead = stories[0];
  seen.add(String(lead.slug || lead.id));
  leadGrid.hidden = false;
  leadGrid.setAttribute("aria-busy", "false");
  $("#home-content").hidden = false;
  $("#home-empty").hidden = true;
  $("#lead-copy").innerHTML =
    '<span class="eyebrow">' +
    escapeHtml(lead.category?.name || "Yangiliklar") +
    " · ASOSIY MAVZU</span><h1>" +
    escapeHtml(lead.title || "Yangilik") +
    "</h1><p>" +
    storyExcerpt(lead, 240) +
    "</p>" +
    storyMeta(lead);
  const leadImage = $("#lead-image");
  leadImage.href = storyUrl(lead);
  leadImage.removeAttribute("aria-hidden");
  leadImage.removeAttribute("tabindex");
  leadImage.setAttribute(
    "aria-label",
    "Maqolani o‘qish: " + (lead.title || "Yangilik"),
  );
  leadImage.innerHTML = storyImage(lead);

  const sideStories = takeUnique(stories.slice(1), 2);
  $("#lead-side").innerHTML = sideStories
    .map(
      (story) =>
        '<a class="side-story" href="' +
        escapeHtml(storyUrl(story)) +
        '">' +
        storyImage(story) +
        "<h3>" +
        escapeHtml(story.title || "Maqola") +
        "</h3><p>" +
        storyExcerpt(story, 105) +
        "</p>" +
        storyMeta(story) +
        "</a>",
    )
    .join("");

  const featured = takeUnique(
    stories.filter((story) => story.is_featured),
    4,
  );
  const featuredSection = $("#featured-section");
  featuredSection.hidden = !featured.length;
  $("#featured-grid").innerHTML = featured
    .map((story) => {
      return (
        '<a class="story-card" href="' +
        escapeHtml(storyUrl(story)) +
        '">' +
        storyImage(story) +
        '<div class="story-copy"><h3>' +
        escapeHtml(story.title || "Maqola") +
        "</h3><p>" +
        storyExcerpt(story) +
        "</p>" +
        storyMeta(story) +
        "</div></a>"
      );
    })
    .join("");

  const groups = new Map();
  stories.forEach((story) => {
    const slug = story.category?.slug;
    const name = story.category?.name;
    if (!slug || !name) return;
    if (!groups.has(slug)) groups.set(slug, { slug, name, items: [] });
    groups.get(slug).items.push(story);
  });
  const sections = $("#category-sections");
  sections.innerHTML = [...groups.values()]
    .map((group) => {
      const items = takeUnique(group.items, 4);
      if (!items.length) return "";
      return (
        '<section class="section-block category-section"><div class="section-heading"><h2>' +
        escapeHtml(group.name) +
        '</h2><a href="/category/' +
        encodeURIComponent(group.slug) +
        '/">Barchasini ko‘rish <span>→</span></a></div><div class="category-section-grid">' +
        items.map((story) => storyRow(story)).join("") +
        "</div></section>"
      );
    })
    .join("");

  const latest = takeUnique(stories, 8);
  $("#latest-section").hidden = !latest.length;
  $("#latest-list").innerHTML = latest.map((story) => storyRow(story)).join("");
  advertisementsPromise.then(insertInFeedAds);
  const popular = takeUnique(
    [...stories].sort(
      (a, b) => Number(b.view_count || 0) - Number(a.view_count || 0),
    ),
    5,
  );
  $("#popular-section").hidden = !popular.length;
  $("#popular-list").innerHTML = popular
    .map(
      (story) =>
        '<li><a href="' +
        escapeHtml(storyUrl(story)) +
        '">' +
        escapeHtml(story.title || "Maqola") +
        "</a></li>",
    )
    .join("");

  const authors = new Map();
  stories.forEach((story) => {
    const name =
      story.author?.full_name || story.author?.username || "Tahririyat";
    authors.set(name, (authors.get(name) || 0) + 1);
  });
  $("#author-list").innerHTML = [...authors]
    .slice(0, 4)
    .map(
      ([name, count]) =>
        '<div class="author-card"><span class="author-avatar" aria-hidden="true">' +
        escapeHtml(name.slice(0, 1).toLocaleUpperCase("uz-UZ")) +
        "</span><div><strong>" +
        escapeHtml(name) +
        "</strong><span>" +
        count +
        " ta maqola</span></div></div>",
    )
    .join("");
}

window.newsFeedPromise
  ?.then((feed) => renderHome(pageData(feed)))
  .catch(showHomeError);
