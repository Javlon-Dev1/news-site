import { apiRequest } from "./api.js";
import { clearTokens, getTokens } from "./tokens.js";
import {
  saveAuthTokens,
  safeNextPath,
  signOut,
  updateAccountHeader,
} from "./auth.js";
import { $, escapeHtml, safeUrl, skeletonCards } from "./utils.js";

function setFormMessage(form, kind, message) {
  const box = form.querySelector(
    kind === "success" ? ".form-success" : ".form-error",
  );
  if (!box) return;
  box.textContent = message;
  box.hidden = false;
}

function formDataObject(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function initLogin() {
  const notice = sessionStorage.getItem("kun-gazetasi-auth-notice");
  if (notice) {
    const box = $("#auth-notice");
    box.textContent = notice;
    box.hidden = false;
    sessionStorage.removeItem("kun-gazetasi-auth-notice");
  }
  $("#login-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector("button");
    button.disabled = true;
    form.querySelector(".form-error").hidden = true;
    try {
      const result = await apiRequest("/auth/login/", {
        method: "POST",
        body: JSON.stringify(formDataObject(form)),
      });
      saveAuthTokens(result);
      location.assign(safeNextPath());
    } catch (error) {
      const message =
        error.status === 401
          ? "Foydalanuvchi nomi yoki parol noto‘g‘ri."
          : error.message;
      setFormMessage(form, "error", message);
      button.disabled = false;
    }
  });
}

function initRegister() {
  $("#register-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector("button");
    button.disabled = true;
    form.querySelector(".form-error").hidden = true;
    try {
      await apiRequest("/auth/register/", {
        method: "POST",
        body: JSON.stringify(formDataObject(form)),
      });
      sessionStorage.setItem(
        "kun-gazetasi-auth-notice",
        "Hisobingiz yaratildi. Endi tizimga kirishingiz mumkin.",
      );
      location.assign("/login/?next=" + encodeURIComponent(safeNextPath()));
    } catch (error) {
      setFormMessage(form, "error", error.message);
      button.disabled = false;
    }
  });
}

function savedArticleMarkup(saved) {
  const article = saved?.article;
  if (!article?.slug) return "";
  const image = safeUrl(article.image);
  return (
    '<article class="saved-article-row" data-saved-item>' +
    '<a class="saved-article-link" href="/news/' +
    encodeURIComponent(article.slug) +
    '/">' +
    (image
      ? '<img src="' + escapeHtml(image) + '" alt="" loading="lazy">'
      : '<span class="saved-article-image-empty" aria-hidden="true"></span>') +
    '<div class="saved-article-copy"><span class="eyebrow">' +
    escapeHtml(article.category?.name || "Yangiliklar") +
    '</span><h3>' +
    escapeHtml(article.title || "Maqola") +
    "</h3><p>" +
    escapeHtml(article.short_description || "") +
    "</p></div></a>" +
    (saved.id == null
      ? ""
      : '<button class="saved-article-remove" type="button" data-saved-id="' +
        escapeHtml(saved.id) +
        '">Olib tashlash</button>') +
    "</article>"
  );
}

async function loadSavedArticles(list) {
  list.innerHTML = '<p class="field-help">Saqlangan maqolalar yuklanmoqda…</p>';
  try {
    const payload = await apiRequest("/save-articles/");
    const items = Array.isArray(payload) ? payload : payload?.results || [];
    const cards = items.map(savedArticleMarkup).filter(Boolean);
    list.innerHTML = cards.length
      ? cards.join("")
      : '<p class="saved-articles-empty-text">Hozircha saqlangan maqolalar yo‘q.</p>';
  } catch (error) {
    console.warn("Saved articles could not be loaded", error);
    list.innerHTML =
      '<div class="retry-panel"><p>Saqlangan maqolalarni yuklab bo‘lmadi.</p><button class="retry-button" type="button">Qayta urinish</button></div>';
    list
      .querySelector("button")
      ?.addEventListener("click", () => loadSavedArticles(list), {
        once: true,
      });
  }
}

function renderProfile(profile) {
  const avatar = safeUrl(profile.avatar);
  const name = profile.full_name || profile.username || "O‘quvchi";
  const initial = escapeHtml(name.slice(0, 1).toLocaleUpperCase("uz-UZ"));
  const avatarMarkup = avatar
    ? '<img id="profile-avatar-image" class="profile-avatar-image" src="' +
      escapeHtml(avatar) +
      '" alt="Profil rasmi">'
    : '<span id="profile-avatar-fallback" aria-hidden="true">' +
      initial +
      "</span>";
  $("#profile-content").innerHTML =
    '<div class="profile-summary profile-head"><div class="profile-avatar">' +
    avatarMarkup +
    '</div><div><span class="eyebrow">SHAXSIY HISOB</span>' +
    "<h1>" +
    escapeHtml(name) +
    "</h1><p>@" +
    escapeHtml(profile.username || "") +
    '</p></div><button class="quiet-button" id="logout-button" type="button">Chiqish</button></div>' +
    '<div class="profile-layout"><aside class="profile-sidebar"><span class="eyebrow">SOZLAMALAR</span><nav class="profile-tabs" role="tablist" aria-label="Profil bo‘limlari">' +
    '<button class="profile-tab is-active" id="profile-tab-edit" type="button" role="tab" aria-selected="true" aria-controls="profile-panel-edit" tabindex="0"><span aria-hidden="true">✎</span> Profilni tahrirlash</button>' +
    '<button class="profile-tab" id="profile-tab-password" type="button" role="tab" aria-selected="false" aria-controls="profile-panel-password" tabindex="-1"><span aria-hidden="true">⌑</span> Parolni almashtirish</button>' +
    '<button class="profile-tab" id="profile-tab-saved" type="button" role="tab" aria-selected="false" aria-controls="profile-panel-saved" tabindex="-1"><span aria-hidden="true">▣</span> Saqlangan postlar</button>' +
    '</nav></aside><div class="profile-panels">' +
    '<section class="profile-panel" id="profile-panel-edit" role="tabpanel" aria-labelledby="profile-tab-edit" tabindex="0"><div class="profile-panel-heading"><span class="eyebrow">SHAXSIY MA’LUMOT</span><h2>Profilni tahrirlash</h2><p>Hisobingizdagi ma’lumotlarni yangilang.</p></div>' +
    '<form class="account-form" id="profile-form"><label>Ism-familiya<input name="full_name" value="' +
    escapeHtml(profile.full_name || "") +
    '" autocomplete="name"></label><label>Elektron pochta<input value="' +
    escapeHtml(profile.email || "") +
    '" readonly><span class="field-help">Email manzilini hozircha o‘zgartirib bo‘lmaydi.</span></label>' +
    '<label>Telefon raqami<input name="phone" value="' +
    escapeHtml(profile.phone || "") +
    '" type="tel" autocomplete="tel"></label><label>Profil rasmi<input name="avatar" type="file" accept="image/*">' +
    '<span class="field-help">JPG, PNG yoki WebP rasm tanlang.</span></label><div class="form-error" hidden></div>' +
    '<div class="form-success" hidden></div><button class="form-submit" type="submit">O‘zgarishlarni saqlash <span>→</span></button></form></section>' +
    '<section class="profile-panel" id="profile-panel-password" role="tabpanel" aria-labelledby="profile-tab-password" tabindex="0" hidden><div class="profile-panel-heading"><span class="eyebrow">HIMOYA</span><h2>Parolni almashtirish</h2><p>Yangi parol kamida 8 belgidan iborat bo‘lsin.</p></div>' +
    '<form class="account-form" id="password-form"><label>Joriy parol<input name="old_password" type="password" autocomplete="current-password" required></label>' +
    '<label>Yangi parol<input name="new_password" type="password" autocomplete="new-password" required minlength="8"></label>' +
    '<label>Yangi parolni takrorlang<input name="new_password2" type="password" autocomplete="new-password" required minlength="8"></label>' +
    '<div class="form-error" hidden></div><div class="form-success" hidden></div><button class="form-submit" type="submit">Parolni yangilash <span>→</span></button></form></section>' +
    '<section class="profile-panel" id="profile-panel-saved" role="tabpanel" aria-labelledby="profile-tab-saved" tabindex="0" hidden><div class="profile-panel-heading"><span class="eyebrow">KUTUBXONA</span><h2>Saqlangan postlar</h2><p>Keyinroq o‘qish uchun ajratib qo‘ygan maqolalaringiz.</p></div>' +
    '<div class="saved-articles-list" id="saved-articles-list" aria-live="polite"></div></section></div></div>';
  $("#profile-loading").hidden = true;
  $("#profile-content").hidden = false;
  $("#logout-button").addEventListener("click", signOut);
  const tabs = [...document.querySelectorAll(".profile-tab")];
  function activateTab(tab, focus = false) {
    tabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(item.getAttribute("aria-controls"));
      panel.hidden = !selected;
    });
    if (focus) tab.focus();
    if (tab.id === "profile-tab-saved")
      $("#saved-articles-list")?.scrollIntoView({ block: "nearest" });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTab(tab));
    tab.addEventListener("keydown", (event) => {
      if (
        ![
          "ArrowDown",
          "ArrowUp",
          "ArrowRight",
          "ArrowLeft",
          "Home",
          "End",
        ].includes(event.key)
      )
        return;
      event.preventDefault();
      let nextIndex = index;
      if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else if (["ArrowDown", "ArrowRight"].includes(event.key))
        nextIndex = (index + 1) % tabs.length;
      else nextIndex = (index - 1 + tabs.length) % tabs.length;
      activateTab(tabs[nextIndex], true);
    });
  });
  $("#profile-form").addEventListener("submit", saveProfile);
  $("#password-form").addEventListener("submit", changePassword);
  const savedList = $("#saved-articles-list");
  savedList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-saved-id]");
    if (button) removeSavedArticle(button);
  });
  loadSavedArticles(savedList);
  $("#profile-form [name=avatar]").addEventListener("change", (event) => {
    const file = event.currentTarget.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const box = $(".profile-avatar");
      box.innerHTML =
        '<img id="profile-avatar-image" class="profile-avatar-image" src="' +
        escapeHtml(reader.result) +
        '" alt="Profil rasmi">';
    };
    reader.readAsDataURL(file);
  });
}

async function saveProfile(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    const result = await apiRequest("/profile/", {
      method: "PATCH",
      body: new FormData(form),
    });
    setFormMessage(form, "success", "Profil ma’lumotlari saqlandi.");
    $(".profile-head h1").textContent = result.full_name || result.username;
    updateAccountHeader(result);
  } catch (error) {
    setFormMessage(form, "error", error.message);
  } finally {
    button.disabled = false;
  }
}

async function changePassword(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    await apiRequest("/change-password/", {
      method: "POST",
      body: JSON.stringify(formDataObject(form)),
    });
    form.reset();
    setFormMessage(form, "success", "Parol muvaffaqiyatli yangilandi.");
  } catch (error) {
    setFormMessage(form, "error", error.message);
  } finally {
    button.disabled = false;
  }
}

async function removeSavedArticle(button) {
  button.disabled = true;
  try {
    await apiRequest(
      "/save-article/" + encodeURIComponent(button.dataset.savedId) + "/view/",
      { method: "DELETE" },
    );
    const row = button.closest("[data-saved-item]");
    row.remove();
    const list = $("#saved-articles-list");
    if (!list.querySelector("[data-saved-item]")) {
      list.innerHTML =
        '<p class="saved-articles-empty-text">Hozircha saqlangan maqolalar yo‘q.</p>';
    }
  } catch (error) {
    console.warn("Saved article could not be removed", error);
    button.disabled = false;
    button.textContent = "Qayta urinish";
  }
}

async function loadProfile() {
  if (!getTokens().access) {
    sessionStorage.setItem(
      "kun-gazetasi-auth-notice",
      "Profilni ko‘rish uchun avval tizimga kiring.",
    );
    location.assign("/login/?next=" + encodeURIComponent(location.pathname));
    return;
  }
  const loading = $("#profile-loading");
  loading.innerHTML =
    '<div class="skeleton-card" aria-hidden="true"><i></i><i></i></div>';
  try {
    renderProfile(await apiRequest("/profile/"));
  } catch (error) {
    console.warn("Profile could not be loaded", error);
    if (error.status === 401) {
      clearTokens();
      location.assign("/login/?next=" + encodeURIComponent(location.pathname));
      return;
    }
    loading.innerHTML =
      '<div class="retry-panel" role="alert"><p>Profilni yuklab bo‘lmadi.</p><button class="retry-button" type="button">Qayta urinish</button></div>';
    loading
      .querySelector("button")
      ?.addEventListener("click", loadProfile, { once: true });
  }
}

const page = document.body.dataset.page;
if (page === "login") initLogin();
if (page === "register") initRegister();
if (page === "profile") loadProfile();
