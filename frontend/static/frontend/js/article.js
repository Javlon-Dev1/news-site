import { apiRequest, apiRequestNext } from "./api.js";
import { mountComments } from "./comments.js";
import { getTokens } from "./tokens.js";
import { loginLink } from "./auth.js";
import {
  escapeHtml,
  pageData,
  safeUrl,
  storyAuthor,
  storyCategory,
  storyExcerpt,
  storyUrl,
} from "./utils.js";
import { storyCard, storyByline } from "./stories.js";

const $ = (selector) => document.querySelector(selector);
const page = $("#article-page");

function markArticleView(story) {
  const key = "kun-gazetasi-viewed-" + story.slug;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {}
  fetch("/api/news/" + encodeURIComponent(story.slug) + "/view/", {
    method: "POST",
    headers: { Accept: "application/json" },
    keepalive: true,
  }).catch(() => {});
}

function setMeta(story, canonical) {
  const title = story.meta_title || story.title || "Maqola";
  const description = String(
    story.meta_description || story.short_description || "",
  )
    .replace(/<[^>]*>/g, "")
    .trim()
    .slice(0, 300);
  document.title = title + " — Kun gazetasi";
  const values = {
    "article-meta-description": description,
    "article-og-title": title,
    "article-og-description": description,
    "article-og-image": safeUrl(story.image),
    "article-og-url": canonical,
    "article-twitter-title": title,
    "article-twitter-description": description,
    "article-published-time": story.published_at || story.created_at || "",
    "article-author": storyAuthor(story),
    "article-section": storyCategory(story),
  };
  Object.entries(values).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.content = value;
  });
  const canonicalLink = $("#article-canonical");
  if (canonicalLink) canonicalLink.href = canonical;
  const schema = $("#article-jsonld");
  if (schema) {
    schema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: title,
      description,
      image: safeUrl(story.image) || undefined,
      datePublished: story.published_at || story.created_at || undefined,
      author: { "@type": "Person", name: storyAuthor(story) },
      publisher: { "@type": "Organization", name: "Kun gazetasi" },
      mainEntityOfPage: canonical,
    });
  }
}

function renderArticle(story, relatedStories) {
  if (!story) throw new Error("Maqola topilmadi.");
  const canonical = new URL(storyUrl(story), location.origin).href;
  setMeta(story, canonical);
  const body = String(story.body || story.short_description || "")
    .split(/\n\s*\n/)
    .map((part) => "<p>" + escapeHtml(part).replace(/\n/g, "<br>") + "</p>")
    .join("");
  const tags = Array.isArray(story.tag)
    ? story.tag.filter((tag) => tag && (tag.name || tag.slug))
    : [];
  const related = relatedStories
    .filter(
      (item) =>
        item.slug !== story.slug &&
        item.category?.slug === story.category?.slug,
    )
    .slice(0, 3);
  const image = safeUrl(story.image);
  page.innerHTML =
    '<a class="article-back" href="/">← Bosh sahifaga qaytish</a>' +
    '<div class="article-byline">' +
    storyByline(story) +
    "</div><h1>" +
    escapeHtml(story.title || "Maqola") +
    '</h1><p class="article-deck">' +
    storyExcerpt(story, 300) +
    '</p><div class="article-hero image-frame">' +
    (image
      ? '<img src="' +
        escapeHtml(image) +
        '" alt="' +
        escapeHtml(story.title || "") +
        '" fetchpriority="high" decoding="async">'
      : "") +
    '</div><article class="article-body">' +
    body +
    "</article>" +
    (tags.length
      ? '<div class="article-tags" aria-label="Maqola teglari"><span class="eyebrow">TEGLAR</span>' +
        tags
          .map(
            (tag) =>
              '<span class="tag-chip">' +
              escapeHtml(tag.name || tag.slug) +
              "</span>",
          )
          .join("") +
        "</div>"
      : "") +
    '<div class="article-actions" role="group" aria-label="Maqola amallari">' +
    '<button class="article-action-button save-article-button" type="button" aria-pressed="false"><span aria-hidden="true">▣</span>Saqlash</button>' +
    '<button class="article-action-button share-toggle" type="button" aria-expanded="false" aria-controls="article-share-panel"><span aria-hidden="true">↗</span>Ulashish</button>' +
    '<button class="article-action-button comment-toggle" type="button" aria-expanded="false" aria-controls="comment-form-slot"><span aria-hidden="true">✎</span>Izoh yozish</button>' +
    '</div><p class="save-article-status" role="status" aria-live="polite"></p>' +
    '<div class="article-action-panel share-panel" id="article-share-panel" hidden><span class="eyebrow">ULASHISH</span><div class="share-links">' +
    '<a class="share-link" href="https://t.me/share/url?url=' +
    encodeURIComponent(canonical) +
    "&text=" +
    encodeURIComponent(story.title || "") +
    '" target="_blank" rel="noopener noreferrer">Telegram</a>' +
    '<a class="share-link" href="https://wa.me/?text=' +
    encodeURIComponent((story.title || "") + " " + canonical) +
    '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' +
    '<a class="share-link" href="https://www.facebook.com/sharer/sharer.php?u=' +
    encodeURIComponent(canonical) +
    '" target="_blank" rel="noopener noreferrer">Facebook</a>' +
    '<a class="share-link" href="https://twitter.com/intent/tweet?text=' +
    encodeURIComponent(story.title || "") +
    "&url=" +
    encodeURIComponent(canonical) +
    '" target="_blank" rel="noopener noreferrer">X</a>' +
    '<button class="share-link native-share" type="button" hidden>Ulashish</button></div></div>' +
    (related.length
      ? '<section class="related-stories" aria-labelledby="related-title"><div class="section-heading"><h2 id="related-title">O‘xshash maqolalar</h2></div>' +
        '<div class="related-grid">' +
        related.map((item) => storyCard(item)).join("") +
        "</div></section>"
      : "");
  page.setAttribute("aria-busy", "false");

  const saveButton = $(".save-article-button", page);
  const saveStatus = $(".save-article-status", page);
  let savedArticleId = null;
  function setSavedState(isSaved) {
    saveButton.innerHTML =
      '<span aria-hidden="true">▣</span>' +
      (isSaved ? "Olib tashlash" : "Saqlash");
    saveButton.classList.toggle("is-saved", isSaved);
    saveButton.setAttribute("aria-pressed", String(isSaved));
  }
  const shareToggle = $(".share-toggle", page);
  const sharePanel = $("#article-share-panel", page);
  const commentToggle = $(".comment-toggle", page);
  shareToggle.addEventListener("click", () => {
    sharePanel.hidden = !sharePanel.hidden;
    shareToggle.setAttribute("aria-expanded", String(!sharePanel.hidden));
  });
  commentToggle.addEventListener("click", () => {
    const slot = $("#comment-form-slot");
    const section = $("#comments-section");
    if (!slot || !section) return;
    section.hidden = false;
    slot.hidden = !slot.hidden;
    commentToggle.setAttribute("aria-expanded", String(!slot.hidden));
    section.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!slot.hidden) {
      requestAnimationFrame(() => slot.querySelector("textarea, a")?.focus());
    }
  });
  async function checkSaved() {
    if (!getTokens().access) return;
    try {
      const payload = await apiRequest("/save-articles/");
      const saved = Array.isArray(payload) ? payload : payload.results || [];
      const savedItem = saved.find(
        (item) => String(item.article?.id) === String(story.id),
      );
      if (savedItem) {
        savedArticleId = savedItem.id;
        setSavedState(true);
        saveStatus.textContent = "Bu maqola profilingizda saqlangan.";
      }
    } catch {}
  }
  saveButton.addEventListener("click", async () => {
    if (!getTokens().access) {
      saveStatus.innerHTML =
        'Saqlash uchun <a href="' +
        escapeHtml(loginLink()) +
        '">hisobingizga kiring</a>.';
      return;
    }
    saveButton.disabled = true;
    const removing = savedArticleId != null;
    saveStatus.textContent = removing ? "Olib tashlanmoqda…" : "Saqlanmoqda…";
    try {
      if (removing) {
        await apiRequest(
          "/save-article/" + encodeURIComponent(savedArticleId) + "/view/",
          { method: "DELETE" },
        );
        savedArticleId = null;
        setSavedState(false);
        saveStatus.textContent = "Maqola saqlanganlardan olib tashlandi.";
      } else {
        const saved = await apiRequest(
          "/save-article/" + encodeURIComponent(story.id) + "/view/",
          { method: "POST" },
        );
        savedArticleId = saved?.id ?? null;
        setSavedState(true);
        saveStatus.textContent = "Maqola profilingizga saqlandi.";
      }
    } catch (error) {
      saveStatus.textContent = error.message;
    } finally {
      saveButton.disabled = false;
    }
  });
  const nativeShare = $(".native-share", page);
  if (navigator.share && nativeShare) {
    nativeShare.hidden = false;
    nativeShare.addEventListener("click", () =>
      navigator
        .share({
          title: story.title,
          text: story.short_description || "",
          url: canonical,
        })
        .catch(() => {}),
    );
  }
  checkSaved();
  markArticleView(story);
  mountComments(story);
}

function showError(error) {
  console.warn("Article could not be loaded", error);
  const message =
    error.message === "Maqola topilmadi."
      ? "Bu maqolani topa olmadik. Havola eskirgan bo‘lishi mumkin."
      : "Maqolani yuklab bo‘lmadi. Qayta urinib ko‘ring.";
  page.innerHTML =
    '<a class="article-back" href="/">← Bosh sahifaga qaytish</a><div class="retry-panel" role="alert"><p>' +
    escapeHtml(message) +
    '</p><button class="retry-button" type="button">Qayta urinish</button></div>';
  page
    .querySelector("button")
    ?.addEventListener("click", () => location.reload(), { once: true });
  document.title = "Maqola — Kun gazetasi";
}

async function loadArticle() {
  let feed = pageData(await (window.newsFeedPromise || apiRequest("/home/")));
  const slug = document.body.dataset.slug || "";
  let story = feed.results.find((item) => String(item.slug) === slug);
  const accumulated = [...feed.results];
  while (!story && feed.next) {
    feed = pageData(await apiRequestNext(feed.next));
    accumulated.push(...feed.results);
    story = feed.results.find((item) => String(item.slug) === slug);
  }
  renderArticle(story, accumulated);
}

loadArticle().catch(showError);
