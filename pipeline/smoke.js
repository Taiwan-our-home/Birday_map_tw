const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' });
const { window } = dom;

let markerCount = 0;
const mv = {}; // 記錄 app 最後一次 map.setView 的參數
const layer = () => ({
  addTo() { return this; }, clearLayers() { this.cleared = true; },
  eachLayer() {}, addLayer() {}, zoomToShowLayer(m, cb) { if (cb) cb(); }, cleared: false
});

window.L = {
  map: () => ({
    _view: { center: [25, 121], zoom: 12 },
    setView(c, z) { const la = Array.isArray(c) ? c[0] : c.lat; const ln = Array.isArray(c) ? c[1] : c.lng; mv.setView = { center: { lat: la, lng: ln }, zoom: z }; this._view = { center: [la, ln], zoom: z }; return this; },
    getCenter() { return { lat: this._view.center[0], lng: this._view.center[1] }; },
    getBounds() { const c = this._view.center; return { getNorth: () => c[0] + 0.05, getSouth: () => c[0] - 0.05, getEast: () => c[1] + 0.05, getWest: () => c[1] - 0.05 }; },
    containerPointToLatLng() { return { lat: this._view.center[0] - 0.05, lng: this._view.center[1] }; },
    on() {}, flyTo() {}, closePopup() {}, panBy() {}, getZoom() { return this._view.zoom; },
    eachLayer() {}, addLayer() {}, invalidateSize() {}, getContainer() { return window.document.getElementById('map'); },
    project() { return { x: 0, y: 0, add(o) { return { x: this.x + o[0], y: this.y + o[1] }; } }; },
    unproject() { return [25.0478, 121.517]; },
    getSize() { return { x: 390, y: 400 }; }
  }),
  tileLayer: () => ({ addTo() { return this; } }),
  layerGroup: () => layer(),
  markerClusterGroup: () => layer(),
  point: (a, b) => [a, b],
  marker: (ll, opts) => {
    markerCount++;
    return { options: opts, addTo() { return this; }, bindPopup() { return this; }, on() { return this; }, openPopup() {} };
  },
  circleMarker: () => ({ bindTooltip() { return this; }, addTo() { return this; } }),
  divIcon: (o) => o,
  control: { zoom: () => ({ addTo() {} }) }
};

window.eval(fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8'));
window.eval(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'));

const cards = window.document.querySelectorAll('.card');
console.log('cards', cards.length);
console.log('pins', markerCount);
console.log('first card', cards[0] && cards[0].querySelector('h3').textContent, '|', cards[0] && cards[0].querySelector('.dist').textContent);
console.log('title', window.document.getElementById('listTitle').textContent);
console.log('sub', window.document.getElementById('listSub').textContent);

// filter: 甜點麵包
const chip = window.document.querySelector('[data-cat="dessert"]');
chip.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('after dessert filter', window.document.querySelectorAll('.card').length);

// tag filter: 免費
const free = window.document.querySelector('[data-tag="free"]');
free.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('dessert + free', window.document.querySelectorAll('.card').length);

// reset & click first card
window.document.querySelector('[data-cat="all"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
window.document.querySelector('[data-tag="free"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const c0 = window.document.querySelector('.card');
c0.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('selected', c0.classList.contains('is-sel'), c0.getAttribute('data-id'));
console.log('popup html has 導航', c0.querySelector('.card-offer').textContent.length > 0);

// branch list
const bc = window.document.querySelector('.card-count[data-branches]');
if (bc) {
  bc.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  const rows = window.document.querySelectorAll('#branchList .branch');
  console.log('branch rows', rows.length, '| title', window.document.getElementById('branchTitle').textContent);
  console.log('first addr', rows[0] && rows[0].querySelector('.branch-main span').textContent);
}

// ---------- 複選類型（OR 聯集） ----------
const D = window.BDAY_DATA.offers;
const countCat = (ids) => D.filter((o) => ids.indexOf(o.cat) !== -1 && o.points.length > 0).length;
const click = (sel) => window.document.querySelector(sel).dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
click('[data-cat="all"]');
click('[data-cat="hotpot"]');
const hotpotOnly = window.document.querySelectorAll('.card').length;
click('[data-cat="dessert"]');
const union = window.document.querySelectorAll('.card').length;
console.log('hotpot only', hotpotOnly, 'expected', countCat(['hotpot']));
console.log('hotpot + dessert union', union, 'expected', countCat(['hotpot', 'dessert']));
console.log('all chip pressed while multi', window.document.querySelector('[data-cat="all"]').getAttribute('aria-pressed'));
console.log('sub has 已選類型', /已選類型/.test(window.document.getElementById('listSub').textContent));
click('[data-cat="dessert"]'); // 再點一次取消
console.log('after un-toggle dessert', window.document.querySelectorAll('.card').length, 'expected', countCat(['hotpot']));
click('[data-cat="all"]');
console.log('after 全部', window.document.querySelectorAll('.card').length, 'expected', D.length,
  '| all pressed', window.document.querySelector('[data-cat="all"]').getAttribute('aria-pressed'));

// ---------- 會員入口 ----------
const withJoin = D.filter((o) => o.tags.indexOf('member') !== -1 && o.joinUrl)[0];
const noJoin = D.filter((o) => o.tags.indexOf('member') !== -1 && !o.joinUrl)[0];
const cardOf = (o) => window.document.querySelector('.card[data-id="' + o.id + '"]');
const a1 = cardOf(withJoin) && cardOf(withJoin).querySelector('.member-cta a.join-go');
const p1 = cardOf(noJoin) && cardOf(noJoin).querySelector('.member-cta.pending');
console.log('join CTA', !!a1, a1 && a1.getAttribute('href') === withJoin.joinUrl, a1 && a1.textContent.slice(0, 12));
console.log('pending CTA', !!p1, p1 && p1.textContent.indexOf('入會入口待補') !== -1);
const nonMember = D.filter((o) => o.tags.indexOf('member') === -1 && o.points.length)[0];
console.log('non-member has no CTA', !(cardOf(nonMember) && cardOf(nonMember).querySelector('.member-cta')));

// ---------- 回到剛剛瀏覽的位置 ----------
const backBtn = window.document.getElementById('backBtn');

const c1 = window.document.querySelector('.card');
const id1 = c1.getAttribute('data-id');
c1.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('back shown after open store', backBtn.hidden === false, '| sel', id1);
const savedView = '{"center":{"lat":25.0478,"lng":121.517},"zoom":14}'; console.log('before back view', JSON.stringify(mv.setView));
// 再點另一家：回到的仍是同一處
const c2 = window.document.querySelectorAll('.card')[5];
c2.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('at store', JSON.stringify(mv.setView));
backBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('restored same view after 2nd store', JSON.stringify(mv.setView) === savedView, JSON.stringify(mv.setView), savedView);
console.log('back hidden after restore', backBtn.hidden, '| no card selected', !window.document.querySelector('.card.is-sel'));

// ---------- 實用篩選＋已查證 ----------
click('[data-cat="all"]');
const practicalCount = (k) => D.filter((o) => (o.practical || []).indexOf(k) !== -1).length;
['noAdvanceJoin', 'solo', 'noId'].forEach((k) => {
  click('[data-practical="' + k + '"]');
  console.log('practical', k, window.document.querySelectorAll('.card').length, 'expected', practicalCount(k));
  click('[data-practical="' + k + '"]');
});
// AND 組合：一人也能用＋不用證件
click('[data-practical="solo"]');
click('[data-practical="noId"]');
const bothExpected = D.filter((o) => (o.practical || []).indexOf('solo') !== -1 && (o.practical || []).indexOf('noId') !== -1).length;
console.log('solo AND noId', window.document.querySelectorAll('.card').length, 'expected', bothExpected);
click('[data-practical="solo"]');
click('[data-practical="noId"]');
// 只看已查證：與資料中 verified 筆數一致（初始可能為 0，顯示空狀態）
click('[data-practical="verifiedOnly"]');
const verifiedExpected = D.filter((o) => o.verification && o.verification.status === 'verified').length;
console.log('verifiedOnly', window.document.querySelectorAll('.card').length, 'expected', verifiedExpected,
  '| empty state', !!window.document.querySelector('.empty'));
click('[data-practical="verifiedOnly"]');
console.log('after practical reset', window.document.querySelectorAll('.card').length, 'expected', D.length);
// 查證標示：有 verification 的卡片才有 badge，數量一致
const badgeExpected = D.filter((o) => o.verification).length;
console.log('ver badges', window.document.querySelectorAll('.ver-badge').length, 'expected', badgeExpected);

// ---------- 約省金額＋排序 ----------
const savingsExpected = D.filter((o) => o.savings).length;
console.log('savings badges', window.document.querySelectorAll('.savings-badge').length, 'expected', savingsExpected);
console.log('savings basis lines', window.document.querySelectorAll('.savings-basis').length, 'expected', savingsExpected);
click('[data-sort-savings="1"]');
const sortedCards = Array.from(window.document.querySelectorAll('.card'));
const amounts = sortedCards.map((el) => {
  const o = D.find((x) => x.id === el.getAttribute('data-id'));
  return o && o.savings ? o.savings.amount : -1;
});
// 有門市區與無門市區各自排序：整體檢查前段（有門市）遞減且 null 在該區最後
const withStoreN = D.filter((o) => o.points.length).length;
const head = amounts.slice(0, withStoreN);
let headSorted = true;
for (let i = 1; i < head.length; i++) if (head[i] > head[i - 1]) headSorted = false;
console.log('savings sort descending (with-store section)', headSorted, '| top amount', head[0],
  '| expected max', Math.max.apply(null, D.filter((o) => o.points.length && o.savings).map((o) => o.savings.amount)));
console.log('list title savings', window.document.getElementById('listTitle').textContent === '約省金額高→低');
// 與實用篩選疊加
click('[data-practical="solo"]');
console.log('savings sort + solo cards', window.document.querySelectorAll('.card').length, 'expected', practicalCount('solo'));
click('[data-practical="solo"]');
click('[data-sort-savings="1"]');
console.log('savings sort off, cards', window.document.querySelectorAll('.card').length, 'expected', D.length);

// ---------- 生日月模式 ----------
const monthSel = window.document.getElementById('monthSel');
console.log('month options', monthSel.options.length, 'expected 13');
console.log('no month panel initially', !window.document.querySelector('.month-panel'));
monthSel.value = '3';
monthSel.dispatchEvent(new window.Event('change', { bubbles: true }));
const panel = window.document.querySelector('.month-panel');
const memberN = D.filter((o) => o.tags.indexOf('member') !== -1).length;
const advanceN = D.filter((o) => o.advanceJoin).length;
console.log('month panel shown', !!panel, '| 3 月', panel && panel.textContent.indexOf('3 月壽星模式') !== -1);
console.log('panel counts', panel && panel.textContent.indexOf('共 ' + D.length + ' 筆') !== -1,
  panel && panel.textContent.indexOf('需會員的共 ' + memberN + ' 筆') !== -1,
  panel && panel.textContent.indexOf(advanceN + ' 筆明示要提前加入') !== -1);
console.log('cards unchanged in month mode', window.document.querySelectorAll('.card').length, 'expected', D.length);
console.log('localStorage saved', window.localStorage.getItem('bday-month') === '3');
// 篩選疊加：生日月 + 一人也能用
click('[data-practical="solo"]');
const soloN = D.filter((o) => (o.practical || []).indexOf('solo') !== -1).length;
console.log('month + solo cards', window.document.querySelectorAll('.card').length, 'expected', soloN,
  '| panel follows filter', window.document.querySelector('.month-panel').textContent.indexOf('共 ' + soloN + ' 筆') !== -1);
click('[data-practical="solo"]');
// 清除
window.document.getElementById('monthClear').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('panel cleared', !window.document.querySelector('.month-panel'),
  '| localStorage cleared', window.localStorage.getItem('bday-month') === null,
  '| cards', window.document.querySelectorAll('.card').length, 'expected', D.length);

// ---------- 「這個月來得及嗎」三組 ----------
// 口徑：ok＝practical noAdvanceJoin；advance＝advanceJoin；unknown＝其餘；三組加總＝總筆數
const okN = D.filter((o) => (o.practical || []).indexOf('noAdvanceJoin') !== -1).length;
const unknownN = D.length - okN - advanceN;
const curMonth = new Date().getMonth() + 1;
const intimeRow = window.document.getElementById('intimeRow');
console.log('intime row hidden without month', intimeRow.hidden === true);
monthSel.value = String(curMonth);
monthSel.dispatchEvent(new window.Event('change', { bubbles: true }));
const chipTxt = (b) => window.document.querySelector('[data-intime="' + b + '"]').textContent;
console.log('intime chips current month', intimeRow.hidden === false,
  '| ok', chipTxt('ok').indexOf('現在加還來得及') !== -1, chipTxt('ok').indexOf(String(okN)) !== -1,
  '| advance 可能來不及', chipTxt('advance').indexOf('需提前・可能來不及') !== -1, chipTxt('advance').indexOf(String(advanceN)) !== -1,
  '| unknown', chipTxt('unknown').indexOf('時機不明') !== -1, chipTxt('unknown').indexOf(String(unknownN)) !== -1,
  '| sum', okN + advanceN + unknownN, 'expected', D.length);
console.log('intime panel rule current', window.document.querySelector('.month-panel').textContent.indexOf('這個月才加可能來不及') !== -1,
  '| summary', window.document.getElementById('infoSummary').textContent.indexOf('可能來不及 ' + advanceN) !== -1);
click('[data-intime="ok"]');
console.log('intime ok cards', window.document.querySelectorAll('.card').length, 'expected', okN,
  '| counts unchanged while filtered', chipTxt('advance').indexOf(String(advanceN)) !== -1,
  '| clear btn', !!window.document.querySelector('[data-intime=""]'));
click('[data-intime="ok"]');
console.log('intime toggle off cards', window.document.querySelectorAll('.card').length, 'expected', D.length);
click('[data-intime="advance"]');
console.log('intime advance cards', window.document.querySelectorAll('.card').length, 'expected', advanceN);
click('[data-intime=""]');
console.log('intime clear cards', window.document.querySelectorAll('.card').length, 'expected', D.length);
// 未來月份：需提前改判「現在加來得及」
monthSel.value = String(curMonth % 12 + 1);
monthSel.dispatchEvent(new window.Event('change', { bubbles: true }));
console.log('intime future label', chipTxt('advance').indexOf('需提前・現在加來得及') !== -1,
  '| panel rule future', window.document.querySelector('.month-panel').textContent.indexOf('現在先加就趕得上') !== -1);
click('[data-intime="unknown"]');
console.log('intime unknown cards', window.document.querySelectorAll('.card').length, 'expected', unknownN);
// 清除月份：chip 列消失、篩選重置
window.document.getElementById('monthClear').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('intime cleared with month', intimeRow.hidden === true,
  '| cards', window.document.querySelectorAll('.card').length, 'expected', D.length);

// ---------- 流量統計端點（靜態檢查） ----------
const workerSrc = fs.readFileSync(path.join(ROOT, 'worker', 'index.js'), 'utf8');
console.log('worker events', ['pageview', 'join_click', 'month_mode', 'intime_filter'].every((e) => workerSrc.indexOf('"' + e + '"') !== -1));
console.log('app tracks month_mode', fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').indexOf("track('month_mode'") !== -1);

// ---------- 卡片瀏覽已移除（2026-12-24，card_browse 僅 1 次點擊）＋圖釘聚合 ----------
console.log('advance-join red mark',
  window.document.querySelectorAll('.card.advance-join').length,
  'expected', D.filter((o) => o.advanceJoin).length,
  '| badges', window.document.querySelectorAll('.advance-badge').length,
  '| legend explains', fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').indexOf('紅色外圈＝需提前加入會員') !== -1);
console.log('card browse removed',
  !window.document.getElementById('browseBtn'),
  !window.document.getElementById('browseStrip'),
  window.document.querySelectorAll('.browse-card').length === 0,
  '| list cards ok', window.document.querySelectorAll('.card').length > 0,
  '| share btn on list card', !!window.document.querySelector('.card [data-share-offer]'));
// 聚合設定與事件白名單（靜態檢查）
const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
console.log('clustering chunked', appSrc.indexOf('chunkedLoading: true') !== -1,
  '| markerClusterGroup', appSrc.indexOf('markerClusterGroup') !== -1,
  '| spiderfy', appSrc.indexOf('spiderfyOnMaxZoom: true') !== -1);
console.log('app no card_browse event', appSrc.indexOf("track('card_browse'") === -1);

// ---------- 手機底部抽屜 ----------
const sheetEl = window.document.getElementById('sheet');
const sheetHandleEl = window.document.getElementById('sheetHandle');
console.log('sheet initial snap', sheetEl.getAttribute('data-snap'), 'expected half');
console.log('sheet scroll wrap has seo+faq+list',
  !!window.document.querySelector('#sheetScroll .seo-intro'),
  !!window.document.querySelector('#sheetScroll .faq'),
  !!window.document.querySelector('#sheetScroll #list'));
Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
sheetHandleEl.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('handle tap half->full', sheetEl.getAttribute('data-snap'), 'expected full',
  '| aria-expanded', sheetHandleEl.getAttribute('aria-expanded'));
sheetHandleEl.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('handle tap full->half', sheetEl.getAttribute('data-snap'), 'expected half');
sheetHandleEl.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('handle tap half->peek', sheetEl.getAttribute('data-snap'), 'expected peek',
  '| aria-expanded', sheetHandleEl.getAttribute('aria-expanded'));
sheetHandleEl.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('handle tap peek->half', sheetEl.getAttribute('data-snap'), 'expected half');
// 點卡片看地圖：抽屜收起到 peek
const sc0 = window.document.querySelector('.card');
sc0.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('card tap collapses to peek', sheetEl.getAttribute('data-snap'), 'expected peek',
  '| selected', sc0.classList.contains('is-sel'));
const cssSrc = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
console.log('css snap transforms',
  cssSrc.indexOf('[data-snap="peek"]') !== -1,
  cssSrc.indexOf('[data-snap="half"]') !== -1,
  cssSrc.indexOf('[data-snap="full"]') !== -1,
  '| desktop transform none', /@media \(min-width: 900px\)[\s\S]*?transform: none/.test(cssSrc));
console.log('mobile fullsheet fixed 100dvh covers header',
  /@media \(max-width: 899px\)[\s\S]*?\.sheet \{[\s\S]*?position: fixed;[\s\S]*?height: 100dvh; z-index: 1300;/.test(cssSrc),
  '| full translateY(0)', cssSrc.indexOf('.sheet[data-snap="full"] { transform: translateY(0);') !== -1,
  '| half 48dvh', cssSrc.indexOf('transform: translateY(48dvh)') !== -1);
console.log('worker sheet_snap', workerSrc.indexOf('"sheet_snap"') !== -1,
  '| app tracks sheet_snap', appSrc.indexOf("track('sheet_snap'") !== -1);

// ---------- PWA + 單卡分享 + 版面修正 ----------
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
console.log('manifest', manifest.name, manifest.display, manifest.start_url,
  '| icons', manifest.icons.map(i => i.sizes + '/' + i.purpose).join(','));
console.log('index pwa tags', html.indexOf('rel="manifest"') !== -1,
  html.indexOf('apple-touch-icon') !== -1, html.indexOf('apple-mobile-web-app-capable') !== -1);
for (const icon of ['icon-180.png', 'icon-192.png', 'icon-512.png']) {
  const png = Buffer.from(fs.readFileSync(path.join(ROOT, icon + '.b64'), 'utf8').trim(), 'base64');
  console.log(icon, 'png magic', png.slice(1, 4).toString() === 'PNG', 'bytes', png.length);
}
const shareBtns = window.document.querySelectorAll('.card [data-share-offer]');
console.log('card share buttons', shareBtns.length, 'expected', window.document.querySelectorAll('.card').length);
console.log('share link format', appSrc.indexOf("'#' + offer.id") !== -1,
  '| invalid hash toast', appSrc.indexOf('已下架或不存在') !== -1,
  '| share text savings', appSrc.indexOf('約省 NT$') !== -1);
console.log('worker share brand', workerSrc.indexOf('"share_click"') !== -1 && workerSrc.indexOf('BRAND_EVENTS') !== -1);
console.log('install hint dom', !!window.document.getElementById('installHint'),
  '| beforeinstallprompt', appSrc.indexOf('beforeinstallprompt') !== -1,
  '| dismissal stored', appSrc.indexOf('bday-install-dismissed') !== -1);
// 桌機修正：data-snap 特異性覆寫 + 手機滿版
console.log('desktop snap override', /\.sheet\[data-snap="half"\][\s\S]{0,120}transform: none/.test(cssSrc));
console.log('mobile full sheet', cssSrc.indexOf('.sheet[data-snap="full"] { transform: translateY(0);') !== -1,
  '| js full viewport', appSrc.indexOf("if (snap === 'full') return viewH;") !== -1,
  '| mobile compact topbar', /@media \(max-width: 899px\)[\s\S]*?\.title \{ font-size: 19px/.test(cssSrc),
  '| 100dvh', cssSrc.indexOf('height: 100dvh') !== -1);

// ---------- 網域遷移 birthday.sharendou.com ----------
console.log('canonical', html.indexOf('<link rel="canonical" href="https://birthday.sharendou.com/" />') !== -1,
  '| og:url new', html.indexOf('og:url" content="https://birthday.sharendou.com/"') !== -1,
  '| og:image new', html.indexOf('og:image" content="https://birthday.sharendou.com/og-image.png"') !== -1,
  '| no old host in index', html.indexOf('joker-23c.workers.dev') === -1);
console.log('worker redirect', workerSrc.indexOf('OLD_HOST = "birthday-tw.joker-23c.workers.dev"') !== -1,
  '| 301', workerSrc.indexOf('Response.redirect(NEW_ORIGIN + pathname + url.search, 301)') !== -1,
  '| api exempt', workerSrc.indexOf('pathname !== "/api/event"') !== -1);
const wranglerSrc = fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8');
console.log('wrangler run_worker_first all', wranglerSrc.indexOf('"run_worker_first": true') !== -1);

// ---------- 安全修復（2026-12-24 稽核） ----------
console.log('SRI unpkg', (html.match(/integrity="sha384-/g) || []).length, 'expected 5',
  '| crossorigin', (html.match(/crossorigin="anonymous"/g) || []).length >= 5);
const buildSrc = fs.readFileSync(path.join(ROOT, 'pipeline', 'build_dist.js'), 'utf8');
console.log('HSTS header', buildSrc.indexOf('Strict-Transport-Security: max-age=15552000') !== -1,
  '| object-src none', buildSrc.indexOf("object-src 'none'") !== -1);
console.log('worker origin check', workerSrc.indexOf('ALLOWED_ORIGINS') !== -1,
  '| search no raw term', workerSrc.indexOf('body.term') === -1,
  '| ref categorized', workerSrc.indexOf('refCategory') !== -1,
  '| no card_browse event', workerSrc.indexOf('card_browse') === -1);
console.log('app safeUrl', appSrc.indexOf('function safeUrl') !== -1,
  '| no raw term track', appSrc.indexOf('term: state.q') === -1,
  '| esc brand/offer/cond', ['menuLinkHTML(o)', 'esc(o.offer)', 'esc(o.cond)', 'menuLinkHTML(offer)', 'esc(offer.offer)', 'esc(offer.cond)', 'esc(displayName || offer.brand)'].every((s) => appSrc.indexOf(s) !== -1));
const httpSrc = D.filter((o) => /^http:\/\//.test(o.srcUrl || '') || /^http:\/\//.test(o.joinUrl || ''));
console.log('http outbound links', httpSrc.map((o) => o.id).join(','), '(expected only changyu zhangyuelvzhan)');
// ---------- 免費招待文案（關鍵詞小補 A，2026-12-24） ----------
const FREE_EXCLUDE = ['jingchebtp', 'abvbarkitchen', 'jingduwangjiang'];
const freeCount = D.filter((o) => (o.offer + (o.cond || '')).indexOf('免費') !== -1 && FREE_EXCLUDE.indexOf(o.id) === -1).length;
console.log('free offers count', freeCount, 'expected 127 (pipeline/count_free.py)',
  '| meta/intro/table/faq copy', (html.match(/127/g) || []).length >= 8,
  '| faq q visible+jsonld', (html.match(/生日有哪些免費優惠/g) || []).length === 2);

// ---------- 店名菜單連結（2026-12-25 Van：點店名跳轉看菜單） ----------
// 每張卡片標題都是菜單連結（官方直達或 Google Maps fallback），編碼正確、開新分頁、帶 menu_click 計數
const menuLinks = window.document.querySelectorAll('.card .menu-link');
console.log('menu links on cards', menuLinks.length, 'expected', window.document.querySelectorAll('.card').length);
const menuBad = Array.from(menuLinks).filter((a) => {
  const o = D.find((x) => x.id === a.getAttribute('data-brand'));
  if (!o || a.getAttribute('data-track') !== 'menu_click' ||
    a.getAttribute('target') !== '_blank' || a.getAttribute('rel') !== 'noopener noreferrer' ||
    a.textContent.indexOf(o.brand) !== 0) return true;
  if (o.menu) return a.getAttribute('href') !== o.menu.url ||
    a.getAttribute('data-dim') !== 'direct' ||
    a.getAttribute('title') !== '看菜單（' + o.menu.label + '）';
  return a.getAttribute('href') !== 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.brand) ||
    a.getAttribute('data-dim') !== 'maps' ||
    a.getAttribute('title') !== '看菜單（Google Maps）';
});
console.log('menu link format/encoding bad', menuBad.length, 'expected 0',
  '| direct official', D.filter((o) => o.menu).length, '/', D.length);
// 點菜單連結不觸發卡片選取（不跳地圖）
window.document.querySelector('[data-cat="all"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const selBefore = window.document.querySelector('.card.is-sel') && window.document.querySelector('.card.is-sel').getAttribute('data-id');
const otherMenu = Array.from(window.document.querySelectorAll('.card .menu-link'))
  .find((a) => a.getAttribute('data-brand') !== selBefore);
otherMenu.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
const selAfter = window.document.querySelector('.card.is-sel') && window.document.querySelector('.card.is-sel').getAttribute('data-id');
console.log('menu click does not select card', selAfter === selBefore, '| sel', selAfter);
// 分店清單店名也是菜單連結（搜尋詞用品牌名）
const bc2 = window.document.querySelector('.card-count[data-branches]');
bc2.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const branchMenus = window.document.querySelectorAll('#branchList .branch .menu-link');
const branchOffer = D.find((x) => x.id === bc2.closest('.card').getAttribute('data-id'));
console.log('branch menu links', branchMenus.length, 'expected', window.document.querySelectorAll('#branchList .branch').length,
  '| href official-or-maps', branchMenus[0] && branchMenus[0].getAttribute('href') ===
    (branchOffer.menu ? branchOffer.menu.url
      : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(branchOffer.brand)));
const branchMaps = window.document.querySelectorAll('#branchList .branch .maps-link');
const mapsBad = Array.from(branchMaps).filter((a) => {
  const href = a.getAttribute('href') || '';
  return a.getAttribute('data-track') !== 'maps_click' ||
    href.indexOf('https://www.google.com/maps/search/?api=1&query=') !== 0;
});
console.log('branch maps links', branchMaps.length, 'expected', window.document.querySelectorAll('#branchList .branch').length,
  '| format bad', mapsBad.length, 'expected 0',
  '| place_id form', Array.from(branchMaps).filter((a) => (a.getAttribute('href') || '').indexOf('query_place_id=') !== -1).length);
console.log('worker menu_click/maps_click brand event',
  /BRAND_EVENTS = new Set\(\[[^\]]*"menu_click"[^\]]*"maps_click"[^\]]*\]\)/.test(workerSrc),
  '| menu dim direct/maps', workerSrc.indexOf('body.dim === "direct"') !== -1);
console.log('popup menu link', appSrc.indexOf('menuLinkHTML(offer)') !== -1 &&
  appSrc.indexOf('menuLinkHTML(branchZoomOffer, name)') !== -1 &&
  appSrc.indexOf("maps/search/?api=1&query=' + encodeURIComponent(String(brand || ''))") !== -1);

// 外連一律開新分頁（Van 2026-12-25）：渲染出的 http(s) 連結都要 target=_blank + rel noopener noreferrer；
// 站內 hash 連結（#）不算。原始碼層也掃一次，避免未渲染到的 popup/清單連結漏掉。
const extBad = Array.from(window.document.querySelectorAll('a[href^="http"]')).filter((a) =>
  a.getAttribute('target') !== '_blank' || !/noopener/.test(a.getAttribute('rel') || '') ||
  !/noreferrer/.test(a.getAttribute('rel') || ''));
console.log('external links rendered', window.document.querySelectorAll('a[href^="http"]').length,
  '| not new-tab bad', extBad.length, 'expected 0');
const srcExt = (appSrc + html).match(/target="_blank" rel="noopener noreferrer"/g) || [];
const srcBare = (appSrc + html).match(/rel="noopener"(?! noreferrer)/g) || [];
console.log('external link templates new-tab', srcExt.length, '| bare noopener bad', srcBare.length, 'expected 0');
// popup 動作列 2 欄 grid 等高（Van 2026-12-25 截圖：4 顆擠一列亂折）
console.log('pop-actions 2col grid', /\.pop-actions \{ display: grid; grid-template-columns: 1fr 1fr;/.test(cssSrc),
  '| share same shape', cssSrc.indexOf('.pop-actions a, .pop-actions .share-offer-btn') !== -1);
console.log('back button svg icon, no emoji arrow',
  html.indexOf('id="backBtn"') !== -1 && html.indexOf('↩') === -1 &&
  (html.match(/class="btn-icon"/g) || []).length === 2);

// 空地圖回歸（Van 2026-12-25）：地圖要畫全部門市點位，不是每品牌只畫最近一間，
// 否則移到別的城市會看到空地圖。markerCount 是累計建立數，至少要涵蓋全部點位。
const totalPoints = D.reduce((s, o) => s + o.points.length, 0);
console.log('all store points drawn', markerCount >= totalPoints, '| markers created', markerCount, '| total points', totalPoints,
  '| drawPins iterates points', appSrc.indexOf('item.o.points.forEach') !== -1);
// 地圖控制鈕不用 emoji（?／📌 換 SVG），attribution 縮小且拿掉 Leaflet 前綴
console.log('map buttons svg no emoji',
  /id="pickBtn"[^>]*><svg[\s\S]{0,300}?選位置<\/button>/.test(html) && !/id="pickBtn"[^>]*>📌/.test(html) &&
  !/id="legendBtn"[^>]*>\?</.test(html) &&
  (html.match(/<svg viewBox="0 0 24 24"/g) || []).length >= 2,
  '| attribution prefix off', appSrc.indexOf('setPrefix(false)') !== -1,
  '| attribution 8px', cssSrc.indexOf('font-size: 8px !important') !== -1);

// 選位置在 ? 左邊同列（Van 2026-12-25）：pick right:48px top:12px，legend right:12px
console.log('pick beside legend same row',
  /\.map-pick \{[^}]*right: 48px;[^}]*top: 12px;/.test(cssSrc) &&
  /\.map-legend \{[^}]*right: 12px;[^}]*top: 12px;/.test(cssSrc));
// 抽屜拖曳可直達兩端：投影吸附 + 標題列 touch-action none
console.log('sheet drag extremes',
  appSrc.indexOf('d.visible - d.velocity * 180') !== -1 &&
  cssSrc.indexOf('.sheet-head { touch-action: none; }') !== -1 &&
  cssSrc.indexOf('.sheet[data-snap="peek"] { transform: translateY(calc(100dvh - 128px') !== -1 &&
  cssSrc.indexOf('.sheet[data-snap="full"] { transform: translateY(0);') !== -1);
// 頂欄「聯絡我」文字鈕（不要信封 icon，Van 2026-12-25 更正）＋清單底部入口保留
console.log('contact text button in header no envelope',
  html.indexOf('✉') === -1 &&
  html.indexOf('id="contactTopBtn"') !== -1 &&
  html.indexOf('>聯絡我</span>') !== -1 &&
  appSrc.indexOf('contact-foot-btn') !== -1 &&
  appSrc.indexOf("closest('#contactTopBtn, #contactBtn, #brandSubscribeBtn')") !== -1);


// 說明與提醒單一 toggle（Van 2026-12-25）：全部文字收進一個，預設收合，內容仍在 DOM
monthSel.value = '4';
monthSel.dispatchEvent(new window.Event('change', { bubbles: true }));
const infoT = window.document.getElementById('infoToggle');
console.log('single info toggle collapsed',
  !!infoT && !infoT.open &&
  window.document.querySelectorAll('#sheetScroll > details').length === 2, // info + faq
  '| contains month+note+seo',
  !!infoT.querySelector('.month-panel') && !!infoT.querySelector('.note-card') &&
  infoT.textContent.indexOf('懶人包') !== -1 && infoT.textContent.indexOf('提前加入提醒') !== -1 &&
  infoT.textContent.indexOf('領取前先看') !== -1 && infoT.textContent.indexOf('資料更新') !== -1,
  '| summary one line', window.document.getElementById('infoSummary').textContent.indexOf('4 月壽星') !== -1,
  '| cards still rendered', window.document.querySelectorAll('.card').length === D.length,
  '| toggle before list', html.indexOf('id="infoToggle"') < html.indexOf('id="list"'));
window.document.getElementById('monthClear').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));

// 圖磚接縫白線修法守門（Van 2026-12-25 截圖）：tile outline 透明邊 + 257px 微重疊
console.log('tile seam fix css',
  /\.leaflet-tile \{\s*outline: 1px solid transparent;\s*\}/.test(cssSrc));
// attribution 折疊（Van 2026-12-25）：先顯示，5 秒或首次互動收成 ⓘ，點開展開
console.log('attribution collapse compliant',
  appSrc.indexOf('setupAttributionCollapse') !== -1 &&
  appSrc.indexOf('setTimeout(collapse, 5000)') !== -1 &&
  appSrc.indexOf("map.once('movestart zoomstart dragstart'") !== -1 &&
  cssSrc.indexOf('.attr-collapsed .attr-text { display: none; }') !== -1 &&
  appSrc.indexOf('OpenStreetMap contributors') !== -1);
// popup 高度 cap + 內部捲動，底部按鈕不被抽屜蓋住（Van 2026-12-25）
console.log('popup maxheight scroll',
  appSrc.indexOf("content.style.maxHeight = avail + 'px'") !== -1 &&
  appSrc.indexOf("content.style.overflowY = 'auto'") !== -1 &&
  appSrc.indexOf('sheetVisiblePx(sheetSnap())') !== -1);

// 此區最省提示（Van 2026-12-31）：可見範圍內約省最高、尊重篩選、空範圍隱藏、點按跳該店
const maxEl = window.document.getElementById('maxSavings');
const expectedMax = (center, pred) => {
  let best = null;
  D.forEach((o) => {
    if (!o.savings || !(o.savings.amount > 0) || (pred && !pred(o))) return;
    o.points.forEach((pt) => {
      if (Math.abs(pt.ll[0] - center[0]) <= 0.05 && Math.abs(pt.ll[1] - center[1]) <= 0.05) {
        if (!best || o.savings.amount > best.amount) best = { id: o.id, brand: o.brand, amount: o.savings.amount };
      }
    });
  });
  return best;
};
click('[data-cat="all"]');
window.__bdayMap.setView([25.0478, 121.517], 14);
window.__bdayUpdateMaxSavings();
const expTpe = expectedMax([25.0478, 121.517]);
console.log('max savings banner taipei', !!maxEl && !maxEl.hidden,
  '| text', maxEl && maxEl.textContent,
  '| expected brand+amount', expTpe && expTpe.brand, expTpe && expTpe.amount,
  '| match', !!expTpe && maxEl.textContent.indexOf(expTpe.brand) !== -1 &&
    maxEl.textContent.indexOf('NT$' + expTpe.amount.toLocaleString('en-US')) !== -1 &&
    maxEl.textContent.indexOf('估計') !== -1);
maxEl.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const selCard = window.document.querySelector('.card.is-sel');
console.log('max savings click selects store', !!selCard && selCard.getAttribute('data-id') === (expTpe && expTpe.id),
  '| hash', window.location.hash);
// 篩選尊重：只看甜點麵包時提示換成該類別最高
click('[data-cat="dessert"]');
window.__bdayMap.setView([25.0478, 121.517], 14);
window.__bdayUpdateMaxSavings();
const expDessert = expectedMax([25.0478, 121.517], (o) => o.cat === 'dessert');
console.log('max savings respects filter', expDessert
  ? (!maxEl.hidden && maxEl.textContent.indexOf(expDessert.brand) !== -1)
  : maxEl.hidden, '| expected', expDessert && expDessert.brand, expDessert && expDessert.amount,
  '| text', maxEl.textContent);
click('[data-cat="all"]');
// 空範圍（海上）隱藏
window.__bdayMap.setView([20, 115], 12);
window.__bdayUpdateMaxSavings();
console.log('max savings hidden when empty', maxEl.hidden === true);
window.__bdayMap.setView([25.0478, 121.517], 14);
window.__bdayUpdateMaxSavings();
console.log('max savings back in taipei', maxEl.hidden === false, '| worker event',
  workerSrc.indexOf('"max_savings_click"') !== -1);
// 此區最省開關（Van 2026-12-31）：預設開、關閉立即隱藏、localStorage 記住、可再開啟
const maxToggle = window.document.getElementById('maxSavingsToggle');
console.log('max savings toggle default on', !!maxToggle &&
  maxToggle.getAttribute('aria-pressed') === 'true' && maxEl.hidden === false);
maxToggle.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('max savings toggle off hides pill', maxEl.hidden === true &&
  maxToggle.getAttribute('aria-pressed') === 'false' &&
  window.localStorage.getItem('bday-max-savings') === '0' &&
  maxToggle.textContent.indexOf('已關閉') !== -1);
window.__bdayUpdateMaxSavings();
console.log('max savings stays off on update', maxEl.hidden === true);
maxToggle.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('max savings toggle back on', maxEl.hidden === false &&
  maxToggle.getAttribute('aria-pressed') === 'true' &&
  window.localStorage.getItem('bday-max-savings') === '1');
// 此區最省位置（Van 2026-12-31 截圖灰框）：header 生日月份列右側（定位下方），非地圖 overlay
const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
console.log('max savings position header',
  htmlSrc.indexOf('class="max-savings-wrap"') > htmlSrc.indexOf('id="monthHint"') &&
  htmlSrc.indexOf('class="max-savings-wrap"') < htmlSrc.indexOf('id="catChips"') &&
  /\.max-savings-wrap \{[^}]*margin-left: auto/.test(cssSrc) &&
  !/\.max-savings-wrap \{[^}]*position: absolute/.test(cssSrc));

// 推薦怎麼點（Van 2026-12-31）：pilot 20 + batch2 38 = 58 家（tea+fast）、至少兩出處、卡片按鈕、事件白名單
const recOffers = D.filter((o) => o.recommend);
console.log('recommend count', recOffers.length, '| at least 267', recOffers.length >= 267,
  '| >=2 sources', recOffers.every((o) => o.recommend.sources.length >= 2),
  '| worker event', workerSrc.indexOf('"recommend_click"') !== -1);
click('[data-cat="tea"]');
const recBtn = window.document.querySelector('.card .recommend summary');
console.log('recommend button on card', !!recBtn, '| text', recBtn && recBtn.textContent,
  '| track', recBtn && recBtn.getAttribute('data-track'));

// 免費電子報訂閱（Van 2027-01-01）：可選不強迫、Van 原文、月份選填、同意勾選、honeypot、worker 端點
const subForm = window.document.getElementById('subscribeForm');
console.log('subscribe form', !!subForm,
  '| in contact panel', !!window.document.querySelector('#contactPanel #subscribeForm'),
  '| van copy', subForm && subForm.textContent.indexOf('我是 Joker，半導體 IC 設計工程師') !== -1 &&
    subForm.textContent.indexOf('申請過公司專利，輔導過 5 間企業與新創') !== -1 &&
    subForm.textContent.indexOf('我一定沒有比你更厲害') !== -1 &&
    subForm.textContent.indexOf('jokersohandsome@gmail.com') !== -1 &&
    !/麥肯錫|TSMC|聯發科|Google|OpenAI/.test(subForm.textContent),
  '| month optional', !!window.document.querySelector('#subMonth option[value=""]'),
  '| consent checkbox', !!window.document.getElementById('subConsent'),
  '| honeypot', !!window.document.getElementById('subWebsite'),
  '| worker endpoints', workerSrc.indexOf('/api/subscribe') !== -1 &&
    workerSrc.indexOf('/api/unsubscribe') !== -1 &&
    workerSrc.indexOf('"subscribe"') !== -1 &&
    workerSrc.indexOf('token_hash') !== -1);

// 品牌 footer／關於：靜態 DOM（SEO）、筆數由 data 推導、訂閱重用既有表單、不推陪跑/課程
const brandFooter = window.document.querySelector('#sheetScroll .brand-footer');
const pointTotal = D.reduce((s, o) => s + o.points.length, 0);
console.log('brand footer', !!brandFooter,
  '| heading', !!brandFooter && brandFooter.querySelector('h3').textContent.indexOf('這張地圖是 Joker 做的，每月查證 ' + D.length + ' 筆') !== -1,
  '| counts derived', !!brandFooter &&
    Array.prototype.every.call(brandFooter.querySelectorAll('.js-offer-count'), (el) => el.textContent === String(D.length)) &&
    brandFooter.querySelector('.js-point-count').textContent === pointTotal.toLocaleString('en-US'),
  '| verify rules', !!brandFooter &&
    ['官方來源優先', '每筆附出處', '每月 5 號全量查證', '金額不確定就不顯示', '至少 2 個來源'].every((t) => brandFooter.textContent.indexOf(t) !== -1),
  '| mail kept', !!brandFooter && !!brandFooter.querySelector('a[href="mailto:jokersohandsome@gmail.com"]'),
  '| no course push', !!brandFooter && !/陪跑|課程|麥肯錫|TSMC|聯發科/.test(brandFooter.textContent),
  '| after faq', html.indexOf('class="faq"') < html.indexOf('class="brand-footer"'));
const brandSubBtn = window.document.getElementById('brandSubscribeBtn');
if (brandSubBtn) brandSubBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('brand subscribe opens contact panel with existing form',
  window.document.getElementById('contactPanel').classList.contains('show') &&
  !!window.document.querySelector('#contactPanel #subscribeForm'));
window.document.getElementById('contactClose').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
