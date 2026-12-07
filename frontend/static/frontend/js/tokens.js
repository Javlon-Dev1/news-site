const TOKEN_KEY = "kun-gazetasi-tokens";

function storage() {
  try {
    return window.localStorage;
  } catch {
    return window.sessionStorage;
  }
}

export function getTokens() {
  try {
    return JSON.parse(storage().getItem(TOKEN_KEY) || "{}");
  } catch {
    return {};
  }
}

export function setTokens(tokens) {
  try {
    storage().setItem(TOKEN_KEY, JSON.stringify(tokens || {}));
  } catch {
    // Storage may be disabled by the browser.
  }
}

export function clearTokens() {
  try {
    storage().removeItem(TOKEN_KEY);
  } catch {
    // Storage may be disabled by the browser.
  }
}

export { TOKEN_KEY };
