const fs = require('fs');
global.window = {};
eval(fs.readFileSync('/home/ubuntu/bdaymap/data.js', 'utf8'));
const D = window.BDAY_DATA;
const REF = [25.0478, 121.517];
const hav = (a, b) => {
  const R = 6371, dLa = (b[0] - a[0]) * Math.PI / 180, dLo = (b[1] - a[1]) * Math.PI / 180;
  const la1 = a[0] * Math.PI / 180, la2 = b[0] * Math.PI / 180;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};
const rows = [];
for (const o of D.offers) {
  if (!o.points.length) continue;
  const near = o.points.map(p => ({ p, d: hav(REF, p.ll) })).sort((a, b) => a.d - b.d)[0];
  const spread = Math.max(...o.points.map(p => hav(o.points[0].ll, p.ll)));
  rows.push({ brand: o.brand, n: o.points.length, d: near.d, name: near.p.n, addr: near.p.addr || '', spread });
}
rows.sort((a, b) => a.d - b.d);
console.log('== 離台北車站最近的 45 筆 ==');
for (const r of rows.slice(0, 45)) console.log(`${r.d.toFixed(2)}km | ${r.brand} (${r.n}) | ${r.name} | ${r.addr.slice(0, 30)}`);
console.log('\n== 名稱與品牌不符的門市（可能誤抓）==');
const norm = s => (s || '').replace(/\s/g, '');
let bad = 0;
for (const o of D.offers) {
  const b = norm(o.brand).slice(0, 2);
  for (const p of o.points) {
    if (!norm(p.n).includes(b) && o.points.length < 3) {
      console.log(`${o.brand} -> ${p.n} | ${p.addr}`);
      bad++;
    }
  }
}
console.log('suspicious', bad);
