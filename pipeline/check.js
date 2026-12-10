global.window = {};
require('/home/ubuntu/bdaymap/data.js');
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
const coords = D.offers.flatMap(o => o.points).map(p => p.ll);
console.log('points', coords.length, 'out of tw:', coords.filter(c => c[0] < 21.5 || c[0] > 25.6 || c[1] < 119 || c[1] > 122.5).length);
