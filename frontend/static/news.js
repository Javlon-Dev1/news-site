(() => {
  const $ = (selector) => document.querySelector(selector);
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch]));
  const date = (story) => {
    const value = story.published_at || story.created_at;
    return value ? new Intl.DateTimeFormat("uz-UZ", { day:"numeric", month:"long", year:"numeric" }).format(new Date(value)) : "Bugun";
  };
  const author = (story) => story.author?.full_name || story.author?.username || "Tahririyat";
  const category = (story) => story.category?.name || "Yangiliklar";
  const categorySlug = (story) => story.category?.slug || "";
  const viewCount = (story) => new Intl.NumberFormat("uz-UZ").format(Number(story.view_count || 0));
  const excerpt = (story, limit=150) => {
    const text = String(story.short_description || "").replace(/<[^>]*>/g, "");
    return esc(text.length > limit ? `${text.slice(0,limit).trimEnd()}…` : text);
  };
  const link = (story) => `/news/${encodeURIComponent(story.slug)}/`;
  const image = (story, extra="") => `<div class="thumb ${extra}">${story.image ? `<img src="${esc(story.image)}" alt="${esc(story.title)}" loading="lazy">` : ""}</div>`;
  const meta = (story) => `<div class="story-meta"><b>${esc(category(story))}</b> &nbsp;·&nbsp; ${esc(author(story))} &nbsp;·&nbsp; ${esc(date(story))} &nbsp;·&nbsp; <span class="view-count" aria-label="Ko‘rishlar soni">◉ ${viewCount(story)}</span></div>`;
  const row = (story) => `<a class="story-row" href="${link(story)}"><div><h3>${esc(story.title)}</h3><p>${excerpt(story,100)}</p>${meta(story)}</div>${image(story)}</a>`;
  const card = (story) => `<a class="story-card" href="${link(story)}">${image(story)}<div class="story-copy"><h3>${esc(story.title)}</h3><p>${excerpt(story)}</p>${meta(story)}</div></a>`;
  const empty = (message) => `<div class="empty-state">${esc(message)}</div>`;
  const showError = (message) => { const notice=$("#site-notice"); if (notice) { notice.hidden=false; notice.textContent=message; } };

  async function loadStories() {
    if (window.newsStoriesPromise) return window.newsStoriesPromise;
    const response = await fetch("/api/home/", { headers:{ Accept:"application/json" } });
    if (!response.ok) throw new Error(`Yangiliklar API javobi: ${response.status}`);
    const data = await response.json();
    return Array.isArray(data) ? data : (Array.isArray(data.results) ? data.results : []);
  }
  function renderHome(stories) {
    if (!stories.length) {
      $(".lead-grid").hidden=true; $("#home-content").hidden=true;
      $("#home-empty").hidden=false; $("#home-empty").textContent="Hozircha e’lon qilingan yangiliklar yo‘q."; return;
    }
    const lead=stories[0];
    $(".lead-grid").hidden=false; $("#home-content").hidden=false; $("#home-empty").hidden=true;
    $("#lead-copy").innerHTML=`<span class="eyebrow">${esc(category(lead))} &nbsp;·&nbsp; ASOSIY MAVZU</span><h1>${esc(lead.title)}</h1><p>${excerpt(lead,240)}</p>${meta(lead)}`;
    $("#lead-image").href=link(lead); $("#lead-image").innerHTML=image(lead);
    $("#lead-side").innerHTML=stories.slice(1,3).map(s=>`<a class="side-story" href="${link(s)}">${image(s)}<h3>${esc(s.title)}</h3><p>${excerpt(s,105)}</p>${meta(s)}</a>`).join("");
    $("#featured-grid").innerHTML=stories.slice(0,4).map(card).join("");
    const byCategory=(slug)=>stories.filter(s=>categorySlug(s)===slug);
    const world=byCategory("jahon");
    $("#world-grid").innerHTML=world.length?`<a class="world-lead" href="${link(world[0])}">${image(world[0])}<div class="story-copy"><h3>${esc(world[0].title)}</h3><p>${excerpt(world[0])}</p>${meta(world[0])}</div></a><div class="world-links">${world.slice(1,4).map(row).join("")}</div>`:empty("Jahon bo‘limida hozircha maqola yo‘q.");
    const culture=byCategory("madaniyat");
    $("#culture-grid").innerHTML=culture.length?culture.slice(0,4).map(row).join(""):empty("Madaniyat bo‘limida hozircha maqola yo‘q.");
    const business=byCategory("biznes");
    $("#business-grid").innerHTML=business.length?business.slice(0,6).map(s=>`<a class="business-card" href="${link(s)}">${image(s)}<h3>${esc(s.title)}</h3>${meta(s)}</a>`).join(""):empty("Biznes bo‘limida hozircha maqola yo‘q.");
    $("#latest-list").innerHTML=stories.slice(0,8).map(row).join("");
    const monthly=stories[1]||lead; $("#monthly-story").href=link(monthly); $("#monthly-story").innerHTML=`${image(monthly)}<strong>${esc(monthly.title)}</strong><p>${excerpt(monthly,110)}</p>${meta(monthly)}`;
    $("#popular-list").innerHTML=[...stories].sort((a,b)=>Number(b.view_count||0)-Number(a.view_count||0)).slice(0,5).map(s=>`<li><a href="${link(s)}">${esc(s.title)}</a></li>`).join("");
    const authors=[...new Map(stories.map(s=>[author(s),s])).values()].slice(0,4);
    $("#author-list").innerHTML=authors.map(s=>`<div class="author-card"><div class="author-avatar">${esc(author(s).slice(0,1))}</div><div><strong>${esc(author(s))}</strong><span>${esc(s.title)}</span></div></div>`).join("");
  }
  function renderListing(title, stories, summary=stories.length) {
    $("#listing-title").textContent=title;
    $("#listing-summary").textContent=`${summary} ta maqola`;
    $("#listing-grid").innerHTML=stories.length?stories.map(s=>`<a class="listing-card" href="${link(s)}">${image(s)}${meta(s)}<h2>${esc(s.title)}</h2><p>${excerpt(s,180)}</p></a>`).join(""):empty("Bu bo‘limda hozircha maqola topilmadi.");
  }
  function renderArticle(stories, slug) {
    const story=stories.find(s=>String(s.slug)===slug);
    const page=$("#article-page");
    if (!story) { page.innerHTML=`<a class="article-back" href="/">← Bosh sahifaga qaytish</a>${empty("Maqola topilmadi.")}`; return; }
    const paragraphs=esc(story.body||story.short_description||"").split(/\n\s*\n/).map(p=>`<p>${p.replace(/\n/g,"<br>")}</p>`).join("");
    document.title=`${story.title} — Kun gazetasi`;
    page.innerHTML=`<a class="article-back" href="/">← Bosh sahifaga qaytish</a><div class="article-byline"><span>${esc(category(story))}</span> · <span>${esc(author(story))}</span> · <span>${esc(date(story))}</span> · <span class="view-count">◉ ${viewCount(story)} ko‘rish</span></div><h1>${esc(story.title)}</h1><p class="article-deck">${excerpt(story,300)}</p><div class="article-hero image-frame">${story.image?`<img src="${esc(story.image)}" alt="${esc(story.title)}">`:""}</div><article class="article-body">${paragraphs}</article>`;
  }
  async function init() {
    const page=document.body.dataset.page;
    try {
      const stories=await loadStories();
      if (page==="home") renderHome(stories);
      if (page==="article") {
        const slug=document.body.dataset.slug;
        const story=stories.find(s=>String(s.slug)===slug);
        if(story){
          try {
            const response=await fetch(`/api/news/${encodeURIComponent(slug)}/view/`,{method:"POST",headers:{Accept:"application/json"}});
            if(response.ok){const counts=await response.json();story.view_count=counts.view_count;}
          } catch { /* Keep the count returned by the news list if tracking is unavailable. */ }
        }
        renderArticle(stories,slug);
      }
      if (page==="category") {
        const slug=document.body.dataset.category;
        const titles={jahon:"Jahon",madaniyat:"Madaniyat",biznes:"Biznes",featured:"Tanlanganlar",latest:"So‘nggi yangiliklar"};
        const filtered=slug==="latest"?stories:slug==="featured"?stories.filter(s=>s.is_featured):stories.filter(s=>categorySlug(s)===slug);
        const title=titles[slug]||"Bo‘lim"; document.title=`${title} — Kun gazetasi`; renderListing(title,filtered);
      }
      if (page==="search") {
        const query=new URLSearchParams(location.search).get("q")?.trim()||"";
        let filtered=stories;
        if(query){
          const response=await fetch(`/api/search/?search=${encodeURIComponent(query)}`,{headers:{Accept:"application/json"}});
          if(!response.ok)throw new Error(`Qidiruv API xatosi (${response.status}).`);
          const result=await response.json();
          filtered=Array.isArray(result)?result:(Array.isArray(result.results)?result.results:[]);
        }
        const title=query?`“${query}” bo‘yicha qidiruv`:"Barcha maqolalar"; document.title=`${title} — Kun gazetasi`; renderListing(title,filtered);
      }
    } catch (error) {
      showError("Yangiliklar API’siga ulanib bo‘lmadi. Django va ma’lumotlar bazasi ishlayotganini tekshiring.");
      if (page==="home") renderHome([]);
      if (["article","category","search"].includes(page)) $("#listing-grid") && renderListing("Ma’lumot yuklanmadi",[]);
      if (page==="article") $("#article-page").innerHTML=empty(error.message);
    }
  }
  init();
})();
