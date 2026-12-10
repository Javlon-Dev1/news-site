import { apiRequest } from "./api.js";

const $ = (selector, root = document) => root.querySelector(selector);
const params = new URLSearchParams(location.search);
const uid = params.get("uid") || "";
const token = params.get("token") || "";
const form = $("#password-reset-confirm-form");
const errorBox = $("#password-reset-link-error");
const retryLink = $("#password-reset-retry");
const success = $("#password-reset-complete");
const password = $("#password-reset-new");
const confirmation = $("#password-reset-confirm");

function showError(message, field = null) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  if (field) {
    field.setAttribute("aria-invalid", "true");
    field.focus();
  }
}

function clearErrors() {
  errorBox.hidden = true;
  errorBox.textContent = "";
  form.querySelectorAll("[aria-invalid='true']").forEach((field) => {
    field.removeAttribute("aria-invalid");
  });
  form.querySelector(".form-error").hidden = true;
}

function apiMessages(payload) {
  if (typeof payload === "string") return [payload];
  if (!payload || typeof payload !== "object") return [];
  return Object.values(payload).flatMap((value) =>
    Array.isArray(value) ? value : [value],
  ).filter((value) => typeof value === "string" && value.trim());
}

function showApiError(error) {
  const payload = error?.payload;
  const messages = apiMessages(payload);
  const firstField = payload && typeof payload === "object"
    ? Object.keys(payload).map((name) => form.elements.namedItem(name)).find(
        (field) => field instanceof HTMLElement && "setCustomValidity" in field,
      )
    : null;
  const box = form.querySelector(".form-error");
  box.textContent = messages.length
    ? messages.join("\n")
    : error.message || "So‘rovni bajarib bo‘lmadi. Qayta urinib ko‘ring.";
  box.hidden = false;
  if (firstField) {
    firstField.setAttribute("aria-invalid", "true");
    firstField.focus();
  }
}

function setLoading(isLoading) {
  const button = $("button[type='submit']", form);
  button.disabled = isLoading;
  button.setAttribute("aria-busy", String(isLoading));
  $(".form-submit-label", button).textContent = isLoading
    ? button.dataset.loadingLabel
    : button.dataset.idleLabel;
  $(".password-reset-spinner", button).hidden = !isLoading;
  $(".form-submit-arrow", button).hidden = isLoading;
}

document.querySelectorAll("[data-password-toggle]").forEach((button) => {
  const input = document.getElementById(button.dataset.passwordToggle);
  button.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.setAttribute("aria-pressed", String(show));
    button.setAttribute("aria-label", show ? "Parolni yashirish" : "Parolni ko‘rsatish");
  });
});

if (!uid || !token) {
  showError("Tiklash havolasi to‘liq emas yoki yaroqsiz. Yangi havola so‘rang.");
  retryLink.hidden = false;
} else {
  form.hidden = false;
}

form.addEventListener("input", clearErrors);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearErrors();
  if (password.value.length < 8) {
    showError("Yangi parol kamida 8 ta belgidan iborat bo‘lsin.", password);
    return;
  }
  if (password.value !== confirmation.value) {
    showError("Parollar bir xil emas. Ikkala maydonni tekshiring.", confirmation);
    return;
  }

  setLoading(true);
  const path =
    "/password-reset/" +
    encodeURIComponent(uid) +
    "/" +
    encodeURIComponent(token) +
    "/";
  try {
    await apiRequest(path, {
      method: "POST",
      body: JSON.stringify({
        new_password: password.value,
        new_password2: confirmation.value,
      }),
    });
    password.value = "";
    confirmation.value = "";
    form.hidden = true;
    success.hidden = false;
  } catch (error) {
    showApiError(error);
  } finally {
    setLoading(false);
  }
});
