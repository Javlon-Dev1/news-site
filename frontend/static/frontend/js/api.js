import { clearTokens, getTokens, setTokens } from "./tokens.js";

let refreshRequest = null;

function apiUrl(path) {
  const url = new URL(path, location.origin);
  if (url.origin !== location.origin) throw new Error("Noto‘g‘ri API manzili.");
  return url.pathname.startsWith("/api/")
    ? url.pathname + url.search
    : "/api" + url.pathname + url.search;
}

async function readPayload(response) {
  const type = response.headers.get("content-type") || "";
  if (type.includes("application/json")) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }
  return null;
}

function friendlyError(status) {
  if (status === 400)
    return "Kiritilgan ma’lumotlarni tekshirib, qayta urinib ko‘ring.";
  if (status === 401)
    return "Kirish muddati tugadi. Hisobingizga qayta kiring.";
  if (status === 403) return "Bu amalni bajarish uchun ruxsat yo‘q.";
  if (status === 404) return "So‘ralgan ma’lumot topilmadi.";
  if (status >= 500)
    return "Xizmatda vaqtinchalik muammo bor. Birozdan keyin urinib ko‘ring.";
  return "So‘rovni bajarib bo‘lmadi. Qayta urinib ko‘ring.";
}

export class ApiError extends Error {
  constructor(status, message = friendlyError(status), payload = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

async function refreshAccess() {
  if (refreshRequest) return refreshRequest;
  const refresh = getTokens().refresh;
  if (!refresh) return false;
  refreshRequest = (async () => {
    try {
      const response = await fetch("/api/auth/refresh/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ refresh }),
      });
      const payload = await readPayload(response);
      if (!response.ok || !payload?.access) {
        clearTokens();
        return false;
      }
      setTokens({
        access: payload.access,
        refresh: payload.refresh || refresh,
      });
      return true;
    } catch (error) {
      console.warn("Session refresh failed", error);
      return false;
    } finally {
      refreshRequest = null;
    }
  })();
  return refreshRequest;
}

export async function apiRequest(path, options = {}, retry = true) {
  const tokens = getTokens();
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (tokens.access) headers.set("Authorization", "Bearer " + tokens.access);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  let response;
  try {
    response = await fetch(apiUrl(path), { ...options, headers });
  } catch (error) {
    console.warn("API connection failed", error);
    throw new ApiError(0, "Ulanishda muammo yuz berdi. Qayta urinib ko‘ring.");
  }
  if (
    response.status === 401 &&
    retry &&
    tokens.refresh &&
    path !== "/auth/refresh/"
  ) {
    if (await refreshAccess()) return apiRequest(path, options, false);
  }
  const payload = await readPayload(response);
  if (!response.ok)
    throw new ApiError(response.status, friendlyError(response.status), payload);
  return payload;
}

export async function apiRequestNext(next) {
  if (!next) return null;
  const url = new URL(next, location.origin);
  if (url.origin !== location.origin || !url.pathname.startsWith("/api/")) {
    throw new ApiError(0, "Keyingi sahifani yuklab bo‘lmadi.");
  }
  return apiRequest(url.pathname + url.search);
}
