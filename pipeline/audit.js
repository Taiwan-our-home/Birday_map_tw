// 資料健檢：座標範圍、重複 id、重複品牌、名稱與品牌不符
// 用法：cd pipeline && node audit.js
const fs = require('fs');
const path = require('path');

global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8'));
const D = window.BDAY_DATA;
const REF = [25.0478, 121.517];

// 主島範圍；金門（118.4°E）、馬祖（119.9°E）不在框內，改由地址判斷放行
const BOX = { lat: [21.8, 25.4], lng: [119.4, 122.1] };
const ISLANDS = ['金門', '連江', '馬祖', '澎湖'];

const hav = (a, b) => {
  const R = 6371, dLa = (b[0] - a[0]) * Math.PI / 180, dLo = (b[1] - a[1]) * Math.PI / 180;
  const la1 = a[0] * Math.PI / 180, la2 = b[0] * Math.PI / 180;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};

const brandKey = s => (s || '')
  .replace(/[\s'\u2019\u2018"\u201c\u201d()\uff08\uff09\-\u30fb\u00b7\uff0e.,\u3001/|+&]/g, '')
  .toLowerCase();

let errors = 0;

// ---- 1. 重複 id ----
const idCount = {};
for (const o of D.offers) idCount[o.id] = (idCount[o.id] || 0) + 1;
const dupIds = Object.keys(idCount).filter(k => idCount[k] > 1);
console.log('== 重複 id ==');
if (dupIds.length) {
  errors += dupIds.length;
  for (const id of dupIds) {
    const names = D.offers.filter(o => o.id === id).map(o => o.brand).join(' / ');
    console.log(`  ${id} × ${idCount[id]} → ${names}`);
  }
} else console.log('  無');

// ---- 2. 重複品牌（直引號／彎引號、全半形括號視為同一個品牌）----
const brandMap = {};
for (const o of D.offers) {
  const k = brandKey(o.brand);
  (brandMap[k] = brandMap[k] || []).push(o);
}
const dupBrands = Object.values(brandMap).filter(a => a.length > 1);
console.log('== 重複品牌（同品牌多筆，需確認是否為不同方案）==');
if (dupBrands.length) {
  for (const a of dupBrands) console.log('  ' + a.map(o => `${o.brand}(${o.id})`).join(' / '));
} else console.log('  無');

// ---- 3. 座標範圍 ----
console.log('== 座標落在台灣範圍外 ==');
const outside = [];
for (const o of D.offers) {
  for (const p of o.points) {
    const [lat, lng] = p.ll;
    const inBox = lat >= BOX.lat[0] && lat <= BOX.lat[1] && lng >= BOX.lng[0] && lng <= BOX.lng[1];
    if (inBox) continue;
    if (ISLANDS.some(k => (p.addr || '').includes(k))) continue; // 金門／馬祖／澎湖
    outside.push(`${o.brand} → ${p.n} | ${p.ll.join(',')} | ${p.addr || ''}`);
  }
}
if (outside.length) {
  errors += outside.length;
  outside.forEach(x => console.log('  ' + x));
} else console.log('  無');

// ---- 4. 名稱與品牌不符（單店或少量門市時，可能是誤抓）----
console.log('== 名稱與品牌不符的門市（可能誤抓）==');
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

// ---- 4b. 會員入會連結（需 https、要有按鈕文字；不需會員的優惠不該有）----
console.log('== 會員入會連結 ==');
const badJoin = [];
for (const o of D.offers) {
  if (o.joinUrl) {
    if (!/^https:\/\//.test(o.joinUrl)) badJoin.push(`${o.brand}(${o.id}) joinUrl 非 https`);
    if (!o.joinLabel) badJoin.push(`${o.brand}(${o.id}) 缺 joinLabel`);
    if (o.tags.indexOf('member') === -1) badJoin.push(`${o.brand}(${o.id}) 有 joinUrl 但沒有 member 標籤`);
  } else if (o.tags.indexOf('member') !== -1) {
    // 待補屬正常狀態，只列出筆數
  }
}
errors += badJoin.length;
badJoin.forEach(x => console.log('  ' + x));
const nJoin = D.offers.filter(o => o.joinUrl).length;
const nPending = D.offers.filter(o => o.tags.indexOf('member') !== -1 && !o.joinUrl).length;
console.log(`  有入會連結 ${nJoin} 筆｜待補 ${nPending} 筆`);


// ---- 4c. 資料字元與連結 scheme（防 HTML 注入：欄位含 <>" 或非 http/https 連結直接 fail）----
console.log('== 資料字元／連結 scheme ==');
const badChar = [];
const httpLinks = [];
const checkField = (where, v) => { if (typeof v === 'string' && /[<>"]/.test(v)) badChar.push(where + ' 含 <>"'); };
for (const c of D.cats || []) { checkField('cat ' + c.id, c.label); checkField('cat ' + c.id, c.emoji); checkField('cat ' + c.id, c.color); }
for (const o of D.offers) {
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(o.id)) badChar.push(o.id + ' id 格式不符');
  for (const f of ['brand', 'offer', 'cond', 'srcLabel', 'joinLabel', 'joinNote', 'note', 'region']) checkField(o.id + '.' + f, o[f]);
  for (const f of ['srcUrl', 'joinUrl']) {
    if (!o[f]) continue;
    if (!/^https?:\/\//i.test(o[f])) badChar.push(o.id + '.' + f + ' scheme 非 http/https');
    else if (/^http:\/\//i.test(o[f])) httpLinks.push(o.id + '.' + f + ' ' + o[f]);
  }
  if (o.menu) {
    checkField(o.id + '.menu.label', o.menu.label);
    if (!/^https?:\/\//i.test(o.menu.url || '')) badChar.push(o.id + '.menu.url scheme 非 http/https');
    else if (/^http:\/\//i.test(o.menu.url)) httpLinks.push(o.id + '.menu.url ' + o.menu.url);
    if (['官方菜單', '官方商品', '官方票價'].indexOf(o.menu.label) === -1) badChar.push(o.id + '.menu.label 不合法');
  }
  for (const pt of o.points) { checkField(o.id + ' 店名', pt.n); checkField(o.id + ' 地址', pt.addr); }
}
errors += badChar.length;
badChar.forEach(x => console.log('  ' + x));
console.log('  http 連結（已知，官網不支援 https 才保留）' + httpLinks.length + ' 筆');
httpLinks.forEach(x => console.log('    ' + x));
if (!badChar.length) console.log('  無注入字元、scheme 皆合法');

// ---- 5. 概況 ----
const rows = [];
for (const o of D.offers) {
  if (!o.points.length) continue;
  const near = o.points.map(p => ({ p, d: hav(REF, p.ll) })).sort((a, b) => a.d - b.d)[0];
  const spread = Math.max(...o.points.map(p => hav(o.points[0].ll, p.ll)));
  rows.push({ brand: o.brand, n: o.points.length, d: near.d, name: near.p.n, addr: near.p.addr || '', spread });
}
rows.sort((a, b) => a.d - b.d);
console.log('\n== 離台北車站最近的 45 筆 ==');
for (const r of rows.slice(0, 45)) console.log(`${r.d.toFixed(2)}km | ${r.brand} (${r.n}) | ${r.name} | ${r.addr.slice(0, 30)}`);

const points = D.offers.reduce((s, o) => s + o.points.length, 0);
console.log(`\nsummary: offers ${D.offers.length} | points ${points} | no points ${D.offers.filter(o => !o.points.length).length} | errors ${errors}`);
process.exitCode = errors ? 1 : 0;
