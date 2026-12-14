const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' });
const { window } = dom;

let markerCount = 0;
const layer = () => ({
  addTo() { return this; }, clearLayers() { this.cleared = true; },
  eachLayer() {}, addLayer() {}, zoomToShowLayer(m, cb) { if (cb) cb(); }, cleared: false
});

window.L = {
  map: () => ({
    setView() { return this; }, on() {}, flyTo() {}, getZoom() { return 12; },
    eachLayer() {}, addLayer() {}, invalidateSize() {}, getContainer() { return window.document.getElementById('map'); },
    project() { return { x: 0, y: 0, add(o) { return { x: this.x + o[0], y: this.y + o[1] }; } }; },
    unproject() { return [25, 121]; },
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
