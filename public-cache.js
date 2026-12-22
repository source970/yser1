const prefix = 'horizon-public-v1:';
const limit = 1500000;
export function cachedPublic(name, fallback) {
  try { return JSON.parse(localStorage.getItem(prefix+name)) ?? fallback; } catch { return fallback; }
}
export function savePublic(name, value) {
  try { const json=JSON.stringify(value); if(json.length<=limit) localStorage.setItem(prefix+name,json); else localStorage.removeItem(prefix+name); } catch { /* Storage unavailable: live mode still works. */ }
}
export function publicProduct(p) {
  const fields=['docId','id','name','description','category','categoryLabel','materialType','image','price','oldPrice','discount','stock','rating','reviews','badge','color','icon','active','createdAt'];
  const result=Object.fromEntries(fields.filter(k=>p[k]!==undefined).map(k=>[k,p[k]]));
  if(Array.isArray(p.variants)) result.variants=p.variants.map(v=>Object.fromEntries(['id','name','color','image','stock'].filter(k=>v[k]!==undefined).map(k=>[k,v[k]])));
  return result;
}
