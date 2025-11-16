/* script.js - client side logic to fetch from GNews and power the demo */

/*
  IMPORTANT:
  - Replace YOUR_GNEWS_API_KEY with your gnews.io API key.
  - GNews CORS policy may block client-side requests. If you see CORS errors, run a small server-side proxy
    or use a serverless function to request GNews and forward results to the frontend.
*/

const API_KEY = "3051d09ada164e76859d6de90f9c16db"; // <<-- replace this
const API_BASE = "https://9to5mac.com/2025/09/30/m5-chip-leak-reveals-apple-has-big-gains-coming-in-key-area/";

const state = {
  autoRotate: true,
  currentIndex: 0,
  carouselTimer: null,
  articles: []
};

document.addEventListener("DOMContentLoaded", ()=> {
  document.getElementById("year").textContent = new Date().getFullYear();

  setupTheme();
  setupHeaderBehavior();
  setupControls();
  fetchAndRender(); // initial load
  window.addEventListener("scroll", handleParallax);
});

function setupTheme(){
  const checkbox = document.getElementById("themeCheckbox");
  checkbox.addEventListener("change", ()=> {
    document.body.classList.toggle("light", checkbox.checked);
    localStorage.setItem("pn_theme_light", checkbox.checked ? "1": "0");
  });
  // restore
  const pref = localStorage.getItem("pn_theme_light");
  if(pref === "1"){ checkbox.checked = true; document.body.classList.add("light") }
}

function setupHeaderBehavior(){
  const header = document.getElementById("mainHeader");
  let lastY = 0;
  window.addEventListener("scroll", ()=> {
    const y = window.scrollY;
    if(y > 80) header.classList.add("shrink");
    else header.classList.remove("shrink");

    // animated nav links active on scroll
    const links = document.querySelectorAll(".nav-link");
    links.forEach(l => {
      const target = document.querySelector(l.getAttribute("href"));
      if(!target) return;
      const rect = target.getBoundingClientRect();
      if(rect.top <= 120 && rect.bottom >= 120) l.style.color = "var(--text)";
      else l.style.color = "var(--muted)";
    });
    lastY = y;
  });
}

function setupControls(){
  document.getElementById("searchBtn").addEventListener("click", ()=> {
    fetchAndRender();
  });
  document.getElementById("nextBtn").addEventListener("click", ()=> rotateCarousel(1));
  document.getElementById("prevBtn").addEventListener("click", ()=> rotateCarousel(-1));
  // auto rotate
  startAutoRotate();
}

function getFilters(){
  return {
    q: document.getElementById("searchInput").value.trim(),
    country: document.getElementById("countrySelect").value,
    lang: document.getElementById("langSelect").value,
    topic: document.getElementById("categorySelect").value
  };
}

async function fetchAndRender(){
  const f = getFilters();
  // construct query params for GNews
  // GNews supports: q, lang, country, topic, max, token
  const params = new URLSearchParams();
  if(f.q) params.append("q", f.q);
  if(f.lang) params.append("lang", f.lang);
  if(f.country) params.append("country", f.country);
  if(f.topic) params.append("topic", f.topic);
  params.append("token", API_KEY);
  params.append("max", "20");

  const url = `${API_BASE}/top-headlines?${params.toString()}`;
  try {
    const res = await fetch(url);
    if(!res.ok) throw new Error("Network response not ok: " + res.status);
    const data = await res.json();
    state.articles = data.articles || [];
    renderAll();
  } catch (err) {
    console.error("Fetch error:", err);
    // local demo fallback with placeholder content
    state.articles = generateDemoArticles();
    renderAll();
  }
}

function renderAll(){
  renderHero();
  renderTrending();
  renderCarousel();
  renderArticlesGrid();
  startAutoRotate(); // restart rotation with new data
}

function renderHero(){
  const first = state.articles[0];
  if(!first) return;
  document.getElementById("headlineTitle").textContent = first.title;
  document.getElementById("headlineDesc").textContent = first.description || first.content || "";
}

function renderTrending(){
  const container = document.getElementById("trendingList");
  container.innerHTML = "";
  const trending = state.articles.slice(0,6);
  trending.forEach(a=>{
    const card = document.createElement("div");
    card.className = "trending-card fade-in";
    card.innerHTML = `
      <img loading="lazy" src="${a.image || 'https://via.placeholder.com/600x400'}" alt="">
      <h3>${escapeHtml(a.title)}</h3>
      <div class="meta">${new Date(a.publishedAt).toLocaleString()} • ${a.source.name}</div>
    `;
    container.appendChild(card);
  });
}

function renderCarousel(){
  const inner = document.getElementById("carouselInner");
  inner.innerHTML = "";
  const items = state.articles.slice(0,5);
  items.forEach(a=>{
    const item = document.createElement("div");
    item.className = "carousel-item";
    item.innerHTML = `
      <img loading="lazy" src="${a.image || 'https://via.placeholder.com/800x500'}" alt="">
      <div>
        <h3>${escapeHtml(a.title)}</h3>
        <p class="meta">${new Date(a.publishedAt).toLocaleString()} • ${a.source.name}</p>
        <p>${escapeHtml(a.description || a.content || '').slice(0,300)}</p>
        <p><a href="${a.url}" target="_blank" rel="noopener noreferrer">Read full article →</a></p>
      </div>
    `;
    inner.appendChild(item);
  });
  // reset index
  state.currentIndex = 0;
  inner.style.transform = `translateX(0%)`;
}

function rotateCarousel(delta){
  const inner = document.getElementById("carouselInner");
  const count = inner.children.length || 1;
  state.currentIndex = (state.currentIndex + delta + count) % count;
  inner.style.transform = `translateX(-${state.currentIndex * 100}%)`;
}

function startAutoRotate(){
  if(state.carouselTimer) clearInterval(state.carouselTimer);
  state.carouselTimer = setInterval(()=> {
    if(state.autoRotate) rotateCarousel(1);
  }, 5000);
}

/* Articles grid (list view) */
function renderArticlesGrid(){
  const container = document.getElementById("articles");
  container.innerHTML = "";
  state.articles.forEach(a=>{
    const el = document.createElement("article");
    el.className = "article fade-in";
    el.innerHTML = `
      <img loading="lazy" src="${a.image || 'https://via.placeholder.com/800x450'}" alt="">
      <h3>${escapeHtml(a.title)}</h3>
      <div class="meta">${new Date(a.publishedAt).toLocaleString()} • ${a.source.name}</div>
      <p>${escapeHtml(a.description || a.content || '').slice(0,200)}</p>
      <p><a href="${a.url}" target="_blank" rel="noopener noreferrer">Open →</a></p>
    `;
    container.appendChild(el);
  });
}

/* Parallax effect */
function handleParallax(){
  const sc = window.scrollY;
  const back = document.querySelector(".layer-back");
  const mid = document.querySelector(".layer-mid");
  if(back) back.style.transform = `translateY(${sc * 0.06}px)`;
  if(mid) mid.style.transform = `translateY(${sc * 0.12}px)`;
}

/* small utility */
function escapeHtml(s){
  if(!s) return "";
  return s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}

/* demo data fallback */
function generateDemoArticles(){
  const now = new Date().toISOString();
  return Array.from({length:8}).map((_,i)=>({
    title:`Demo Headline ${i+1} — Exclusive`,
    description:"This is placeholder content to demo the layout. Replace with live GNews API results by setting your API key.",
    content:"Demo content",
    url:"#",
    image:"https://via.placeholder.com/800x450?text=News+"+(i+1),
    publishedAt: now,
    source:{name:"DemoSource"}
  }));
}
