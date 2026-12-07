import {
  escapeHtml,
  formatNumber,
  safeDate,
  storyAuthor,
  storyCategory,
  storyExcerpt,
  storyImage,
  storyMeta,
  storyCard as cardMarkup,
  storyUrl,
} from "./utils.js";

export const storyCard = cardMarkup;

export function storyRow(story, extraClass = "") {
  return (
    '<a class="story-row ' +
    extraClass +
    '" href="' +
    escapeHtml(storyUrl(story)) +
    '">' +
    "<div><h3>" +
    escapeHtml(story.title || "Maqola") +
    "</h3><p>" +
    storyExcerpt(story, 100) +
    "</p>" +
    storyMeta(story) +
    "</div>" +
    storyImage(story) +
    "</a>"
  );
}

export function listingCard(story) {
  return (
    '<a class="listing-card" href="' +
    escapeHtml(storyUrl(story)) +
    '">' +
    storyImage(story) +
    storyMeta(story) +
    "<h2>" +
    escapeHtml(story.title || "Maqola") +
    "</h2><p>" +
    storyExcerpt(story, 180) +
    "</p></a>"
  );
}

export function storyByline(story) {
  const date = safeDate(story.published_at || story.created_at);
  return (
    escapeHtml(storyCategory(story)) +
    " · " +
    escapeHtml(storyAuthor(story)) +
    (date ? " · " + escapeHtml(date) : "") +
    " · ◉ " +
    formatNumber(story.view_count) +
    " ko‘rish"
  );
}
