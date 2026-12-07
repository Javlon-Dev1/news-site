import { apiRequest } from "./api.js";
import { startAuthSync } from "./auth.js";
import {
  pageData,
  safeDate,
  storyImage,
  storyUrl,
  escapeHtml,
} from "./utils.js";

const $ = (selector) => document.querySelector(selector);
const today = new Date();
const shortDate = safeDate(today, {
  weekday: "short",
  day: "numeric",
  month: "short",
});
const longDate = safeDate(today, {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
if ($("#today-short")) $("#today-short").textContent = shortDate;
if ($("#today-long")) $("#today-long").textContent = longDate;
if ($("#year")) $("#year").textContent = String(today.getFullYear());
startAuthSync();

const currentPath = location.pathname.replace(/\/+$/, "") || "/";
document.querySelectorAll(".main-nav .nav-link").forEach((link) => {
  const path = new URL(link.href).pathname.replace(/\/+$/, "") || "/";
  link.classList.toggle("active", path === currentPath);
});
const searchInput = $("#site-search-input");
if (searchInput && location.pathname === "/search/")
  searchInput.value = new URLSearchParams(location.search).get("q") || "";

const navigation = $("#site-navigation");
const menuToggle = $("#menu-toggle");
const mobile = window.matchMedia("(max-width: 650px)");
function setNavigation(open) {
  navigation?.classList.toggle("is-open", open);
  menuToggle?.setAttribute("aria-expanded", String(open));
  menuToggle?.setAttribute(
    "aria-label",
    open ? "Menyuni yopish" : "Menyuni ochish",
  );
}
if (mobile.matches) setNavigation(false);
menuToggle?.addEventListener("click", () =>
  setNavigation(!navigation.classList.contains("is-open")),
);
mobile.addEventListener("change", (event) => setNavigation(!event.matches));

function reportHomeError(retry) {
  const notice = $("#site-notice");
  if (!notice) return;
  notice.hidden = false;
  notice.innerHTML =
    '<span>Yangiliklarni yuklab bo‘lmadi.</span> <button type="button" class="retry-button">Qayta urinish</button>';
  notice
    .querySelector("button")
    .addEventListener("click", retry, { once: true });
}

window.newsFeedPromise = apiRequest("/home/").then(pageData);
window.newsFeedPromise
  .then((feed) => {
    if ($("#site-notice")) $("#site-notice").hidden = true;
    const nav = $("#category-nav-links");
    const categories = [
      ...new Map(
        feed.results
          .filter((story) => story.category?.slug && story.category?.name)
          .map((story) => [story.category.slug, story.category]),
      ).values(),
    ];
    if (nav)
      nav.innerHTML = categories
        .map(
          (item) =>
            '<a class="nav-link" href="/category/' +
            encodeURIComponent(item.slug) +
            '/">' +
            escapeHtml(item.name) +
            "</a>",
        )
        .join("");
    const ticker = $("#ticker-items");
    if (ticker)
      ticker.innerHTML = feed.results
        .slice(0, 4)
        .map(
          (story) =>
            '<a class="ticker-item" href="' +
            escapeHtml(storyUrl(story)) +
            '">' +
            storyImage(story) +
            "<span>" +
            escapeHtml(story.title || "Yangilik") +
            "</span></a>",
        )
        .join("");
  })
  .catch((error) => {
    console.warn("Homepage feed could not be loaded", error);
    reportHomeError(() => {
      window.newsFeedPromise = apiRequest("/home/").then(pageData);
      window.newsFeedPromise
        .then(() => location.reload())
        .catch(() => reportHomeError(() => location.reload()));
    });
  });
