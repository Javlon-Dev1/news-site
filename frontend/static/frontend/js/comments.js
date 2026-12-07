import { apiRequest } from "./api.js";
import { getTokens } from "./tokens.js";
import { loginLink } from "./auth.js";
import { emptyState, escapeHtml, safeDate, formatNumber } from "./utils.js";

const $ = (selector) => document.querySelector(selector);

function commentCard(comment) {
  const name = comment.user?.full_name || comment.user?.username || "O‘quvchi";
  const avatar = comment.user?.avatar;
  const date = safeDate(comment.created_at);
  const image = avatar
    ? '<img src="' + escapeHtml(avatar) + '" alt="" loading="lazy">'
    : '<span aria-hidden="true">' + escapeHtml(name.slice(0, 1)) + "</span>";
  return (
    '<article class="comment-item"><div class="comment-avatar">' +
    image +
    '</div><div class="comment-content"><div class="comment-author">' +
    escapeHtml(name) +
    (date ? "<time>" + escapeHtml(date) + "</time>" : "") +
    "</div><p>" +
    escapeHtml(comment.text || "") +
    "</p></div></article>"
  );
}

export async function mountComments(story) {
  const section = $("#comments-section");
  if (!section || !story?.id) return;
  section.hidden = false;
  const list = $("#comments-list");
  const slot = $("#comment-form-slot");
  list.innerHTML =
    '<div class="skeleton-card" aria-hidden="true"><i></i><i></i></div>';
  if (!getTokens().access) {
    slot.innerHTML =
      '<div class="comment-signin"><p>Izoh qoldirish uchun hisobingizga kiring.</p><a href="' +
      escapeHtml(loginLink()) +
      '">Kirish</a><span>yoki</span><a href="/register/?next=' +
      encodeURIComponent(location.pathname) +
      '">ro‘yxatdan o‘tish</a></div>';
  } else {
    slot.innerHTML =
      '<form class="comment-form" id="comment-form"><label for="comment-text">Izohingiz</label>' +
      '<textarea id="comment-text" name="text" rows="4" maxlength="3000" required placeholder="Maqola haqida fikringizni yozing…"></textarea>' +
      '<div class="comment-form-footer"><span>Izoh moderator tasdig‘idan keyin ko‘rinadi.</span>' +
      '<button class="form-submit" type="submit">Izoh yuborish <span>→</span></button></div>' +
      '<div class="form-error" hidden></div><div class="form-success" hidden></div></form>';
  }
  async function load() {
    try {
      const payload = await apiRequest(
        "/comment/" + encodeURIComponent(story.id) + "/view/",
      );
      const comments = Array.isArray(payload)
        ? payload
        : payload?.results || [];
      $("#comments-count").textContent = formatNumber(comments.length);
      list.innerHTML = comments.length
        ? comments.map(commentCard).join("")
        : emptyState(
            "Hozircha tasdiqlangan izoh yo‘q. Birinchi bo‘lib fikr bildiring.",
          );
    } catch (error) {
      console.warn("Comments could not be loaded", error);
      list.innerHTML =
        '<div class="retry-panel"><p>Izohlarni yuklab bo‘lmadi.</p><button class="retry-button" type="button">Qayta urinish</button></div>';
      list
        .querySelector("button")
        ?.addEventListener("click", load, { once: true });
    }
  }
  await load();
  if (!slot.hidden) {
    slot.querySelector("textarea, a")?.focus();
  }
  $("#comment-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector("button");
    const error = form.querySelector(".form-error");
    const success = form.querySelector(".form-success");
    button.disabled = true;
    error.hidden = true;
    try {
      const text = new FormData(form).get("text").trim();
      await apiRequest("/comment/" + encodeURIComponent(story.id) + "/view/", {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      form.reset();
      success.textContent =
        "Izohingiz yuborildi. Moderator tasdiqlagach ko‘rinadi.";
      success.hidden = false;
    } catch (requestError) {
      error.textContent = requestError.message;
      error.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
}
