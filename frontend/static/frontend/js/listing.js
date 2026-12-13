import { apiRequest, apiRequestNext } from "./api.js";
import {
  pageData,
  escapeHtml,
  storyCategorySlug,
  emptyState,
  skeletonCards,
} from "./utils.js";
import { listingCard } from "./stories.js";

const $ = (selector) => document.querySelector(selector);
const page = document.body.dataset.page;
const slug = document.body.dataset.category || "";
const query = new URLSearchParams(location.search).get("q")?.trim() || "";
let allStories = [];
let next = null;
let visible = 12;
let title = "Yangiliklar";
let categoryKind = "category";

function filteredStories() {
  if (page === "search") return allStories;
  if (categoryKind === "featured")
    return allStories.filter((story) => story.is_featured);
  if (categoryKind === "latest") return allStories;
  return allStories.filter((story) => storyCategorySlug(story) === slug);
}

function render() {
  const items = filteredStories();
  const shown = items.slice(0, visible);
  $("#listing-title").textContent = title;
  $("#listing-summary").textContent = query
    ? items.length + " ta natija ko‘rsatildi"
    : items.length + " ta maqola";
  $("#listing-grid").innerHTML = shown.length
    ? shown.map((story) => listingCard(story)).join("")
    : query
      ? emptyState(
          "Bu so‘rov bo‘yicha maqola topilmadi. Boshqa so‘z bilan qidirib ko‘ring.",
        )
      : emptyState("Bu bo‘limda hozircha maqola topilmadi.");
  const button = $("#listing-more");
  if (button) {
    button.hidden = shown.length >= items.length && !next;
    button.disabled = false;
    button.textContent =
      next && shown.length >= items.length
        ? "Yana maqolalar"
        : "Ko‘proq ko‘rsatish";
  }
}

function showError(error) {
  console.warn("Listing could not be loaded", error);
  $("#listing-grid").innerHTML =
    '<div class="retry-panel" role="alert"><p>Yangiliklarni yuklab bo‘lmadi. Iltimos, qayta urinib ko‘ring.</p><button class="retry-button" type="button">Qayta urinish</button></div>';
  $("#listing-grid .retry-button")?.addEventListener(
    "click",
    () => location.reload(),
    { once: true },
  );
  $("#listing-more").hidden = true;
}

async function initialLoad() {
  $("#listing-grid").innerHTML = skeletonCards(6);
  if (page === "search") {
    title = query ? "“" + query + "” bo‘yicha qidiruv" : "Barcha maqolalar";
    document.title = title + " — Kun gazetasi";
    const payload = query
      ? await apiRequest("/search/?search=" + encodeURIComponent(query))
      : await (window.newsFeedPromise || apiRequest("/home/"));
    const result = pageData(payload);
    allStories = result.results;
    next = result.next;
    if (result.count != null)
      $("#listing-summary").textContent = result.count + " ta maqola topildi";
    return;
  }
  const titles = new Map([
    ["featured", "Tanlanganlar"],
    ["latest", "So‘nggi yangiliklar"],
  ]);
  const feed = pageData(await (window.newsFeedPromise || apiRequest("/home/")));
  allStories = feed.results;
  next = feed.next;
  const category = allStories.find(
    (story) => storyCategorySlug(story) === slug,
  )?.category;
  categoryKind =
    slug === "featured"
      ? "featured"
      : slug === "latest"
        ? "latest"
        : "category";
  title = titles.get(slug) || category?.name || "Yangiliklar bo‘limi";
  document.title = title + " — Kun gazetasi";
}

async function loadMore() {
  const button = $("#listing-more");
  button.disabled = true;
  try {
    let items = filteredStories();
    while (items.length <= visible && next) {
      const result = pageData(await apiRequestNext(next));
      const known = new Set(
        allStories.map((story) => String(story.slug || story.id)),
      );
      allStories.push(
        ...result.results.filter(
          (story) => !known.has(String(story.slug || story.id)),
        ),
      );
      next = result.next;
      items = filteredStories();
    }
    visible += 12;
    render();
  } catch (error) {
    console.warn("Could not load another page", error);
    button.disabled = false;
    button.textContent = "Yuklab bo‘lmadi — qayta urinib ko‘ring";
  }
}

$("#listing-more")?.addEventListener("click", loadMore);
initialLoad().then(render).catch(showError);
