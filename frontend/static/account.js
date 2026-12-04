(() => {
  const $=(selector)=>document.querySelector(selector);
  const esc=(value)=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch]));
  const key="kun-gazetasi-tokens";
  const getTokens=()=>{try{return JSON.parse(sessionStorage.getItem(key)||"{}")}catch{return {}}};
  const saveTokens=value=>{sessionStorage.setItem(key,JSON.stringify(value));};
  const clearTokens=()=>sessionStorage.removeItem(key);
  const nextPath=(fallback="/profile/")=>{const raw=new URLSearchParams(location.search).get("next");if(!raw||!raw.startsWith("/")||raw.startsWith("//"))return fallback;const target=new URL(raw,location.origin);return target.origin===location.origin?`${target.pathname}${target.search}${target.hash}`:fallback};
  const errorText=(payload,status)=>payload?.detail||Object.entries(payload||{}).map(([k,v])=>`${k}: ${Array.isArray(v)?v.join(" "):v}`).join("\n")||`Server xatosi (${status}).`;
  async function request(path,options={},refresh=true){
    const tokens=getTokens(),headers=new Headers(options.headers||{});
    if(tokens.access)headers.set("Authorization",`Bearer ${tokens.access}`);
    if(options.body&&!(options.body instanceof FormData))headers.set("Content-Type","application/json");
    const response=await fetch(`/api${path}`,{...options,headers});
    if(response.status===401&&refresh&&tokens.refresh&&path!=="/auth/refresh/"){
      const r=await fetch("/api/auth/refresh/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({refresh:tokens.refresh})});
      if(r.ok){const next=await r.json();saveTokens({access:next.access,refresh:next.refresh||tokens.refresh});return request(path,options,false)}
      clearTokens();
    }
    let data=null;try{data=await response.json()}catch{}
    if(!response.ok)throw new Error(errorText(data,response.status));
    return data;
  }
  function formError(form,message){const box=form.querySelector(".form-error");box.textContent=message;box.hidden=false;}
  const page=document.body.dataset.page;
  if(page==="login"){
    const notice=sessionStorage.getItem("kun-gazetasi-auth-notice");
    if(notice){const box=$("#auth-notice");box.textContent=notice;box.hidden=false;sessionStorage.removeItem("kun-gazetasi-auth-notice")}
    $("#login-form").addEventListener("submit",async event=>{
      event.preventDefault();const form=event.currentTarget,button=form.querySelector("button");button.disabled=true;
      try{const data=await request("/auth/login/",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(form)))});saveTokens({access:data.access,refresh:data.refresh});location.assign(nextPath())}
      catch(error){formError(form,error.message);button.disabled=false}
    });
  }
  if(page==="register"){
    $("#register-form").addEventListener("submit",async event=>{
      event.preventDefault();const form=event.currentTarget,button=form.querySelector("button");button.disabled=true;
      try{await request("/auth/register/",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(form)))});sessionStorage.setItem("kun-gazetasi-auth-notice","Hisobingiz yaratildi. Endi tizimga kirishingiz mumkin.");location.assign(`/login/?next=${encodeURIComponent(nextPath())}`)}
      catch(error){formError(form,error.message);button.disabled=false}
    });
  }
  async function loadProfile(){
    if(!getTokens().access){sessionStorage.setItem("kun-gazetasi-auth-notice","Profilni ko‘rish uchun avval tizimga kiring.");location.assign(`/login/?next=${encodeURIComponent(location.pathname)}`);return}
    try{
      const profile=await request("/profile/");
      const initial=esc((profile.full_name||profile.username||"K").slice(0,1));
      const avatar=`<img id="profile-avatar-image" class="profile-avatar-image" src="${profile.avatar?esc(profile.avatar):""}" alt="Profil rasmi" ${profile.avatar?"":"hidden"}><span id="profile-avatar-fallback" ${profile.avatar?"hidden":""}>${initial}</span>`;
      $("#profile-content").innerHTML=`<div class="profile-head"><div class="profile-avatar">${avatar}</div><div><span class="eyebrow">SHAXSIY HISOB</span><h1>${esc(profile.full_name||profile.username)}</h1><p>@${esc(profile.username)}</p></div><button class="quiet-button" id="logout-button" type="button">Chiqish</button></div><div class="profile-grid"><section class="profile-card"><div class="section-heading"><h2>Shaxsiy ma’lumotlar</h2></div><form class="account-form" id="profile-form"><label>Ism-familiya<input name="full_name" value="${esc(profile.full_name)}" autocomplete="name"></label><label>Elektron pochta<input value="${esc(profile.email)}" readonly><span class="field-help">Email manzilini hozircha o‘zgartirib bo‘lmaydi.</span></label><label>Telefon raqami<input name="phone" value="${esc(profile.phone)}" type="tel" autocomplete="tel"></label><label>Profil rasmi<input name="avatar" type="file" accept="image/*"><span class="field-help">JPG, PNG yoki WebP rasm tanlang.</span></label><div class="form-error" hidden></div><div class="form-success" hidden></div><button class="form-submit" type="submit">O‘zgarishlarni saqlash <span>→</span></button></form></section><section class="profile-card"><div class="section-heading"><h2>Parolni yangilash</h2></div><form class="account-form" id="password-form"><label>Joriy parol<input name="old_password" type="password" autocomplete="current-password" required></label><label>Yangi parol<input name="new_password" type="password" autocomplete="new-password" required minlength="8"></label><label>Yangi parolni takrorlang<input name="new_password2" type="password" autocomplete="new-password" required minlength="8"></label><div class="form-error" hidden></div><div class="form-success" hidden></div><button class="form-submit" type="submit">Parolni yangilash <span>→</span></button></form></section></div>`;
      $("#profile-loading").hidden=true;$("#profile-content").hidden=false;
      $("#logout-button").addEventListener("click",logout);$("#profile-form").addEventListener("submit",saveProfile);$("#password-form").addEventListener("submit",changePassword);
      $("#profile-avatar-image").addEventListener("error",()=>{$("#profile-avatar-image").hidden=true;$("#profile-avatar-fallback").hidden=false});
      $("#profile-form [name=avatar]").addEventListener("change",event=>{
        const file=event.currentTarget.files?.[0];if(!file)return;
        const reader=new FileReader();reader.onload=()=>{$("#profile-avatar-image").src=reader.result;$("#profile-avatar-image").hidden=false;$("#profile-avatar-fallback").hidden=true};reader.readAsDataURL(file);
      });
    }catch(error){const loading=$("#profile-loading");loading.textContent=`Profilni yuklab bo‘lmadi: ${error.message}`;}
  }
  async function saveProfile(event){event.preventDefault();const form=event.currentTarget,button=form.querySelector("button");button.disabled=true;try{const result=await request("/profile/",{method:"PATCH",body:new FormData(form)});const success=form.querySelector(".form-success");success.textContent="Profil ma’lumotlari saqlandi.";success.hidden=false;$(".profile-head h1").textContent=result.full_name||result.username;if(result.avatar){$("#profile-avatar-image").src=result.avatar;$("#profile-avatar-image").hidden=false;$("#profile-avatar-fallback").hidden=true}}catch(error){formError(form,error.message)}finally{button.disabled=false}}
  async function changePassword(event){event.preventDefault();const form=event.currentTarget,button=form.querySelector("button");button.disabled=true;try{await request("/change-password/",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(form)))});form.reset();const success=form.querySelector(".form-success");success.textContent="Parol muvaffaqiyatli yangilandi.";success.hidden=false}catch(error){formError(form,error.message)}finally{button.disabled=false}}
  async function logout(){const tokens=getTokens();try{if(tokens.refresh)await request("/auth/logout/",{method:"POST",body:JSON.stringify({refresh:tokens.refresh})},false)}catch{}clearTokens();location.assign("/")}
  if(page==="profile")loadProfile();
})();
