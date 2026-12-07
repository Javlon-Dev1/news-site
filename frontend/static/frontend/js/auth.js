import { apiRequest } from "./api.js";
import { clearTokens, getTokens, setTokens, TOKEN_KEY } from "./tokens.js";
import { escapeHtml, safeUrl } from "./utils.js";

function initials(profile) {
  return String(profile?.full_name || profile?.username || "K")
    .trim()
    .slice(0, 1)
    .toLocaleUpperCase("uz-UZ");
}

export function updateAccountHeader(profile) {
  const accountLink = document.querySelector("#account-nav");
  const registerLink = document.querySelector("#register-nav");
  const mobileRegisterLink = document.querySelector("#mobile-register-nav");
  const avatarLink = document.querySelector("#profile-avatar-nav");
  const image = document.querySelector("#header-profile-image");
  const fallback = document.querySelector("#header-profile-initial");
  if (!accountLink || !registerLink) return;
  const signedIn = Boolean(getTokens().access && profile);
  if (!signedIn) {
    accountLink.href = "/login/";
    accountLink.textContent = "Kirish";
    registerLink.hidden = false;
    registerLink.href = "/register/";
    registerLink.textContent = "Ro‘yxatdan o‘tish";
    if (mobileRegisterLink) mobileRegisterLink.hidden = false;
    if (avatarLink) avatarLink.hidden = true;
    return;
  }
  accountLink.href = "/profile/";
  accountLink.textContent = "Profilim";
  registerLink.hidden = true;
  if (mobileRegisterLink) mobileRegisterLink.hidden = true;
  if (avatarLink) avatarLink.hidden = false;
  if (fallback) fallback.textContent = initials(profile);
  const avatar = safeUrl(profile.avatar);
  if (image) {
    image.hidden = !avatar;
    image.src = avatar || "";
    image.onerror = () => {
      image.hidden = true;
      if (fallback) fallback.hidden = false;
    };
  }
  if (fallback) fallback.hidden = Boolean(avatar);
}

export async function validateSession() {
  if (!getTokens().access) {
    updateAccountHeader(null);
    return null;
  }
  try {
    const profile = await apiRequest("/profile/");
    updateAccountHeader(profile);
    try {
      localStorage.setItem(
        "kun-gazetasi-profile",
        JSON.stringify({
          avatar: profile.avatar || "",
          full_name: profile.full_name || "",
          username: profile.username || "",
        }),
      );
    } catch {}
    return profile;
  } catch (error) {
    if (error.status === 401) clearTokens();
    updateAccountHeader(null);
    console.warn("Session validation failed", error);
    return null;
  }
}

export function startAuthSync() {
  validateSession();
  window.addEventListener("storage", (event) => {
    if (event.key === TOKEN_KEY) validateSession();
  });
}

export function saveAuthTokens(payload) {
  setTokens({ access: payload.access, refresh: payload.refresh });
  window.dispatchEvent(new StorageEvent("storage", { key: TOKEN_KEY }));
}

export async function signOut() {
  const tokens = getTokens();
  try {
    if (tokens.refresh)
      await apiRequest(
        "/auth/logout/",
        {
          method: "POST",
          body: JSON.stringify({ refresh: tokens.refresh }),
        },
        false,
      );
  } catch (error) {
    console.warn("Sign out request failed", error);
  }
  clearTokens();
  try {
    localStorage.removeItem("kun-gazetasi-profile");
  } catch {}
  location.assign("/");
}

export function safeNextPath(fallback = "/profile/") {
  const raw = new URLSearchParams(location.search).get("next");
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  try {
    const target = new URL(raw, location.origin);
    return target.origin === location.origin
      ? target.pathname + target.search + target.hash
      : fallback;
  } catch {
    return fallback;
  }
}

export function loginLink(path = location.pathname) {
  return "/login/?next=" + encodeURIComponent(path);
}

export { escapeHtml };
