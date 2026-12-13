import { apiRequest } from "./api.js";
import { safeUrl } from "./utils.js";

const allowedPositions = new Set(["top", "sidebar", "in_feed"]);
const demoAds = [
  {
    id: "demo-top",
    title: "Brendingiz shu yerda",
    text: "Yuqori banner joylashuvining namunasi.",
    position: "top",
    url: "/#contact",
    is_active: true,
    demo: true,
  },
  {
    id: "demo-sidebar",
    title: "Mahalliy brendlar uchun",
    text: "Yon paneldagi reklama joyining namunasi.",
    position: "sidebar",
    url: "/#contact",
    is_active: true,
    demo: true,
  },
  {
    id: "demo-in-feed",
    title: "Maqolalar orasidagi reklama",
    text: "In-feed reklama joylashuvining namunasi.",
    position: "in_feed",
    url: "/#contact",
    is_active: true,
    demo: true,
  },
];

function extractAds(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
}

function createAd(ad, placement) {
  const href = safeUrl(ad.url);
  if (!href) return null;

  const title = String(ad.title || "Hamkor taklifi");
  const text = String(ad.text || "");
  const imageUrl = safeUrl(ad.image);
  const link = document.createElement("a");
  link.className =
    "advertisement advertisement-" +
    placement +
    (imageUrl ? " has-image" : "") +
    (ad.demo ? " is-demo" : "");
  link.href = href;
  link.setAttribute("aria-label", "Reklama: " + title);

  const label = document.createElement("span");
  label.className = "advertisement-label";
  label.textContent = ad.demo ? "Demo reklama" : "Reklama";

  const content = document.createElement("span");
  content.className = "advertisement-content";
  content.append(label);

  const heading = document.createElement("strong");
  heading.className = "advertisement-title";
  heading.textContent = title;
  content.append(heading);

  if (text) {
    const description = document.createElement("span");
    description.className = "advertisement-text";
    description.textContent = text;
    content.append(description);
  }

  if (imageUrl) {
    const image = document.createElement("img");
    image.className = "advertisement-image";
    image.src = imageUrl;
    image.alt = title;
    image.width = 640;
    image.height = 360;
    image.loading = "lazy";
    image.decoding = "async";
    link.append(image);
  }

  link.append(content);
  return link;
}

function renderSlot(position, ads) {
  const slot = document.querySelector('[data-ad-slot="' + position + '"]');
  if (!slot) return;
  const cards = ads
    .filter((ad) => ad.position === position)
    .map((ad) => createAd(ad, position))
    .filter(Boolean);
  slot.replaceChildren(...cards);
  slot.hidden = cards.length === 0;
}

export function insertInFeedAds(ads) {
  const stories = [
    ...document.querySelectorAll(
      "#category-sections .story-row, #latest-list .story-row",
    ),
  ];
  const inFeedAds = ads.filter((ad) => ad.position === "in_feed");
  if (!stories.length || !inFeedAds.length) return;

  const placements = new Map();
  inFeedAds.forEach((ad, index) => {
    const storyIndex = Math.min((index + 1) * 3 - 1, stories.length - 1);
    const cards = placements.get(storyIndex) || [];
    const card = createAd(ad, "in-feed");
    if (card) cards.push(card);
    placements.set(storyIndex, cards);
  });

  placements.forEach((cards, storyIndex) => {
    if (cards.length) stories[storyIndex].after(...cards);
  });
}

function renderAds(ads) {
  renderSlot("top", ads);
  renderSlot("sidebar", ads);
  return ads;
}

function fillEmptyPlacements(ads) {
  const withDemos = [...ads];
  allowedPositions.forEach((position) => {
    if (!ads.some((ad) => ad.position === position)) {
      const demo = demoAds.find((ad) => ad.position === position);
      if (demo) withDemos.push(demo);
    }
  });
  return withDemos;
}

export const advertisementsPromise = apiRequest("/ad/")
  .then((payload) =>
    extractAds(payload).filter(
      (ad) =>
        ad?.is_active === true &&
        allowedPositions.has(ad.position) &&
        safeUrl(ad.url),
    ),
  )
  .then((ads) => {
    return renderAds(fillEmptyPlacements(ads));
  })
  .catch((error) => {
    console.warn("Advertisements could not be loaded", error);
    return renderAds(demoAds);
  });
