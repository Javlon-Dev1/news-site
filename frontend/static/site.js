(() => {
  const $ = (selector) => document.querySelector(selector);
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch]));
  const date = new Date();
  $("#today-short").textContent = new Intl.DateTimeFormat("uz-UZ", { weekday:"short", day:"numeric", month:"short" }).format(date);
  $("#today-long").textContent = new Intl.DateTimeFormat("uz-UZ", { weekday:"long", day:"numeric", month:"long", year:"numeric" }).format(date);
  $("#year").textContent = date.getFullYear();

  let tokens = {};
  try { tokens = JSON.parse(sessionStorage.getItem("kun-gazetasi-tokens") || "{}"); } catch { /* Start signed out if storage is unavailable. */ }
  if (tokens.access) {
    $("#account-nav").href = "/profile/";
    $("#account-nav").textContent = "Profilim";
    $("#register-nav").href = "/profile/";
    $("#register-nav").textContent = "Hisobim";
  }
  const currentPath = location.pathname.replace(/\/+$/, "") || "/";
  document.querySelectorAll(".main-nav .nav-link").forEach(link => {
    const path = new URL(link.href).pathname.replace(/\/+$/, "") || "/";
    link.classList.toggle("active", path === currentPath);
  });
  const searchInput = $("#site-search-input");
  if (searchInput && location.pathname === "/search/") searchInput.value = new URLSearchParams(location.search).get("q") || "";
  const navigation = $("#site-navigation");
  const menuToggle = $("#menu-toggle");
  const mobileViewport = window.matchMedia("(max-width: 650px)");
  const setNavigation = (open) => {
    navigation.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Menyuni yopish" : "Menyuni ochish");
  };
  if (mobileViewport.matches && currentPath !== "/search") setNavigation(false);
  menuToggle.addEventListener("click", () => setNavigation(!navigation.classList.contains("is-open")));
  navigation.addEventListener("click", event => {
    if (mobileViewport.matches && event.target.closest(".nav-link")) setNavigation(false);
  });

  window.newsStoriesPromise = fetch("/api/home/", { headers:{ Accept:"application/json" } }).then(response => {
    if (!response.ok) throw new Error("News API unavailable");
    return response.json();
  }).then(data => {
    return Array.isArray(data) ? data : (Array.isArray(data.results) ? data.results : []);
  });
  window.newsStoriesPromise.then(stories => {
    const ticker = $("#ticker-items");
    if (!ticker || !stories.length) return;
    ticker.innerHTML = stories.slice(0,4).map(story => {
      const image = story.image ? `<span class="thumb"><img src="${esc(story.image)}" alt="" loading="lazy"></span>` : `<span class="thumb"></span>`;
      return `<a class="ticker-item" href="/news/${encodeURIComponent(story.slug)}/">${image}<span>${esc(story.title)}</span></a>`;
    }).join("");
  }).catch(() => {});
})();
