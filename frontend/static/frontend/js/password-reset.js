import { apiRequest } from "./api.js";

const $ = (selector, root = document) => root.querySelector(selector);
const params = new URLSearchParams(location.search);
const loginView = $("#login-view");
const requestView = $("#password-reset-request-view");
const confirmView = $("#password-reset-confirm-view");
const requestForm = $("#password-reset-request-form");

const hasResetParams = params.has("uid") || params.has("token");

if (hasResetParams && loginView && requestView && confirmView) {
  loginView.hidden = true;
  requestView.hidden = true;
  confirmView.hidden = false;
  $("#auth-intro-label").textContent = "HISOBNI TIKLASH";
  $("#auth-intro-title").textContent = "Yangi parol tanlang";
  $("#auth-intro-description").textContent =
    "Hisobingizni himoyalash uchun yangi parolni ikki marta kiriting.";
  document.title = "Yangi parol — Kun gazetasi";

  import("./password-reset-confirm.js").catch(() => {
    const error = $("#password-reset-link-error", confirmView);
    const retryLink = $("#password-reset-retry", confirmView);
    error.textContent = "Tiklash formasini yuklab bo‘lmadi. Sahifani yangilab ko‘ring.";
    error.hidden = false;
    retryLink.hidden = false;
  });
} else if (params.get("view") === "password-reset" && loginView && requestView) {
  loginView.hidden = true;
  requestView.hidden = false;
  $("#auth-intro-label").textContent = "HISOBNI TIKLASH";
  $("#auth-intro-title").textContent = "Parolni tiklash";
  $("#auth-intro-description").textContent =
    "Hisobingizga bog‘langan elektron pochtani kiriting. Tiklash havolasini yuboramiz.";
  document.title = "Parolni tiklash — Kun gazetasi";
}

if (requestForm) {
  const email = $("#password-reset-email", requestForm);

  function clearFeedback() {
    requestForm.querySelectorAll(".form-error, .form-success").forEach((box) => {
      box.textContent = "";
      box.hidden = true;
    });
    email.removeAttribute("aria-invalid");
  }

  function showMessage(kind, message) {
    const box = $(".form-" + kind, requestForm);
    box.textContent = message;
    box.hidden = false;
  }

  requestForm.addEventListener("input", clearFeedback);
  requestForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFeedback();
    email.value = email.value.trim();
    if (email.validity.valueMissing || email.validity.typeMismatch) {
      email.setAttribute("aria-invalid", "true");
      showMessage(
        "error",
        email.validity.valueMissing
          ? "Elektron pochta manzilini kiriting."
          : "Elektron pochta manzilini to‘g‘ri kiriting.",
      );
      email.focus();
      return;
    }

    const button = $("button[type='submit']", requestForm);
    const label = $(".form-submit-label", button);
    const spinner = $(".password-reset-spinner", button);
    const arrow = $(".form-submit-arrow", button);
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    label.textContent = button.dataset.loadingLabel;
    spinner.hidden = false;
    arrow.hidden = true;

    try {
      await apiRequest("/password-reset/", {
        method: "POST",
        body: JSON.stringify({ email: email.value }),
      });
      showMessage(
        "success",
        "Agar bu manzil hisobga bog‘langan bo‘lsa, tiklash havolasi yuborildi. Pochta qutingizni tekshiring.",
      );
    } catch (error) {
      const payload = error?.payload;
      const messages =
        typeof payload === "string"
          ? [payload]
          : payload && typeof payload === "object"
            ? Object.values(payload).flatMap((value) =>
                Array.isArray(value) ? value : [value],
              )
            : [];
      showMessage(
        "error",
        messages.length
          ? messages.join("\n")
          : error.message || "So‘rovni bajarib bo‘lmadi. Qayta urinib ko‘ring.",
      );
      if (payload && typeof payload === "object" && payload.email)
        email.setAttribute("aria-invalid", "true");
    } finally {
      button.disabled = false;
      button.setAttribute("aria-busy", "false");
      label.textContent = button.dataset.idleLabel;
      spinner.hidden = true;
      arrow.hidden = false;
    }
  });
}
