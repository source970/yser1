import { db, doc, onSnapshot } from './firebase.js?v=horizon-offline-v1';
import { cachedPublic, savePublic } from './public-cache.js?v=1';

const root = document.querySelector('#storeBanners');
const viewport = document.querySelector('#bannerViewport');
const slides = document.querySelector('#bannerSlides');
const dots = document.querySelector('#bannerDots');
const previous = document.querySelector('#bannerPrev');
const next = document.querySelector('#bannerNext');
let banners = [], active = 0, timer, transitionTimer, startX = null, moving = false, generation = 0, signature = '';

function schedule() {
  clearTimeout(timer);
  if (banners.length > 1 && !document.hidden) timer = setTimeout(() => move(1), 5000);
}
function image(index) {
  const img = document.createElement('img');
  img.className = 'banner-slide'; img.src = banners[index].url; img.alt = `إعلان ${index + 1}`;
  if (Math.abs((banners[index].ratio || 0) - 2.35) < .02) img.classList.add('banner-standard');
  img.draggable = false; img.fetchPriority = 'high'; img.decoding = 'async';
  return img;
}
function renderDots() {
  dots.replaceChildren(...banners.map((_, index) => {
    const button = document.createElement('button'); button.type = 'button';
    button.setAttribute('aria-label', `عرض الإعلان ${index + 1}`);
    button.setAttribute('aria-current', String(index === active)); button.classList.toggle('active', index === active);
    button.onclick = () => move(1, index); return button;
  }));
  previous.hidden = next.hidden = dots.hidden = banners.length < 2;
}
function move(direction, target = (active + direction + banners.length) % banners.length) {
  if (moving || banners.length < 2 || target === active) return;
  clearTimeout(timer); moving = true;
  const outgoing = slides.firstElementChild, incoming = image(target);
  const suffix = direction === 1 ? 'next' : 'prev';
  outgoing.classList.add(`exit-${suffix}`); incoming.classList.add(`enter-${suffix}`); slides.append(incoming);
  active = target; renderDots();
  transitionTimer = setTimeout(() => { slides.replaceChildren(incoming); incoming.classList.remove(`enter-${suffix}`); moving = false; schedule(); }, 520);
}
async function update(raw) {
  const candidates = (Array.isArray(raw) ? raw : []).filter(item => item && typeof item.url === 'string' && /^(https?:\/\/|data:image\/)/i.test(item.url)).slice(0, 6);
  const nextSignature = JSON.stringify(candidates.map(item => item.url));
  if (nextSignature === signature) return;
  signature = nextSignature;
  const currentGeneration = ++generation;
  clearTimeout(timer); clearTimeout(transitionTimer); moving = false;
  banners = []; active = 0; root.hidden = true; slides.replaceChildren(); renderDots();
  // Start the first image immediately; each later image becomes selectable as soon as it loads.
  const loaded = new Map();
  const load = (item, index) => new Promise(resolve => {
    const img = new Image(); const timeout = setTimeout(() => { img.onload = img.onerror = null; resolve(); }, 12000);
    img.fetchPriority = index === 0 ? 'high' : 'low';
    img.onload = () => { clearTimeout(timeout); resolve({...item,ratio:img.naturalWidth/img.naturalHeight}); }; img.onerror = () => { clearTimeout(timeout); resolve(); }; img.src = item.url;
  });
  const publish = () => {
    if (currentGeneration !== generation) return;
    const shown = banners[active];
    banners = [...loaded.entries()].sort((a,b)=>a[0]-b[0]).map(([,item])=>item);
    active = shown ? Math.max(0,banners.indexOf(shown)) : 0;
    if (root.hidden && banners.length) { root.hidden = false; slides.replaceChildren(image(active)); }
    renderDots(); schedule();
  };
  if (!candidates.length) return;
  await Promise.all(candidates.map((item,index)=>load(item,index).then(result=>{if(result){loaded.set(index,result);publish();}})));
}
next.onclick = () => move(1); previous.onclick = () => move(-1);
viewport.addEventListener('pointerdown', event => { startX = event.clientX; });
viewport.addEventListener('pointerup', event => { if (startX === null) return; const delta = event.clientX - startX; startX = null; if (Math.abs(delta) >= 40) move(delta > 0 ? 1 : -1); });
viewport.addEventListener('pointercancel', () => { startX = null; });
document.addEventListener('visibilitychange', schedule);
if(!navigator.onLine) update(cachedPublic('banners',[]));
window.addEventListener('offline',()=>update(cachedPublic('banners',[])));
onSnapshot(doc(db, 'settings', 'store'), {includeMetadataChanges:true}, snapshot => {
  if(snapshot.metadata?.fromCache) { if(!navigator.onLine) update(cachedPublic('banners',[])); return; }
  const items=(snapshot.data()?.bannerImages || []).filter(item=>item&&typeof item.url==='string').slice(0,6).map(({url})=>({url}));
  savePublic('banners',items); update(items);
}, error => { console.warn('تعذر تحميل الإعلانات', error); if(!navigator.onLine) update(cachedPublic('banners',[])); });
