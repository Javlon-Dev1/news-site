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
  function commentTokens() {
    try { return JSON.parse(sessionStorage.getItem("kun-gazetasi-tokens") || "{}"); } catch { return {}; }
  }
  function commentLoginLink() {
    const next=encodeURIComponent(location.pathname);
    return `<div class="comment-signin"><p>Izoh qoldirish uchun hisobingizga kiring.</p><a href="/login/?next=${next}">Kirish</a><span>yoki</span><a href="/register/?next=${next}">ro‘yxatdan o‘tish</a></div>`;
  }
  async function commentRequest(story, text, retry=true) {
    const tokens=commentTokens();
    if(!tokens.access)throw new Error("Izoh yozish uchun tizimga kiring.");
    const response=await fetch(`/api/comment/${story.id}/view/`,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json",Authorization:`Bearer ${tokens.access}`},body:JSON.stringify({text})});
    if(response.status===401&&retry&&tokens.refresh){
      const refreshed=await fetch("/api/auth/refresh/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({refresh:tokens.refresh})});
      if(refreshed.ok){const next=await refreshed.json();sessionStorage.setItem("kun-gazetasi-tokens",JSON.stringify({access:next.access,refresh:next.refresh||tokens.refresh}));return commentRequest(story,text,false)}
    }
    let payload=null;try{payload=await response.json()}catch{}
    if(!response.ok){const detail=payload?.detail||Object.entries(payload||{}).map(([key,value])=>`${key}: ${Array.isArray(value)?value.join(" "):value}`).join("\n");throw new Error(detail||`Izoh yuborilmadi (${response.status}).`)}
    return payload;
  }
  async function loadComments(story) {
    const section=$("#comments-section");
    if(!section)return;
    section.hidden=false;
    const list=$("#comments-list"),slot=$("#comment-form-slot");
    if(!commentTokens().access)slot.innerHTML=commentLoginLink();
    else slot.innerHTML=`<form class="comment-form" id="comment-form"><label for="comment-text">Izohingiz</label><textarea id="comment-text" name="text" rows="4" maxlength="3000" required placeholder="Maqola haqida fikringizni yozing…"></textarea><div class="comment-form-footer"><span>Izoh moderator tasdig‘idan keyin ko‘rinadi.</span><button class="form-submit" type="submit">Izoh yuborish <span>→</span></button></div><div class="form-error" hidden></div><div class="form-success" hidden></div></form>`;
    try {
      const response=await fetch(`/api/comment/${story.id}/view/`,{headers:{Accept:"application/json"}});
      if(!response.ok)throw new Error(`Izohlar yuklanmadi (${response.status}).`);
      const data=await response.json(),comments=Array.isArray(data)?data:(data.results||[]);
      $("#comments-count").textContent=new Intl.NumberFormat("uz-UZ").format(comments.length);
      list.innerHTML=comments.length?comments.map(comment=>{
        const name=comment.user?.full_name||comment.user?.username||"O‘quvchi";
        const created=comment.created_at?new Intl.DateTimeFormat("uz-UZ",{day:"numeric",month:"long",year:"numeric"}).format(new Date(comment.created_at)):"";
        const hasAvatar=Boolean(comment.user?.avatar);
        const avatar=`<img class="comment-avatar-image" src="${hasAvatar?esc(comment.user.avatar):""}" alt="" ${hasAvatar?"":"hidden"}><span class="comment-avatar-fallback" ${hasAvatar?"hidden":""}>${esc(name.slice(0,1))}</span>`;
        return `<article class="comment-item"><div class="comment-avatar">${avatar}</div><div class="comment-content"><div class="comment-author">${esc(name)}<time>${esc(created)}</time></div><p>${esc(comment.text)}</p></div></article>`;
      }).join(""):empty("Hozircha tasdiqlangan izoh yo‘q. Birinchi bo‘lib fikr bildiring.");
      list.querySelectorAll(".comment-avatar-image").forEach(img=>img.addEventListener("error",()=>{img.hidden=true;img.nextElementSibling.hidden=false;}));
    }catch(error){list.innerHTML=empty(error.message)}
    const form=$("#comment-form");
    if(form)form.addEventListener("submit",async event=>{
      event.preventDefault();const button=form.querySelector("button"),errorBox=form.querySelector(".form-error"),success=form.querySelector(".form-success");
      button.disabled=true;errorBox.hidden=true;success.hidden=true;
      try{await commentRequest(story,new FormData(form).get("text").trim());form.reset();success.textContent="Izohingiz yuborildi. Moderator tasdiqlagach maqolada ko‘rinadi.";success.hidden=false}
      catch(error){errorBox.textContent=error.message;errorBox.hidden=false}
      finally{button.disabled=false}
    });
  }
  function renderArticle(stories, slug) {
    const story=stories.find(s=>String(s.slug)===slug);
    const page=$("#article-page");
    if (!story) { page.innerHTML=`<a class="article-back" href="/">← Bosh sahifaga qaytish</a>${empty("Maqola topilmadi.")}`; return; }
    const paragraphs=esc(story.body||story.short_description||"").split(/\n\s*\n/).map(p=>`<p>${p.replace(/\n/g,"<br>")}</p>`).join("");
    document.title=`${story.title} — Kun gazetasi`;
    page.innerHTML=`<a class="article-back" href="/">← Bosh sahifaga qaytish</a><div class="article-byline"><span>${esc(category(story))}</span> · <span>${esc(author(story))}</span> · <span>${esc(date(story))}</span> · <span class="view-count">◉ ${viewCount(story)} ko‘rish</span></div><h1>${esc(story.title)}</h1><p class="article-deck">${excerpt(story,300)}</p><div class="article-hero image-frame">${story.image?`<img src="${esc(story.image)}" alt="${esc(story.title)}">`:""}</div><article class="article-body">${paragraphs}</article>`;
    loadComments(story);
  }
  async function init() {
    const page=document.body.dataset.page;
    try {
      if (page==="search") {
        const query=new URLSearchParams(location.search).get("q")?.trim()||"";
        let result;
        if(query){
          const response=await fetch(`/api/search/?search=${encodeURIComponent(query)}`,{headers:{Accept:"application/json"}});
          if(!response.ok)throw new Error(`Qidiruv API xatosi (${response.status}).`);
          result=await response.json();
        }else{
          result=await loadStories();
        }
        const stories=Array.isArray(result)?result:(Array.isArray(result.results)?result.results:[]);
        const title=query?`“${query}” bo‘yicha qidiruv`:"Barcha maqolalar";
        document.title=`${title} — Kun gazetasi`;
        renderListing(title,stories);
        return;
      }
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
    } catch (error) {
      if (page==="search") showError(`Qidiruv bajarilmadi. ${error.message}`);
      else showError("Yangiliklar API’siga ulanib bo‘lmadi. Django va ma’lumotlar bazasi ishlayotganini tekshiring.");
      if (page==="home") renderHome([]);
      if (["article","category"].includes(page)) $("#listing-grid") && renderListing("Ma’lumot yuklanmadi",[]);
      if (page==="search") $("#listing-grid") && renderListing("Qidiruvda xatolik",[]);
      if (page==="article") $("#article-page").innerHTML=empty(error.message);
    }
  }
  init();
})();
