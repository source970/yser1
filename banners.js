import { db, doc, onSnapshot } from './firebase.js?v=20260803-stock-3';

const root = document.querySelector('#storeBanners');
const viewport = document.querySelector('#bannerViewport');
const slides = document.querySelector('#bannerSlides');
const dots = document.querySelector('#bannerDots');
const previous = document.querySelector('#bannerPrev');
const next = document.querySelector('#bannerNext');
let banners = [], active = 0, timer, transitionTimer, startX = null, moving = false, generation = 0;

function schedule() {
  clearTimeout(timer);
  if (banners.length > 1 && !document.hidden) timer = setTimeout(() => move(1), 5000);
}
function image(index) {
  const img = document.createElement('img');
  img.className = 'banner-slide'; img.src = banners[index].url; img.alt = `إعلان ${index + 1}`;
  img.draggable = false;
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
  transitionTimer = setTimeout(() => { slides.replaceChildren(incoming); incoming.className = 'banner-slide'; moving = false; schedule(); }, 520);
}
async function update(raw) {
  const currentGeneration = ++generation;
  const candidates = (Array.isArray(raw) ? raw : []).filter(item => item && typeof item.url === 'string' && /^(https?:\/\/|data:image\/)/i.test(item.url)).slice(0, 6);
  const usable = await Promise.all(candidates.map(item => new Promise(resolve => {
    const img = new Image(); const timeout = setTimeout(() => resolve(null), 8000);
    img.onload = () => { clearTimeout(timeout); resolve(item); }; img.onerror = () => { clearTimeout(timeout); resolve(null); }; img.src = item.url;
  })));
  if (currentGeneration !== generation) return;
  clearTimeout(timer); clearTimeout(transitionTimer); moving = false; banners = usable.filter(Boolean); active = 0;
  root.hidden = banners.length === 0; slides.replaceChildren(...(banners.length ? [image(0)] : [])); renderDots(); schedule();
}
next.onclick = () => move(1); previous.onclick = () => move(-1);
viewport.addEventListener('pointerdown', event => { startX = event.clientX; });
viewport.addEventListener('pointerup', event => { if (startX === null) return; const delta = event.clientX - startX; startX = null; if (Math.abs(delta) >= 40) move(delta > 0 ? 1 : -1); });
viewport.addEventListener('pointercancel', () => { startX = null; });
document.addEventListener('visibilitychange', schedule);
onSnapshot(doc(db, 'settings', 'store'), snapshot => update(snapshot.data()?.bannerImages), error => { console.warn('تعذر تحميل الإعلانات', error); });
