// 快速概況：筆數、離台北車站最近的幾筆、境外座標數
// 用法：cd pipeline && node check.js
const fs = require('fs');
const path = require('path');

global.window = {};
require(path.join(__dirname, '..', 'data.js'));
const D = window.BDAY_DATA;
console.log('offers', D.offers.length);

const R = 6371, rad = x => x * Math.PI / 180;
function hav(a, b) {
  const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const ref = [25.0478, 121.517];
const rows = D.offers.map(o => {
  let best = null;
  o.points.forEach(p => { const d = hav(ref, p.ll); if (best === null || d < best.d) best = { d, n: p.n }; });
  return { b: o.brand, d: best ? +best.d.toFixed(2) : null, n: best ? best.n : '-' };
}).sort((a, b) => (a.d === null ? 9e9 : a.d) - (b.d === null ? 9e9 : b.d));
rows.slice(0, 8).forEach(r => console.log(r.b, r.d, r.n));
console.log('no points:', rows.filter(r => r.d === null).map(r => r.b).join(', '));

// 主島框 + 離島例外（金門、馬祖、澎湖）
const islands = ['金門', '連江', '馬祖', '澎湖'];
const pts = D.offers.flatMap(o => o.points.map(p => ({ p, brand: o.brand })));
const out = pts.filter(({ p }) => {
  const [lat, lng] = p.ll;
  const inBox = lat >= 21.8 && lat <= 25.4 && lng >= 119.4 && lng <= 122.1;
  return !inBox && !islands.some(k => (p.addr || '').includes(k));
});
console.log('points', pts.length, 'out of tw:', out.length);
out.slice(0, 10).forEach(({ p, brand }) => console.log('  ', brand, p.n, p.ll.join(','), p.addr || ''));
