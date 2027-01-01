(function () {
  'use strict';

  // 「與我聯絡」按鈕連到的 Notion 表單網址（Notion 表單「分享」→ 複製連結後貼在這裡）
  var CONTACT_FORM_URL = 'https://heady-beginner-fc6.notion.site/432fc93384c7816991edc92d3a238ab4';

  // 匿名流量統計：只送事件名稱與品牌 id 等聚合計數欄位，不用 cookie、不收集個人資料。
  // 失敗一律靜默，絕不影響地圖功能。端點見 worker/index.js 的 /api/event。
  function track(event, props) {
    try {
      var body = JSON.stringify(Object.assign({ event: event }, props || {}));
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/event', new Blob([body], { type: 'application/json' }));
      } else if (window.fetch) {
        fetch('/api/event', { method: 'POST', body: body, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(function () {});
      }
    } catch (e) { /* 統計失敗不影響使用 */ }
  }

  var DATA = window.BDAY_DATA;
  // 品牌 footer 筆數由資料推導，避免寫死過期；index.html 的 681／6,616 只是 SEO／無 JS fallback
  (function () {
    var offerCount = DATA.offers.length;
    var pointCount = DATA.offers.reduce(function (sum, o) { return sum + o.points.length; }, 0);
    Array.prototype.forEach.call(document.querySelectorAll('.js-offer-count'), function (el) {
      el.textContent = String(offerCount);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.js-point-count'), function (el) {
      el.textContent = pointCount.toLocaleString('en-US');
    });
  })();
  var CATS = DATA.cats;
  var CATMAP = {};
  CATS.forEach(function (c) { CATMAP[c.id] = c; });

  var TAG_LABEL = {
    free: '免費',
    bogo: '買一送一',
    member: '需先加會員',
    coupon: '兌換券',
    birthday: '生日當日',
    month: '整個月',
    review: '需 Google 評論',
    id: '需證件'
  };

  var CITIES = [
    { id: 'all', name: '全台', lat: 23.75, lng: 120.95, zoom: 7 },
    { id: 'tpe', name: '台北市', lat: 25.033, lng: 121.5654, zoom: 13 },
    { id: 'ntpc', name: '新北市', lat: 25.0115, lng: 121.4618, zoom: 12 },
    { id: 'tyn', name: '桃園市', lat: 24.9936, lng: 121.301, zoom: 12 },
    { id: 'hsinchu', name: '新竹市', lat: 24.8138, lng: 120.9675, zoom: 13 },
    { id: 'hsinchuc', name: '新竹縣', lat: 24.8387, lng: 121.0177, zoom: 12 },
    { id: 'miaoli', name: '苗栗縣', lat: 24.5602, lng: 120.8214, zoom: 12 },
    { id: 'tcg', name: '台中市', lat: 24.1477, lng: 120.6736, zoom: 12 },
    { id: 'changhua', name: '彰化縣', lat: 24.0756, lng: 120.544, zoom: 12 },
    { id: 'nantou', name: '南投縣', lat: 23.9609, lng: 120.9719, zoom: 12 },
    { id: 'yunlin', name: '雲林縣', lat: 23.7092, lng: 120.4313, zoom: 12 },
    { id: 'chiayi', name: '嘉義市', lat: 23.4801, lng: 120.4491, zoom: 13 },
    { id: 'chiayic', name: '嘉義縣', lat: 23.4518, lng: 120.2554, zoom: 12 },
    { id: 'tnn', name: '台南市', lat: 22.9999, lng: 120.2269, zoom: 12 },
    { id: 'khh', name: '高雄市', lat: 22.6273, lng: 120.3014, zoom: 12 },
    { id: 'pingtung', name: '屏東縣', lat: 22.6761, lng: 120.4942, zoom: 12 },
    { id: 'yilan', name: '宜蘭縣', lat: 24.7021, lng: 121.7378, zoom: 12 },
    { id: 'hualien', name: '花蓮縣', lat: 23.9911, lng: 121.6112, zoom: 12 },
    { id: 'taitung', name: '台東縣', lat: 22.7583, lng: 121.1444, zoom: 12 },
    { id: 'penghu', name: '澎湖縣', lat: 23.5711, lng: 119.5793, zoom: 12 },
    { id: 'kinmen', name: '金門縣', lat: 24.4321, lng: 118.3171, zoom: 12 },
    { id: 'lienchiang', name: '連江縣', lat: 26.1605, lng: 119.9499, zoom: 12 },
    { id: 'keelung', name: '基隆市', lat: 25.1276, lng: 121.7392, zoom: 13 }
  ];

  var state = {
    ref: { lat: 25.0478, lng: 121.517 },
    refName: '台北車站',
    located: false,
    city: 'tpe',
    cats: {}, // 已選類型（id → true），空物件＝全部；類型之間是 OR
    tags: {},
    practical: {}, // 實用篩選（不用提前加入／一人也能用／不用證件／只看已查證）：與其他篩選 AND
    q: '',
    sel: null,
    picking: false,
    sortSavings: false, // 約省金額排序（高→低，無法估的排最後）
    month: 0, // 生日月份 1–12，0＝未設定；只存 localStorage，不離開裝置
    intime: '' // 「來得及嗎」分組篩選：''＝全部／ok／advance／unknown；只在生日月模式生效，不存檔
  };
  try {
    var savedMonth = parseInt(window.localStorage.getItem('bday-month'), 10);
    if (savedMonth >= 1 && savedMonth <= 12) state.month = savedMonth;
  } catch (e) { /* localStorage 不可用就當未設定 */ }

  var map = L.map('map', {
    zoomControl: false,
    attributionControl: true,
    scrollWheelZoom: true
  }).setView([25.0478, 121.517], 14);

  L.control.zoom({ position: 'bottomleft' }).addTo(map);
  if (map.attributionControl) map.attributionControl.setPrefix(false); // 保留 Esri/OSM 法定標示，拿掉 Leaflet 前綴縮短版面
  window.__bdayMap = map; // 給自動化測試與除錯讀地圖狀態用

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, HERE, Garmin, OpenStreetMap contributors'
  }).addTo(map);

  // Attribution 折疊（Van 2026-12-25）：OSM 指引要求進站先顯示，
  // 5 秒後或第一次地圖互動才可收合成 ⓘ，點 ⓘ 展開完整標示。
  (function setupAttributionCollapse() {
    var el = map.attributionControl && map.attributionControl.getContainer();
    if (!el) return;
    var text = document.createElement('span');
    text.className = 'attr-text';
    while (el.firstChild) text.appendChild(el.firstChild);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'attr-toggle';
    btn.textContent = 'ⓘ';
    btn.setAttribute('aria-label', '地圖資料來源與授權標示');
    btn.setAttribute('aria-expanded', 'true');
    el.appendChild(text);
    el.appendChild(btn);
    var timer = null;
    function collapse() {
      el.classList.add('attr-collapsed');
      btn.setAttribute('aria-expanded', 'false');
    }
    function expand() {
      el.classList.remove('attr-collapsed');
      btn.setAttribute('aria-expanded', 'true');
      clearTimeout(timer);
      timer = setTimeout(collapse, 5000);
    }
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (el.classList.contains('attr-collapsed')) expand();
      else { clearTimeout(timer); collapse(); }
    });
    timer = setTimeout(collapse, 5000);
    map.once('movestart zoomstart dragstart', function () {
      clearTimeout(timer);
      collapse();
    });
  })();

  var markersById = {};
  var markerByPoint = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  var pinLayer = L.markerClusterGroup({
    maxClusterRadius: 46,
    chunkedLoading: true, // 分批載入釘子，避免一次塞入卡住手機
    removeOutsideVisibleBounds: true,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    disableClusteringAtZoom: 16,
    iconCreateFunction: function (cluster) {
      var n = cluster.getChildCount();
      var size = n < 5 ? 'small' : (n < 10 ? 'medium' : 'large');
      return L.divIcon({
        html: '<div class="cluster-inner"><span>' + n + '</span></div>',
        className: 'bday-cluster bday-cluster-' + size,
        iconSize: L.point(42, 42)
      });
    }
  }).addTo(map);
  var brandLayer = L.layerGroup().addTo(map);
  var meMarker = null;
  var pickMarker = null;

  var listEl = document.getElementById('list');
  var statusEl = document.getElementById('status');
  var listSub = document.getElementById('listSub');
  var listTitle = document.getElementById('listTitle');
  var sheet = document.getElementById('sheet');
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  // ---------- 單卡分享 ----------
  // 連結格式 /#<offer-id>：靜態站不用路由，開啟時 openFromHash 定位該優惠。
  function offerShareURL(offer) {
    return location.origin + location.pathname + '#' + offer.id;
  }
  function shareOffer(offer) {
    if (!offer) return;
    track('share_click', { brand: offer.id });
    var text = '🎂 ' + offer.brand + ' 生日優惠：' + offer.offer +
      (offer.savings ? '（約省 NT$' + offer.savings.amount + '，估計值）' : '');
    var url = offerShareURL(offer);
    if (navigator.share) {
      navigator.share({ title: offer.brand + ' 生日優惠', text: text, url: url }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text + ' ' + url).then(function () { toast('分享連結已複製'); });
    } else {
      toast(url);
    }
  }
  function shareBtnHTML(offer) {
    return '<button class="share-offer-btn" type="button" data-share-offer="' + esc(offer.id) +
      '" aria-label="分享 ' + esc(offer.brand) + ' 的生日優惠">分享</button>';
  }

  // ---------- 手機底部抽屜 ----------
  // 地圖全屏鋪底，清單抽屜覆蓋在上面，三段吸附：peek（只露把手與標題）／
  // half（半屏）／full（覆蓋地圖瀏覽）。桌機（≥900px）維持左右分欄，不啟用。
  var sheetScroll = document.getElementById('sheetScroll');
  var sheetHandle = document.getElementById('sheetHandle');
  var SNAP_PEEK_PX = 128; // 與 styles.css 的 peek 高度一致（不含 safe-area）
  function isMobileSheet() { return window.innerWidth < 900; }
  function sheetSnap() { return sheet.getAttribute('data-snap') || 'half'; }
  // 目前吸附段在地圖區露出的高度（px）
  function sheetVisiblePx(snap) {
    // 抽屜 fixed 全屏（100dvh）：full 蓋滿畫面含標題列，half 露 52%
    var viewH = window.innerHeight || 0;
    if (!viewH) return 0;
    if (snap === 'peek') return SNAP_PEEK_PX;
    if (snap === 'full') return viewH;
    return Math.round(viewH * 0.52);
  }
  // 抽屜本體與地圖同高、靠 transform 移動，捲動區底部要補上被遮住的高度，
  // 捲到底時最後一張卡與 FAQ 才進得了可見範圍
  function syncSheetPadding() {
    if (!sheetScroll) return;
    if (!isMobileSheet()) { sheetScroll.style.paddingBottom = ''; return; }
    var viewH = window.innerHeight || 0;
    var hidden = Math.max(0, viewH - sheetVisiblePx(sheetSnap()));
    sheetScroll.style.paddingBottom = hidden + 'px';
  }
  function setSnap(snap, opts) {
    if (!isMobileSheet()) return;
    var changed = sheetSnap() !== snap;
    sheet.setAttribute('data-snap', snap);
    sheet.style.transform = '';
    if (sheetHandle) sheetHandle.setAttribute('aria-expanded', String(snap !== 'peek'));
    syncSheetPadding();
    if (changed) updateMaxSavingsSoon(); // 抽屜段位改變可見範圍
    if (changed && !(opts && opts.silent)) track('sheet_snap', { snap: snap });
  }
  // 點按把手循環：half → full → half → peek → half …
  var SNAP_CYCLE = ['half', 'full', 'half', 'peek'];
  var snapCycleIdx = 0;
  function cycleSnap() {
    snapCycleIdx = (snapCycleIdx + 1) % SNAP_CYCLE.length;
    // 若目前段位與循環位置對不上（例如拖曳或點卡片改過），先對齊再前進
    if (SNAP_CYCLE[snapCycleIdx] === sheetSnap()) {
      snapCycleIdx = (snapCycleIdx + 1) % SNAP_CYCLE.length;
    }
    setSnap(SNAP_CYCLE[snapCycleIdx]);
  }

  function hav(a, b) {
    var R = 6371;
    var dLat = (b.lat - a.lat) * Math.PI / 180;
    var dLng = (b.lng - a.lng) * Math.PI / 180;
    var la1 = a.lat * Math.PI / 180;
    var la2 = b.lat * Math.PI / 180;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function fmtDist(km) {
    if (km < 1) return Math.round(km * 1000) + ' m';
    if (km < 10) return km.toFixed(1) + ' km';
    return Math.round(km) + ' km';
  }

  // 門市地址是 Google Places 回傳的完整地址，先從地址判斷縣市；
  // 抓不到（例如只寫「台灣五股區…」）才退回「最近的縣市首府」。
  var ADDR_CITY = [
    ['臺北市', '台北市'], ['台北市', '台北市'], ['臺北縣', '新北市'], ['新北市', '新北市'],
    ['桃園市', '桃園市'], ['桃園縣', '桃園市'],
    ['新竹市', '新竹市'], ['新竹縣', '新竹縣'], ['苗栗縣', '苗栗縣'],
    ['臺中市', '台中市'], ['台中市', '台中市'], ['臺中縣', '台中市'], ['台中縣', '台中市'],
    ['彰化縣', '彰化縣'], ['南投縣', '南投縣'], ['雲林縣', '雲林縣'],
    ['嘉義市', '嘉義市'], ['嘉義縣', '嘉義縣'],
    ['臺南市', '台南市'], ['台南市', '台南市'], ['臺南縣', '台南市'], ['台南縣', '台南市'],
    ['高雄市', '高雄市'], ['高雄縣', '高雄市'],
    ['屏東縣', '屏東縣'], ['宜蘭縣', '宜蘭縣'], ['花蓮縣', '花蓮縣'],
    ['臺東縣', '台東縣'], ['台東縣', '台東縣'],
    ['澎湖縣', '澎湖縣'], ['金門縣', '金門縣'], ['連江縣', '連江縣'], ['基隆市', '基隆市']
  ];

  function cityFromAddr(addr) {
    if (!addr) return null;
    var s = String(addr).replace(/\s/g, '');
    var i, k;
    for (i = 0; i < ADDR_CITY.length; i++) {
      k = ADDR_CITY[i][0];
      if (s.indexOf(k) === 0) return ADDR_CITY[i][1];
    }
    for (i = 0; i < ADDR_CITY.length; i++) {
      k = ADDR_CITY[i][0];
      if (s.indexOf(k) > -1) return ADDR_CITY[i][1];
    }
    return null;
  }

  function cityOf(pt) {
    var fromAddr = cityFromAddr(pt.addr);
    if (fromAddr) return fromAddr;
    var best = null;
    CITIES.forEach(function (c) {
      if (c.id === 'all') return;
      var d = hav({ lat: pt.ll[0], lng: pt.ll[1] }, { lat: c.lat, lng: c.lng });
      if (!best || d < best.d) best = { d: d, name: c.name };
    });
    return best ? best.name : '台灣';
  }

  function goTo(lat, lng, zoom) {
    map.invalidateSize();
    clearBack();
    markProg(900);
    map.setView([lat, lng], zoom, { animate: false, reset: true });
    browseView = { center: map.getCenter(), zoom: map.getZoom() };
    lastBrowseAt = 0;
  }

  // 點選優惠時，把店家移到地圖「可見區域」中央（避開下方清單面板）
  function centerOnPoint(lat, lng, zoom) {
    map.invalidateSize();
    var z = zoom || Math.max(map.getZoom(), 16);
    var size = map.getSize();
    // 手機地圖全屏、抽屜覆蓋下方：可見高度 = 容器高 − 抽屜露出高度，
    // 店家放在可見區下方，上方留給資訊窗
    var visibleH = isMobileSheet() ? Math.max(160, size.y - sheetVisiblePx(sheetSnap())) : size.y;
    var targetY = visibleH < 520 ? visibleH - 34 : visibleH * 0.58;
    if (targetY < 90) targetY = Math.min(visibleH - 20, 90);
    var pinPx = map.project([lat, lng], z);
    var centerPx = pinPx.add([0, size.y / 2 - targetY]);
    markProg(2000);
    map.setView(map.unproject(centerPx, z), z, { animate: false });
  }

  // 開啟資訊窗後，依實際尺寸微調，確保整個彈窗都在地圖可見範圍內
  function ensurePopupVisible() {
    var pop = document.querySelector('.leaflet-popup');
    if (!pop) return;
    var pr = pop.getBoundingClientRect();
    var mr = map.getContainer().getBoundingClientRect();
    // 左上角有「回到剛剛瀏覽的位置」按鈕時，資訊窗從按鈕下方開始，避免蓋住品牌名稱
    var top = mr.top + (backBtn && !backBtn.hidden ? 48 : 8);
    // 手機抽屜覆蓋地圖下方，資訊窗下緣不能進到抽屜後面
    var bottom = mr.bottom - 8 - (isMobileSheet() ? Math.min(sheetVisiblePx(sheetSnap()), mr.height) : 0);
    // 高 popup（加入會員區塊）底部按鈕會被抽屜蓋住點不到：依可見高度 cap 內容高、內部捲動，
    // 導航／Maps 看菜單等動作捲得到、點得到（Van 2026-12-25 截圖）
    var content = pop.querySelector('.leaflet-popup-content');
    if (content) {
      var avail = Math.max(180, bottom - top - 28); // 扣 tip 與上下邊距
      content.style.maxHeight = avail + 'px';
      content.style.overflowY = 'auto';
      content.style.overscrollBehavior = 'contain';
      pr = pop.getBoundingClientRect();
    }
    var dy = 0;
    if (pr.height >= bottom - top) {
      // 資訊窗比地圖還高（手機常見）：只對齊頂端，讓品牌、優惠和會員按鈕先看得到，
      // 其餘內容讓使用者自己拖地圖；不能上下都對齊，否則會來回拉、把店家推出畫面
      dy = pr.top - top;
      if (Math.abs(dy) < 2) return;
    } else if (pr.top < top) dy = pr.top - top;
    else if (pr.bottom > bottom) dy = pr.bottom - bottom;
    if (dy) {
      markProg(900);
      map.panBy([0, dy], { animate: false });
    }
  }

  // ---------- 回到剛剛瀏覽的位置 ----------
  // browseView：使用者自己拖曳/縮放後停下的位置；backView：導去店家前記下的位置
  // 只有在「使用者換過瀏覽位置」時才會重新記一次，所以連續點好幾家店，回到的永遠是同一處
  var backBtn = document.getElementById('backBtn');
  var browseView = null;
  var lastBrowseAt = 0;
  var backView = null;
  var backShownAt = 0;
  var progUntil = 0; // 程式移動地圖的寬限期，期間的 moveend 不算使用者瀏覽
  var backScrollTop = null;

  function markProg(ms) { progUntil = Math.max(progUntil, Date.now() + (ms || 700)); }

  function showBack(on) { if (backBtn) backBtn.hidden = !on; }

  function updateBack() { showBack(!!backView && !branchOnly); }

  function clearBack() {
    backView = null;
    backScrollTop = null;
    showBack(false);
  }

  // 選店家前呼叫：使用者移動過地圖（或還沒記過）就重新記下瀏覽位置與清單捲動位置
  function captureBack() {
    if (branchOnly) return;
    if (!browseView) browseView = { center: map.getCenter(), zoom: map.getZoom() };
    if (!backView || lastBrowseAt > backShownAt) {
      backView = { center: browseView.center, zoom: browseView.zoom };
      backScrollTop = listEl ? listEl.scrollTop : 0;
      backShownAt = Date.now();
    }
    updateBack();
  }

  function restoreBack() {
    if (!backView) return;
    var v = backView;
    if (map.closePopup) map.closePopup();
    clearBranchZoom();
    state.sel = null;
    markCard();
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    markProg(1500);
    map.setView(v.center, v.zoom, { animate: false });
    browseView = { center: map.getCenter(), zoom: map.getZoom() };
    lastBrowseAt = Date.now();
    var top = backScrollTop;
    clearBack();
    if (top != null && listEl) {
      if (listEl.scrollTo) listEl.scrollTo({ top: top, behavior: 'instant' });
      else listEl.scrollTop = top;
    }
    toast('已回到剛剛瀏覽的位置');
  }

  // ---------- 此區最省提示（Van 2026-12-31） ----------
  // 地圖目前可見範圍內（尊重現行篩選）、約省估計最高的那筆。
  // savings 是推估值（533/681 可估（2026-12-31 核實口徑，不確定不顯示）），無法估的不列入，文案明示估計。
  var maxSavingsEl = document.getElementById('maxSavings');
  var maxSavingsToggleEl = document.getElementById('maxSavingsToggle');
  // 使用者可開關此區最省（Van 2026-12-31）：預設開，選擇只存這台裝置
  var maxSavingsEnabled = true;
  try { maxSavingsEnabled = window.localStorage.getItem('bday-max-savings') !== '0'; } catch (e) {}
  var lastItems = [];
  var maxSavingsBest = null;
  var maxSavingsTimer = null;

  function visibleBounds() {
    if (!map.getBounds) return null;
    var b = map.getBounds();
    var south = b.getSouth();
    if (isMobileSheet()) {
      // 手機抽屜覆蓋地圖下方，被蓋住的範圍不算「此區」
      var size = map.getSize();
      var visibleBottom = size.y - sheetVisiblePx(sheetSnap());
      if (visibleBottom <= 40) return null; // 抽屜全開，地圖不可見
      if (map.containerPointToLatLng) {
        south = map.containerPointToLatLng([size.x / 2, visibleBottom]).lat;
      }
    }
    return { north: b.getNorth(), south: south, east: b.getEast(), west: b.getWest() };
  }

  function computeMaxSavings(items, bounds) {
    var best = null;
    items.forEach(function (item) {
      var o = item.o;
      if (!o.savings || !(o.savings.amount > 0)) return;
      o.points.forEach(function (pt) {
        var lat = pt.ll[0], lng = pt.ll[1];
        if (lat < bounds.south || lat > bounds.north || lng < bounds.west || lng > bounds.east) return;
        var d = hav(state.ref, { lat: lat, lng: lng });
        if (!best || o.savings.amount > best.amount ||
            (o.savings.amount === best.amount && d < best.d)) {
          best = { offer: o, pt: pt, amount: o.savings.amount, d: d };
        }
      });
    });
    return best;
  }

  function syncMaxSavingsToggle() {
    if (!maxSavingsToggleEl) return;
    maxSavingsToggleEl.setAttribute('aria-pressed', maxSavingsEnabled ? 'true' : 'false');
    maxSavingsToggleEl.textContent = maxSavingsEnabled ? '關閉' : '此區最省已關閉，開啟';
    maxSavingsToggleEl.classList.toggle('is-off', !maxSavingsEnabled);
  }

  function updateMaxSavings() {
    if (!maxSavingsEl) return;
    syncMaxSavingsToggle();
    if (!maxSavingsEnabled) { maxSavingsBest = null; maxSavingsEl.hidden = true; return; }
    var bounds = branchOnly ? null : visibleBounds();
    maxSavingsBest = bounds ? computeMaxSavings(lastItems, bounds) : null;
    if (!maxSavingsBest) { maxSavingsEl.hidden = true; return; }
    // 金額放前面：header 窄寬截斷時先保金額，品牌尾巴可截（aria-label 有全名）；
    // 手機隱藏（估計）span 讓品牌露前幾字
    maxSavingsEl.innerHTML = '此區最省 NT$' + maxSavingsBest.amount.toLocaleString('en-US') +
      '<span class="max-savings-est">（估計）</span>·' + esc(maxSavingsBest.offer.brand) + '›';
    maxSavingsEl.setAttribute('aria-label',
      '此區最省：' + maxSavingsBest.offer.brand + '，約省新台幣 ' + maxSavingsBest.amount + ' 元，估計值，點按看這間店');
    maxSavingsEl.hidden = false;
  }
  window.__bdayUpdateMaxSavings = updateMaxSavings; // 給自動化測試用

  function updateMaxSavingsSoon() {
    clearTimeout(maxSavingsTimer);
    maxSavingsTimer = setTimeout(updateMaxSavings, 250);
  }

  // 點提示跳到該店（範圍內的那間分店，不是離參考點最近的那間）
  function selectOfferAtPoint(offer, pt) {
    track('max_savings_click', { brand: offer.id });
    captureBack();
    clearBranchZoom();
    if (branchOnly) exitBranchMode();
    state.sel = offer.id;
    markCard();
    if (history.replaceState) history.replaceState(null, '', '#' + offer.id);
    var marker = (markerByPoint && markerByPoint.get(pt)) || markersById[offer.id];
    var near = { pt: pt, d: hav(state.ref, { lat: pt.ll[0], lng: pt.ll[1] }) };
    if (marker) showMarkerPopup(marker, near);
    if (isMobileSheet() && sheetSnap() !== 'peek') {
      setSnap('peek');
      snapCycleIdx = SNAP_CYCLE.indexOf('peek');
      setTimeout(function () {
        centerOnPoint(pt.ll[0], pt.ll[1], Math.max(map.getZoom(), 16));
        setTimeout(ensurePopupVisible, 120);
      }, 340);
    }
  }

  if (maxSavingsEl) {
    maxSavingsEl.addEventListener('click', function () {
      if (maxSavingsBest) selectOfferAtPoint(maxSavingsBest.offer, maxSavingsBest.pt);
    });
  }
  if (maxSavingsToggleEl) {
    maxSavingsToggleEl.addEventListener('click', function () {
      maxSavingsEnabled = !maxSavingsEnabled;
      try { window.localStorage.setItem('bday-max-savings', maxSavingsEnabled ? '1' : '0'); } catch (e) {}
      updateMaxSavings();
      toast(maxSavingsEnabled ? '已開啟此區最省提示' : '已關閉此區最省提示');
    });
  }
  syncMaxSavingsToggle();

  function nearestFor(offer) {
    var best = null;
    offer.points.forEach(function (p) {
      var d = hav(state.ref, { lat: p.ll[0], lng: p.ll[1] });
      if (!best || d < best.d) best = { pt: p, d: d };
    });
    return best;
  }

  function gmapsDir(pt) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' + pt.ll[0] + ',' + pt.ll[1] + '&travelmode=driving';
  }

  function gmapsSearch(offer) {
    return 'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(offer.search + ' ' + (state.located ? '附近' : state.refName));
  }

  function gmapsPlace(pt) {
    if (pt.pid) return 'https://www.google.com/maps/place/?q=place_id:' + pt.pid;
    return 'https://www.google.com/maps/search/?api=1&query=' + pt.ll[0] + ',' + pt.ll[1];
  }

  function tagsHTML(offer) {
    return offer.tags.map(function (t) {
      return TAG_LABEL[t] ? '<span class="tag ' + esc(t) + '">' + esc(TAG_LABEL[t]) + '</span>' : '';
    }).join('');
  }

  // 搜尋字串正規化：英文不分大小寫，臺／台、溫／温 視為同字（品牌官方寫法不一）
  function normSearch(s) {
    return String(s || '').toLowerCase().replace(/臺/g, '台').replace(/溫/g, '温').trim();
  }

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // 連結 scheme 白名單：只允許 http/https（長悅旅棧官網僅支援 http，2026-12-24 實測 https 連不上，故保留 http）；
  // javascript:/data: 等一律擋下，回傳 '#'。回傳值已 esc，可直接進 href 屬性。
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? esc(u) : '#'; }

  // 店家名稱點下去看菜單（2026-12-25 Van 需求）：有逐筆查證的官方菜單/商品/票價頁
  // （pipeline/menus.json）就直接跳官網；沒有官方菜單頁的 fallback Google Maps 搜尋品牌（看菜單照片/評論，2026-12-25 Van 指定），不編造網址。
  // 顯示文字可為分店名，搜尋詞一律用品牌名（分店名搜菜單常查不到）。
  function menuUrl(brand) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(String(brand || ''));
  }
  function menuLinkHTML(offer, displayName) {
    var direct = offer.menu && offer.menu.url;
    var href = direct ? offer.menu.url : menuUrl(offer.brand);
    var label = direct ? (offer.menu.label || '官方菜單') : 'Google Maps';
    return '<a class="menu-link" data-track="menu_click" data-dim="' + (direct ? 'direct' : 'maps') +
      '" data-brand="' + esc(offer.id) +
      '" href="' + safeUrl(href) + '" target="_blank" rel="noopener noreferrer"' +
      ' title="看菜單（' + esc(label) + '）" aria-label="看 ' + esc(offer.brand) + ' 菜單（' + esc(label) + '，開新分頁）">' +
      esc(displayName || offer.brand) + '<span class="menu-link-arrow" aria-hidden="true"> \u2197</span></a>';
  }
  // 門市 Google Maps 頁（2026-12-25 Van：從 Google Maps 看菜單/照片/評論）：
  // 有 place_id 用 query_place_id 精準定位，沒有就用店名+地址搜尋。
  function gmapsStore(offer, pt) {
    var q = encodeURIComponent((pt.n || offer.brand) + (pt.pid ? '' : ' ' + (pt.addr || '')));
    return 'https://www.google.com/maps/search/?api=1&query=' + q +
      (pt.pid ? '&query_place_id=' + encodeURIComponent(pt.pid) : '');
  }
  function mapsLinkHTML(offer, pt, text) {
    return '<a class="maps-link" data-track="maps_click" data-brand="' + esc(offer.id) +
      '" href="' + safeUrl(gmapsStore(offer, pt)) + '" target="_blank" rel="noopener noreferrer"' +
      ' title="在 Google Maps 看這間店的菜單、照片與評論">' + esc(text || 'Google Maps') + ' \u2197</a>';
  }

  // 需加會員的優惠：有官方入會連結就給明顯的「加入會員」按鈕，沒有就顯示待補狀態
  function memberHTML(offer, compact) {
    if (offer.tags.indexOf('member') === -1) return '';
    if (offer.joinUrl) {
      return '<div class="member-cta"><a class="join-go" data-track="join_click" data-brand="' + esc(offer.id) + '" href="' + safeUrl(offer.joinUrl) + '" target="_blank" rel="noopener noreferrer">' +
        '<b>加入會員</b><span>' + esc(offer.joinLabel || '前往官方入會頁') + ' \u2197</span></a>' +
        (compact ? '' : '<small>生日優惠多半要提前加入會員，建議生日前就先加入</small>') + '</div>';
    }
    return '<div class="member-cta pending"><b>需先加會員</b><span>' + esc(offer.joinNote || '入會入口待補，先點「查看出處」確認入會方式') + '</span></div>';
  }

  function activeCatsList() {
    return CATS.map(function (c) { return c.id; }).filter(function (id) { return !!state.cats[id]; });
  }

  var PRACTICAL_LABEL = {
    verifiedOnly: '只看已查證',
    noAdvanceJoin: '不用提前加入',
    solo: '一人也能用',
    noId: '不用證件'
  };

  // 查證標示：只有每月查證登記過的才顯示；沒登記＝尚未查證，不顯示、不宣稱
  function advanceHTML(offer) {
    // 明示需提前加入會員（advanceJoin，15 筆）才標紅；時機不明不標，避免誤報
    return offer.advanceJoin ? '<span class="advance-badge">⚠️ 需提前加入</span>' : '';
  }
  function verificationHTML(offer) {
    var v = offer.verification;
    if (!v) return '';
    var label = {
      verified: '已查證 ' + v.checkedAt,
      uncertain: '查不到・不確定 ' + v.checkedAt,
      changed: '內容已變更 ' + v.checkedAt,
      delisted: '已下架 ' + v.checkedAt
    }[v.status];
    if (!label) return '';
    return '<span class="ver-badge ver-' + esc(v.status) + '" title="' + esc(v.note || '每月查證結果，實際內容以店家公告為準') + '">' + esc(label) + '</span>';
  }

  // 約省金額：依優惠文字推估（口徑見 pipeline/savings.json），不是店家標價；
  // 無法合理估的優惠不顯示金額。basis 放 title，卡片上也有一行小字說明。
  function savingsHTML(offer) {
    var sv = offer.savings;
    if (!sv) return '';
    return '<span class="savings-badge" title="' + esc(sv.basis + '。估計值，實際依店家條件為準') + '">約省 NT$' + sv.amount.toLocaleString('en-US') + '</span>';
  }


  // 推薦怎麼點（Van 2026-12-31 pilot 飲料 20 家，設計可擴全餐飲）：
  // 資料 pipeline/recommendations.json，至少兩邊一致證據才收錄；沒有資料不顯示，不編造。
  function recommendHTML(offer) {
    var r = offer.recommend;
    if (!r) return '';
    var srcs = (r.sources || []).map(function (x) {
      return '<a href="' + safeUrl(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.label) + ' \u2197</a>';
    }).join('、');
    return '<details class="recommend"><summary data-track="recommend_click" data-brand="' + esc(offer.id) + '">推薦怎麼點</summary>' +
      '<div class="recommend-body"><p><b>推薦：</b>' + esc(r.item) + '</p>' +
      '<p><b>怎麼點：</b>' + esc(r.how) + '</p>' +
      '<p>' + esc(r.reason) + '</p>' +
      '<p class="recommend-src">出處：' + srcs + '（' + esc(r.checkedAt) + ' 查證，品項以店家現場為準）</p></div></details>';
  }

  function visibleOffers() {
    var activeTags = Object.keys(state.tags).filter(function (k) { return state.tags[k]; });
    var activeCats = activeCatsList();
    var activePractical = Object.keys(state.practical).filter(function (k) { return state.practical[k]; });
    return DATA.offers.filter(function (o) {
      if (activeCats.length && activeCats.indexOf(o.cat) === -1) return false;
      if (activeTags.length && !activeTags.some(function (t) { return o.tags.indexOf(t) > -1; })) return false;
      for (var i = 0; i < activePractical.length; i++) {
        var k = activePractical[i];
        if (k === 'verifiedOnly') {
          if (!o.verification || o.verification.status !== 'verified') return false;
        } else if (!o.practical || o.practical.indexOf(k) === -1) return false;
      }
      if (state.q && normSearch(o.brand + ' ' + o.offer).indexOf(state.q) === -1) return false;
      return true;
    }).map(function (o) {
      return { o: o, near: nearestFor(o) };
    }).sort(function (a, b) {
      var da = a.near ? a.near.d : Infinity;
      var db = b.near ? b.near.d : Infinity;
      if (state.sortSavings) {
        var sa = a.o.savings ? a.o.savings.amount : -1;
        var sb = b.o.savings ? b.o.savings.amount : -1;
        if (sb !== sa) return sb - sa;
      }
      return da - db;
    });
  }

  function popupHTML(offer, near) {
    var cat = CATMAP[offer.cat];
    var sub = near ? fmtDist(near.d) + ' · ' + cityOf(near.pt) + (near.pt.n && near.pt.n !== offer.brand ? ' · ' + near.pt.n : '') : '需查詢附近分店';
    var dir = near ? gmapsDir(near.pt) : gmapsSearch(offer);
    var extra = near && offer.points.length > 1
      ? '<a href="#" data-more="' + esc(offer.id) + '">在地圖看 ' + offer.points.length + ' 間</a>'
      : '<a data-track="navigate_click" data-brand="' + esc(offer.id) + '" href="' + safeUrl(gmapsSearch(offer)) + '" target="_blank" rel="noopener noreferrer">查分店</a>';
    return '' +
      '<div class="pop" style="--c:' + esc(cat.color) + '">' +
        '<div class="pop-top">' +
          '<span class="pop-emoji">' + esc(cat.emoji) + '</span>' +
          '<div><b>' + menuLinkHTML(offer) + '</b><small>' + esc(sub) + '</small></div>' +
        '</div>' +
        '<p class="pop-offer">' + esc(offer.offer) + '</p>' +
         '<div class="pop-tags">' + tagsHTML(offer) + advanceHTML(offer) + verificationHTML(offer) + savingsHTML(offer) + '</div>' +
        '<p class="pop-cond">' + esc(offer.cond) + '</p>' +
        memberHTML(offer, true) + recommendHTML(offer) +
        (near ? '<p class="pop-addr">📍 <a data-track="navigate_click" data-brand="' + esc(offer.id) + '" href="' + safeUrl(gmapsPlace(near.pt)) + '" target="_blank" rel="noopener noreferrer">' + esc(near.pt.addr || '地址待補，點此在 Google 地圖確認') + '</a></p>' : '') +
        '<p class="pop-src">出處：<a data-track="source_click" data-brand="' + esc(offer.id) + '" href="' + safeUrl(offer.srcUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(offer.srcLabel) + '</a>' +
          (offer.points.length ? ' · <a href="#" data-branches="' + esc(offer.id) + '">共 ' + offer.points.length + ' 間分店</a>' : '') +
          (offer.verified ? '<span class="pop-verified" title="入會連結最後一次確認的日期">・入會連結 ' + esc(offer.verified) + ' 確認</span>' : '') + '</p>' +
        '<div class="pop-actions">' +
          '<a class="go" data-track="navigate_click" data-brand="' + esc(offer.id) + '" href="' + safeUrl(dir) + '" target="_blank" rel="noopener noreferrer">導航過去</a>' +
          (near ? mapsLinkHTML(offer, near.pt, 'Maps 看菜單') : '') +
          extra + shareBtnHTML(offer) +
        '</div>' +
      '</div>';
  }

  function bindPopupActions(offer) {
    var bnode = document.querySelector('[data-branches="' + offer.id + '"]');
    if (bnode) {
      bnode.addEventListener('click', function (ev) {
        ev.preventDefault();
        openBranches(offer);
      });
    }
    var node = document.querySelector('[data-more="' + offer.id + '"]');
    if (!node) return;
    node.addEventListener('click', function (ev) {
      ev.preventDefault();
      brandLayer.clearLayers();
      offer.points.forEach(function (p) {
        L.circleMarker(p.ll, {
          radius: 7,
          color: '#fff',
          weight: 1.5,
          fillColor: CATMAP[offer.cat].color,
          fillOpacity: 1
        }).bindTooltip(esc(p.n), { direction: 'top' }).addTo(brandLayer);
      });
      map.closePopup();
      enterBranchMode();
      if (isMobileSheet()) { setSnap('peek'); snapCycleIdx = SNAP_CYCLE.indexOf('peek'); }
      markProg(1200);
      map.fitBounds(L.latLngBounds(offer.points.map(function (p) { return p.ll; })), {
        paddingTopLeft: [30, 30],
        paddingBottomRight: [30, isMobileSheet() ? SNAP_PEEK_PX + 30 : 30]
      });
      browseView = { center: map.getCenter(), zoom: map.getZoom() };
      toast('已在地圖上標出 ' + offer.brand + ' 的 ' + offer.points.length + ' 間分店');
    });
  }

  function drawPins(items) {
    // 清單重畫（換篩選／縣市／定位）時一定回到全部優惠，避免使用者卡在只看分店的狀態
    clearBranchZoom();
    if (branchOnly) exitBranchMode();
    map.addLayer(pinLayer);
    pinLayer.clearLayers();
    markersById = {};
    // 畫全部門市點位（不是每品牌只畫離參考點最近的一間）：
    // 只畫最近一間時，使用者把地圖移到別的城市會看到幾乎空的地圖，
    // 明明當地有上百間門市卻沒有標示（Van 2026-12-25 回報）。
    // 叢集負責收合，popup 內容點開才產生，避免一次組 6,613 份 HTML。
    var batch = [];
    items.forEach(function (item) {
      if (!item.near) return;
      var cat = CATMAP[item.o.cat];
      var icon = L.divIcon({
        className: '',
        html: '<div class="pin' + (state.sel === item.o.id ? ' is-sel' : '') + (item.o.advanceJoin ? ' advance-join' : '') + '" style="--c:' + esc(cat.color) + '"><span>' + esc(cat.emoji) + '</span></div>',
        iconSize: [38, 38],
        iconAnchor: [19, 34],
        popupAnchor: [0, -30]
      });
      item.o.points.forEach(function (pt) {
        var m = L.marker(pt.ll, { icon: icon, title: item.o.brand });
        m.__offerId = item.o.id;
        (function (offer, point) {
          m.bindPopup(function () {
            return popupHTML(offer, { pt: point, d: hav(state.ref, { lat: point.ll[0], lng: point.ll[1] }) });
          }, {
            maxWidth: 270,
            autoPan: false,
            autoPanPaddingTopLeft: [14, 14],
            autoPanPaddingBottomRight: [14, 14]
          });
        })(item.o, pt);
        if (pt === item.near.pt) markersById[item.o.id] = m;
        if (markerByPoint) markerByPoint.set(pt, m);
        batch.push(m);
      });
    });
    if (pinLayer.addLayers) pinLayer.addLayers(batch);
    else batch.forEach(function (m) { pinLayer.addLayer(m); });
  }

  var branchPanel = document.getElementById('branchPanel');
  var branchTitle = document.getElementById('branchTitle');
  var branchSub = document.getElementById('branchSub');
  var branchList = document.getElementById('branchList');
  var branchZoomMarker = null; // 點分店清單跳過去時，暫時標在該分店上的釘子
  var branchZoomOffer = null; // 目前分店清單屬於哪個優惠（取類別顏色／圖示用）
  var branchZoomPts = []; // 目前分店清單排序後的分店（與列表 data-i 對應）
  var showAllBtn = document.getElementById('showAllBtn');
  var branchOnly = false;
  var branchSavedView = null;

  // 定位失敗提示：自動載入時最多跳一次，避免一直打擾；使用者自己按「定位」則每次失敗都提示
  var locFailPanel = document.getElementById('locFailPanel');
  var locFailShown = false;

  function openLocFail(unsupported) {
    if (!locFailPanel) return;
    document.getElementById('locFailReason').textContent = unsupported
      ? '這個瀏覽器不支援定位，請改用下面的方式找附近的優惠。'
      : '定位失敗，可能是定位權限被拒絕、手機定位服務沒開，或是網路太慢逾時。';
    document.getElementById('locFailRetry').style.display = unsupported ? 'none' : '';
    locFailPanel.classList.add('show');
    locFailPanel.setAttribute('aria-hidden', 'false');
  }

  function closeLocFail() {
    if (!locFailPanel) return;
    locFailPanel.classList.remove('show');
    locFailPanel.setAttribute('aria-hidden', 'true');
  }

  // 只看某品牌分店時，把其他品牌的釘子暫時收起來，只留該品牌的分店圓點
  function enterBranchMode() {
    branchOnly = true;
    branchSavedView = { center: map.getCenter(), zoom: map.getZoom() };
    map.removeLayer(pinLayer);
    showAllBtn.hidden = false;
    updateBack();
    updateMaxSavings();
  }

  // 回到顯示全部優惠：清掉分店圓點、把釘子加回地圖、藏起回復按鈕
  function exitBranchMode() {
    if (!branchOnly) return;
    branchOnly = false;
    branchSavedView = null;
    clearBranchZoom();
    brandLayer.clearLayers();
    map.addLayer(pinLayer);
    showAllBtn.hidden = true;
    updateBack();
    updateMaxSavings();
  }

  // 清掉點分店清單時暫時標上的釘子（換篩選／縣市／定位、開別的優惠、再點另一間分店時呼叫）
  function clearBranchZoom() {
    if (!branchZoomMarker) return;
    map.removeLayer(branchZoomMarker);
    branchZoomMarker = null;
  }

  // 點分店清單某一列：關清單、把地圖 zoom 到該分店（街道層級），並在該點釘一個暫時標記
  function zoomToBranch(x) {
    if (!x || !x.p || !x.p.ll || !branchZoomOffer) return;
    closeBranches();
    clearBranchZoom();
    var cat = CATMAP[branchZoomOffer.cat];
    var name = x.p.n || branchZoomOffer.brand;
    var icon = L.divIcon({
      className: '',
      html: '<div class="pin is-sel" style="--c:' + esc(cat.color) + '"><span>' + esc(cat.emoji) + '</span></div>',
      iconSize: [38, 38],
      iconAnchor: [19, 34],
      popupAnchor: [0, -30]
    });
    branchZoomMarker = L.marker(x.p.ll, { icon: icon, title: name });
    branchZoomMarker.bindPopup(
      '<div class="pop" style="--c:' + esc(cat.color) + '">' +
        '<div class="pop-top">' +
          '<span class="pop-emoji">' + esc(cat.emoji) + '</span>' +
          '<div><b>' + menuLinkHTML(branchZoomOffer, name) + '</b><small>' + esc(branchZoomOffer.brand) + '</small></div>' +
        '</div>' +
        '<p class="pop-addr">📍 ' + esc(x.p.addr || '地址待補，點導航在 Google 地圖確認') + '</p>' +
        '<div class="pop-actions">' +
          '<a class="go" data-track="navigate_click" data-brand="' + esc(branchZoomOffer.id) + '" href="' + safeUrl(gmapsDir(x.p)) + '" target="_blank" rel="noopener noreferrer">導航過去</a>' +
          mapsLinkHTML(branchZoomOffer, x.p, 'Maps 看菜單') +
        '</div>' +
      '</div>', { maxWidth: 270 });
    branchZoomMarker.addTo(map);
    if (isMobileSheet()) { setSnap('peek'); snapCycleIdx = SNAP_CYCLE.indexOf('peek'); }
    centerOnPoint(x.p.ll[0], x.p.ll[1], 16);
    branchZoomMarker.openPopup();
    setTimeout(ensurePopupVisible, 400);
  }

  function openBranches(offer) {
    var pts = offer.points.slice().map(function (p) {
      return { p: p, d: hav(state.ref, { lat: p.ll[0], lng: p.ll[1] }) };
    }).sort(function (a, b) { return a.d - b.d; });
    branchZoomOffer = offer;
    branchZoomPts = pts;
    branchTitle.textContent = offer.brand + ' 全台 ' + pts.length + ' 間分店';
    branchSub.textContent = '依「' + state.refName + '」由近到遠排序，點分店列跳到地圖位置，點店名看官方菜單，點 Maps 看該店菜單/照片/評論，點導航直接出發';
    branchList.innerHTML = pts.map(function (x, i) {
      var name = x.p.n && x.p.n !== offer.brand ? x.p.n : offer.brand + ' 第 ' + (i + 1) + ' 間';
      return '<div class="branch" data-i="' + i + '" role="button" tabindex="0">' +
        '<div class="branch-main"><b>' + menuLinkHTML(offer, name) + '</b>' +
        '<span>' + esc(x.p.addr || '地址待補（Google 地圖可查）') + '</span></div>' +
        '<div class="branch-side"><em>' + fmtDist(x.d) + '</em>' +
        mapsLinkHTML(offer, x.p, 'Maps') +
        '<a data-track="navigate_click" data-brand="' + esc(offer.id) + '" href="' + safeUrl(gmapsDir(x.p)) + '" target="_blank" rel="noopener noreferrer">導航</a></div>' +
      '</div>';
    }).join('');
    branchPanel.classList.add('show');
    branchPanel.setAttribute('aria-hidden', 'false');
  }

  function closeBranches() {
    branchPanel.classList.remove('show');
    branchPanel.setAttribute('aria-hidden', 'true');
  }

  function markCard() {
    Array.prototype.forEach.call(listEl.querySelectorAll('.card'), function (el) {
      el.classList.toggle('is-sel', el.getAttribute('data-id') === state.sel);
    });
  }

  function cardHTML(item, rank) {
    var o = item.o;
    var cat = CATMAP[o.cat];
    var distTxt = item.near
      ? fmtDist(item.near.d) + ' · ' + cityOf(item.near.pt)
      : (o.note || '需線上查詢門市');
    var extra = item.near ? '' :
      '<a class="card-link" data-track="navigate_click" data-brand="' + esc(o.id) + '" href="' + safeUrl(gmapsSearch(o)) + '" target="_blank" rel="noopener noreferrer">在 Google 地圖查附近分店 ↗</a>';
    var regionTag = o.region && o.region !== '全台' ? '<span class="region">' + esc(o.region) + '專屬</span>' : '';
    var count = o.points.length
      ? '<button class="card-count" data-branches="' + esc(o.id) + '" type="button">共 ' + o.points.length + ' 間分店</button>'
      : '<span class="card-count">待查門市</span>';
    return '' +
      '<div class="card' + (state.sel === o.id ? ' is-sel' : '') + (o.advanceJoin ? ' advance-join' : '') + '" data-id="' + esc(o.id) + '" role="button" tabindex="0" style="--c:' + esc(cat.color) + '">' +
        '<div class="card-top">' +
          '<span class="card-emoji">' + esc(cat.emoji) + '</span>' +
          '<div class="card-title"><h3>' + menuLinkHTML(o) + regionTag + '</h3><p class="dist">' + esc(distTxt) + '</p></div>' +
          '<span class="card-rank">#' + rank + '</span>' +
        '</div>' +
        '<p class="card-offer">' + esc(o.offer) + '</p>' +
        '<p class="card-cond">' + esc(o.cond) + '</p>' +
         '<div class="card-tags">' + tagsHTML(o) + advanceHTML(o) + verificationHTML(o) + savingsHTML(o) + '</div>' +
        (o.savings ? '<p class="savings-basis">' + esc(o.savings.basis) + '（估計值，依條件為準）</p>' : '') +
        memberHTML(o) + recommendHTML(o) +
        '<div class="card-foot"><a class="card-src" data-track="source_click" data-brand="' + esc(o.id) + '" href="' + safeUrl(o.srcUrl) + '" target="_blank" rel="noopener noreferrer" title="打開提到這個優惠的原始貼文">查看出處 ↗</a><span class="card-srcname">' + esc(o.srcLabel) + '</span>' + count + shareBtnHTML(o) + '</div>' +
        extra +
      '</div>';
  }

  // 「這個月來得及嗎」三組（全清單口徑，三組加總＝篩選後總筆數）：
  // ok＝不用提前加入（免會員或當月加入就來得及，practical 的 noAdvanceJoin）；
  // advance＝明示需提前加入（advanceJoin，cond 明示）；unknown＝其餘，入會時機未明示，不編造期限。
  function intimeBucket(o) {
    if (o.advanceJoin) return 'advance';
    if (o.practical && o.practical.indexOf('noAdvanceJoin') !== -1) return 'ok';
    return 'unknown';
  }
  // 距生日月還有幾個月：0＝就是這個月；1–11＝未來（上個月生日的人視為明年同月，照下一次算）。
  function monthsUntilBirthday() {
    return (state.month - (new Date().getMonth() + 1) + 12) % 12;
  }
  // 判定規則：生日月還沒到（≥1 個月後）→ 現在加入就趕在生日月之前，需提前那組也來得及；
  // 就是這個月 → 需提前那組可能來不及（只知道月份不知道日子，所以說「可能」不說「一定」）。
  function intimeLabel(bucket) {
    if (bucket === 'ok') return '現在加還來得及';
    if (bucket === 'advance') return monthsUntilBirthday() === 0 ? '需提前・可能來不及' : '需提前・現在加來得及';
    return '時機不明';
  }
  function intimeCounts(items) {
    var c = { ok: 0, advance: 0, unknown: 0 };
    items.forEach(function (it) { c[intimeBucket(it.o)]++; });
    return c;
  }
  // 清單上方的三組 chip（只在生日月模式出現）：點一組只看那組，再點一次回到全部。
  // 筆數以其他篩選（類別／條件／搜尋）後的清單為準，三組加總＝該清單總筆數，選了哪組都不變，方便切換比較。
  function renderIntimeRow(baseItems) {
    var row = document.getElementById('intimeRow');
    if (!row) return;
    if (!state.month) { row.hidden = true; row.innerHTML = ''; return; }
    var c = intimeCounts(baseItems);
    row.hidden = false;
    row.innerHTML = ['ok', 'advance', 'unknown'].map(function (b) {
      var on = state.intime === b;
      return '<button type="button" class="intime-chip intime-' + b + (on ? ' is-on' : '') +
        '" data-intime="' + b + '" aria-pressed="' + on + '">' +
        esc(intimeLabel(b)) + ' <b>' + c[b] + '</b></button>';
    }).join('') + (state.intime
      ? '<button type="button" class="intime-chip intime-clear" data-intime="">看全部 ' + baseItems.length + ' 筆</button>'
      : '');
  }

  // 生日月模式面板：多數優惠是「生日當月／當日」制，不分月份，所以這裡不篩掉任何優惠，
  // 而是把當月可領清單（下方卡片，篩選照常疊加）與提前加入提醒講清楚。
  // items＝其他篩選後、未套「來得及嗎」分組的清單，三組筆數以它為準加總對齊。
  function monthPanelHTML(items) {
    if (!state.month) return '';
    var member = items.filter(function (it) { return it.o.tags.indexOf('member') !== -1; });
    var advance = items.filter(function (it) { return it.o.advanceJoin; });
    var c = intimeCounts(items);
    var until = monthsUntilBirthday();
    var when = until === 0 ? '就是這個月' : until + ' 個月後';
    var names = advance.slice(0, 8).map(function (it) { return esc(it.o.brand); }).join('、');
    var rule = until === 0
      ? '你的生日月就是這個月：<b>' + c.ok + ' 筆現在加還來得及</b>（不用提前加入）；<b>' + c.advance +
        ' 筆明示需提前加入，這個月才加可能來不及</b>；' + c.unknown + ' 筆入會時機未明示，不確定，越早加越保險。'
      : '距離你的生日月還有 ' + until + ' 個月：<b>' + c.ok + ' 筆現在加還來得及</b>（不用提前加入）；<b>' + c.advance +
        ' 筆明示需提前加入，現在先加就趕得上</b>，拖到生日月才加可能來不及；' + c.unknown +
        ' 筆入會時機未明示，不確定，現在先加最保險。';
    return '<div class="month-panel">' +
      '<b>🎂 ' + state.month + ' 月壽星模式</b>（' + when + '）' +
      '<p>下方清單就是 ' + state.month + ' 月可領的優惠，共 ' + items.length + ' 筆（類別／條件／搜尋篩選照常疊加）。' +
      '多數是生日當月或當日使用，卡片條件會寫明，實際以店家公告為準。</p>' +
      '<p><b>這個月來得及嗎：</b>' + rule +
      '清單上方三個按鈕可以只看其中一組，三組加起來就是共 ' + items.length + ' 筆。</p>' +
      '<p><b>提前加入提醒：</b>清單裡需會員的共 ' + member.length + ' 筆，其中 ' +
      '<b>' + advance.length + ' 筆明示要提前加入</b>' + (names ? '（' + names + (advance.length > 8 ? ' 等' : '') + '）' : '') +
      '，建議生日前一個月就先加入。點卡片上的「加入會員」可直接前往官方入會頁。</p>' +
      '<p class="month-privacy">生日月份只存在這台裝置的瀏覽器，不會上傳。</p>' +
      '</div>';
  }

  function render() {
    var baseItems = visibleOffers();
    var items = (state.month && state.intime)
      ? baseItems.filter(function (it) { return intimeBucket(it.o) === state.intime; })
      : baseItems;
    renderIntimeRow(baseItems);
    lastItems = items;
    drawPins(items);
    updateMaxSavings();
    var withStores = items.filter(function (it) { return it.near; });
    var noStores = items.filter(function (it) { return !it.near; });
    var html = '';
    var infoHtml = monthPanelHTML(baseItems);
    infoHtml += '<div class="note-card"><b>領取前先看：</b>這些是「生日當月／生日當天」的壽星優惠，不分哪個月份生日都能用；多數品牌要「提前加入會員」才收得到生日券，當月才註冊常會領不到，到店記得帶證件。<b>紅框卡片與紅圈釘子＝明示需提前加入會員</b>，生日前先辦好。每張卡片下方的「查看出處」會直接連到提到這項優惠的貼文或文章，實際內容以店家公告為準。本站只做匿名流量統計（例如各品牌被查看、入會連結被點擊的次數），不收集個人資料。' + (DATA.updated ? '<br><small>資料更新：' + esc(DATA.updated) + '</small>' : '') + '</div>';
    withStores.forEach(function (item, i) { html += cardHTML(item, i + 1); });
    if (!items.length) html += '<p class="empty">' + (state.q ? '找不到符合的優惠，換個關鍵字試試。' : '這個組合沒有符合的優惠，換個條件試試。') + '</p>';
    if (noStores.length) {
      html += '<div class="nostore-section"><h3 class="nostore-title">無門市專區 · 共 ' + noStores.length + ' 個優惠</h3>' +
        '<p class="nostore-note">這些優惠目前沒有門市點位，不會出現在地圖上；有些是線上限定，有些是門市資料還在補。點卡片看內容，「查看出處」有原始來源。</p>';
      noStores.forEach(function (item, i) { html += cardHTML(item, withStores.length + i + 1); });
      html += '</div>';
    }
    html += '<div class="note-card" style="border-color:#EADCCB;background:#FFFDFA;color:#6B5B52;margin-top:6px">主要出處：' +
      '<a href="https://www.threads.com/@mzx_9052/post/DgpyQqCmB-B" target="_blank" rel="noopener noreferrer" style="color:#FF5A5F">mzx_9052 討論串</a>、' +
      '<a href="https://www.threads.com/@couplelovemoney/post/DgU6nCck5wl" target="_blank" rel="noopener noreferrer" style="color:#FF5A5F">couplelovemoney 優惠圖文</a>、' +
      '<a href="https://www.threads.com/@ttzz.12.80/post/DghlmDQk1_8" target="_blank" rel="noopener noreferrer" style="color:#FF5A5F">ttzz.12.80 懶人包</a>、' +
      '<a href="https://www.threads.com/@record.food_j/post/DV29V8SkqBz" target="_blank" rel="noopener noreferrer" style="color:#FF5A5F">record.food_j</a>、' +
      '<a href="https://www.beauty321.com/post/73819" target="_blank" rel="noopener noreferrer" style="color:#FF5A5F">BEAUTY 美人圈</a>、' +
      '<a href="https://supertaste.tvbs.com.tw/food/361436" target="_blank" rel="noopener noreferrer" style="color:#FF5A5F">食尚玩家</a>。<br>' +
      '地圖免費開放，維護與每月查證靠大家支持：<a href="https://vocus.cc/pay/donate/@jokerandsharen?donateSourceType=exclusiveLink" target="_blank" rel="noopener noreferrer" style="color:#FF5A5F">支持地圖維護（方格子贊助）</a>，金額用途公開。<br>' +
      '<button class="contact-foot-btn" id="contactBtn" type="button" aria-haspopup="dialog">與我聯絡／回報優惠</button></div>';
    listEl.innerHTML = html;
    var infoEl = document.getElementById('infoDynamic');
    if (infoEl) infoEl.innerHTML = infoHtml;
    var sumEl = document.getElementById('infoSummary');
    if (sumEl) {
      var ic = intimeCounts(baseItems);
      sumEl.textContent = state.month
        ? '🎂 ' + state.month + ' 月壽星 · 來得及 ' + ic.ok + ' · ' +
          (monthsUntilBirthday() === 0 ? '可能來不及 ' : '需提前 ') + ic.advance +
          ' · 時機不明 ' + ic.unknown + ' · 說明'
        : '說明與提醒：懶人包 · 提前加入 · 領取前先看';
    }

    listTitle.textContent = state.sortSavings ? '約省金額高→低' : (state.located ? '離你最近' : '離' + state.refName + '最近');
    var catTxt = activeCatsList().map(function (id) { return CATMAP[id].label; }).join('、');
    listSub.textContent = '共 ' + withStores.length + ' 個優惠' +
      (state.month && state.intime ? '（只看「' + intimeLabel(state.intime) + '」）' : '') +
      (catTxt ? ' · 已選類型：' + catTxt : '') +
      ' · 點卡片看地圖' + (noStores.length ? ' · 另有 ' + noStores.length + ' 個無門市優惠在下方' : '');
  }

  function selectOffer(id, opts) {
    var offer = DATA.offers.filter(function (o) { return o.id === id; })[0];
    if (!offer) return;
    captureBack();
    // 開別的優惠時，清掉分店清單暫時標上的釘子
    clearBranchZoom();
    // 若正在只看分店，先回到全部優惠，否則地圖上沒有該優惠的釘子可定位
    if (branchOnly) exitBranchMode();
    state.sel = id;
    markCard();
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    var near = nearestFor(offer);
    if (!near) {
      track('card_open', { brand: id });
      toast(offer.brand + ' 沒有門市座標，請用卡片上的地圖連結查詢');
      return;
    }
    var marker = markersById[id];
    if (marker) {
      showMarkerPopup(marker, near);
    }
    if (opts && opts.fromShare && isMobileSheet()) {
      setSnap('half'); snapCycleIdx = SNAP_CYCLE.indexOf('half');
      var sc = listEl.querySelector('.card[data-id="' + id + '"]');
      if (sc && sc.scrollIntoView) sc.scrollIntoView({ block: 'center' });
    } else if (isMobileSheet() && sheetSnap() !== 'peek') {
      // 點卡片看地圖：抽屜收起到 peek，地圖與資訊窗完整露出來
      setSnap('peek');
      snapCycleIdx = SNAP_CYCLE.indexOf('peek');
      setTimeout(function () {
        centerOnPoint(near.pt.ll[0], near.pt.ll[1], Math.max(map.getZoom(), 16));
        setTimeout(ensurePopupVisible, 120);
      }, 340);
    }
  }

  // 把店家移到街道層級並開資訊窗。
  // 16 級以上不叢集，所以直接 setView 跳到 16，不走 markercluster 的縮放動畫
  //（動畫收尾時會把剛開好的資訊窗連同 marker 移除，手機上會看到資訊窗一閃就消失）。
  function showMarkerPopup(marker, near) {
    var z = Math.max(map.getZoom(), 16);
    if (map.getZoom() < 16 || !marker._icon) {
      markProg(2500);
      map.invalidateSize();
      map.setView(near.pt.ll, z, { animate: false, reset: true });
    }
    centerOnPoint(near.pt.ll[0], near.pt.ll[1], z);
    if (marker._icon) marker.openPopup();
    setTimeout(ensurePopupVisible, 400);
  }

  function buildChips() {
    var catBox = document.getElementById('catChips');
    var all = '<button class="chip" data-cat="all" aria-pressed="true">全部</button>';
    catBox.innerHTML = all + CATS.map(function (c) {
      return '<button class="chip" data-cat="' + esc(c.id) + '" aria-pressed="false"><span class="em">' + esc(c.emoji) + '</span>' + esc(c.label) + '</button>';
    }).join('');
    function syncCatChips() {
      Array.prototype.forEach.call(catBox.children, function (b) {
        var id = b.getAttribute('data-cat');
        b.setAttribute('aria-pressed', String(id === 'all' ? !activeCatsList().length : !!state.cats[id]));
      });
    }
    catBox.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.chip');
      if (!btn) return;
      var id = btn.getAttribute('data-cat');
      if (id === 'all') state.cats = {};
      else if (state.cats[id]) delete state.cats[id];
      else state.cats[id] = true;
      syncCatChips();
      render();
    });

    var tagBox = document.getElementById('tagChips');
    var tagKeys = ['free', 'bogo', 'member', 'birthday', 'month'];
    var practicalKeys = ['verifiedOnly', 'noAdvanceJoin', 'solo', 'noId'];
    tagBox.innerHTML = tagKeys.map(function (k) {
      return '<button class="chip" data-tag="' + esc(k) + '" aria-pressed="false">' + esc(TAG_LABEL[k]) + '</button>';
    }).join('') + practicalKeys.map(function (k) {
      return '<button class="chip practical" data-practical="' + esc(k) + '" aria-pressed="false">' + esc(PRACTICAL_LABEL[k]) + '</button>';
    }).join('') + '<button class="chip practical" data-sort-savings="1" aria-pressed="false" title="依推估的約省金額由高到低排序，無法估的排最後">約省金額排序</button>';
    tagBox.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.chip');
      if (!btn) return;
      if (btn.getAttribute('data-sort-savings')) {
        state.sortSavings = !state.sortSavings;
        btn.setAttribute('aria-pressed', String(state.sortSavings));
        if (state.sortSavings) track('sort_savings', {});
        render();
        return;
      }
      var pk = btn.getAttribute('data-practical');
      if (pk) {
        state.practical[pk] = !state.practical[pk];
        btn.setAttribute('aria-pressed', String(!!state.practical[pk]));
        render();
        return;
      }
      var k = btn.getAttribute('data-tag');
      state.tags[k] = !state.tags[k];
      btn.setAttribute('aria-pressed', String(!!state.tags[k]));
      render();
    });
  }

  function buildMonthSelect() {
    var sel = document.getElementById('monthSel');
    if (!sel) return;
    var clearBtn = document.getElementById('monthClear');
    var hint = document.getElementById('monthHint');
    for (var m = 1; m <= 12; m++) {
      var opt = document.createElement('option');
      opt.value = String(m);
      opt.textContent = m + ' 月';
      sel.appendChild(opt);
    }
    function sync() {
      sel.value = state.month ? String(state.month) : '';
      if (clearBtn) clearBtn.hidden = !state.month;
      if (hint) hint.textContent = state.month
        ? '已設定 ' + state.month + ' 月，清單上方有「來得及嗎」分組與提前加入提醒'
        : '設定後看當月可領清單與提前加入提醒，只存在這台裝置';
    }
    sel.addEventListener('change', function () {
      state.month = parseInt(sel.value, 10) || 0;
      state.intime = ''; // 換月份重新判定，先回到看全部
      try {
        if (state.month) window.localStorage.setItem('bday-month', String(state.month));
        else window.localStorage.removeItem('bday-month');
      } catch (e) { /* 存不了就只影響這次瀏覽 */ }
      if (state.month) track('month_mode', { month: state.month });
      sync();
      render();
    });
    if (clearBtn) clearBtn.addEventListener('click', function () {
      sel.value = '';
      sel.dispatchEvent(new Event('change'));
    });
    sync();
  }

  function buildCitySelect() {
    var sel = document.getElementById('citySel');
    var html = '<option value="me">📍 我的位置</option>';
    CITIES.forEach(function (c) {
      html += '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>';
    });
    sel.innerHTML = html;
    sel.value = 'me';
    sel.addEventListener('change', function () {
      if (sel.value === 'me') { locate(false); return; }
      var c = CITIES.filter(function (x) { return x.id === sel.value; })[0];
      if (!c) return;
      state.city = c.id;
      state.located = false;
      state.ref = { lat: c.lat, lng: c.lng };
      state.refName = c.name === '全台' ? '台灣中心' : c.name;
      goTo(c.lat, c.lng, c.zoom);
      if (meMarker) { meMarker.remove(); meMarker = null; }
      if (pickMarker) { pickMarker.remove(); pickMarker = null; }
      render();
    });
  }

  function buildSearch() {
    var input = document.getElementById('searchInput');
    var clearBtn = document.getElementById('searchClear');
    if (!input) return;
    var timer = null;
    var trackTimer = null;
    var lastTrackedQ = '';
    function apply() {
      state.q = normSearch(input.value);
      clearBtn.hidden = !input.value;
      render();
      // 搜尋詞統計：停下來 800ms 才送一次，避免逐字灌水；含 0 結果（待補清單來源）
      clearTimeout(trackTimer);
      if (state.q && state.q !== lastTrackedQ) {
        trackTimer = setTimeout(function () {
          lastTrackedQ = state.q;
          track('search', { results: visibleOffers().length }); // 不送搜尋詞原文，只記結果數（隱私）
        }, 800);
      }
    }
    input.addEventListener('input', function () {
      clearBtn.hidden = !input.value;
      clearTimeout(timer);
      timer = setTimeout(apply, 120);
    });
    clearBtn.addEventListener('click', function () {
      input.value = '';
      clearTimeout(timer);
      apply();
      input.focus();
    });
  }

  function locate(showError) {
    if (!navigator.geolocation) {
      statusEl.textContent = '瀏覽器不支援定位，先用台北車站幫你排';
      if (showError || !locFailShown) { locFailShown = true; openLocFail(true); }
      return;
    }
    statusEl.textContent = '正在取得你的位置…';
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude;
      var lng = pos.coords.longitude;
      state.ref = { lat: lat, lng: lng };
      state.refName = '你的位置';
      state.located = true;
      if (pickMarker) { pickMarker.remove(); pickMarker = null; }
      if (meMarker) meMarker.remove();
      meMarker = L.marker([lat, lng], {
        icon: L.divIcon({ className: '', html: '<div class="pin-me"></div>', iconSize: [20, 20], iconAnchor: [10, 10] }),
        zIndexOffset: 1000,
        interactive: false
      }).addTo(map);
      statusEl.textContent = '已用你的位置排序（誤差約 ' + Math.round(pos.coords.accuracy) + ' 公尺）';
      document.getElementById('citySel').value = 'me';
      goTo(lat, lng, 14);
      render();
    }, function (err) {
      statusEl.textContent = '定位未開啟，先用台北車站排序（可改選縣市）';
      if (showError || (err && err.code === 1 && !locFailShown)) { locFailShown = true; openLocFail(false); }
      else if (showError) toast('定位失敗，先以台北車站排序');
      if (!state.located && !state.sel) {
        goTo(state.ref.lat, state.ref.lng, 14);
        render();
      }
    }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 });
  }

  function bindUI() {
    // 入會／導航／出處連結點擊：統一用 data-track 屬性委派計數
    document.addEventListener('click', function (ev) {
      var sb = ev.target.closest ? ev.target.closest('[data-share-offer]') : null;
      if (sb) {
        ev.preventDefault(); ev.stopPropagation();
        shareOffer(DATA.offers.filter(function (o) { return o.id === sb.getAttribute('data-share-offer'); })[0]);
        return;
      }
      var ib = ev.target.closest ? ev.target.closest('[data-intime]') : null;
      if (ib) {
        var bucket = ib.getAttribute('data-intime');
        state.intime = (bucket && state.intime !== bucket) ? bucket : '';
        track('intime_filter', { dim: state.intime || 'clear' });
        render();
        return;
      }
      var a = ev.target.closest ? ev.target.closest('[data-track]') : null;
      if (a) track(a.getAttribute('data-track'), { brand: a.getAttribute('data-brand') || '', dim: a.getAttribute('data-dim') || '' });
    });
    window.addEventListener('resize', function () {
      map.invalidateSize();
      if (!isMobileSheet()) sheet.style.transform = '';
      syncSheetPadding();
    });
    setTimeout(function () { map.invalidateSize(); }, 600);
    if (window.ResizeObserver) {
      new ResizeObserver(function () { map.invalidateSize(); }).observe(document.getElementById('map'));
    }
    listEl.addEventListener('click', function (ev) {
      if (ev.target.closest('a') || ev.target.closest('[data-share-offer]') || ev.target.closest('.recommend')) return;
      var b = ev.target.closest('.card-count[data-branches]');
      if (b) {
        ev.stopPropagation();
        var bo = DATA.offers.filter(function (o) { return o.id === b.getAttribute('data-branches'); })[0];
        if (bo) openBranches(bo);
        return;
      }
      var card = ev.target.closest('.card');
      if (card) selectOffer(card.getAttribute('data-id'));
    });
    listEl.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      if (ev.target.closest('a')) return;
      var card = ev.target.closest('.card');
      if (card) { ev.preventDefault(); selectOffer(card.getAttribute('data-id')); }
    });

    document.getElementById('locBtn').addEventListener('click', function () { locate(true); });

    // 底部抽屜：點按把手循環三段；拖曳把手（或標題列空白處）放開吸附最近一段
    var suppressHandleClick = false;
    sheetHandle.addEventListener('click', function () {
      if (suppressHandleClick) { suppressHandleClick = false; return; }
      if (isMobileSheet()) cycleSnap();
    });
    (function bindSheetDrag() {
      var drag = null;
      function dragStart(ev) {
        if (!isMobileSheet()) return;
        if (ev.target.closest && ev.target.closest('button, select, input, a') && ev.target !== sheetHandle && !sheetHandle.contains(ev.target)) return;
        var mainH = window.innerHeight;
        drag = {
          startY: ev.clientY,
          startVisible: sheetVisiblePx(sheetSnap()),
          mainH: mainH,
          moved: false,
          lastY: ev.clientY,
          lastT: Date.now(),
          velocity: 0
        };
        sheet.classList.add('dragging');
        if (ev.pointerId !== undefined && sheet.setPointerCapture) {
          try { sheet.setPointerCapture(ev.pointerId); } catch (e) { /* 忽略 */ }
        }
      }
      function dragMove(ev) {
        if (!drag) return;
        var dy = ev.clientY - drag.startY;
        if (Math.abs(dy) > 4) drag.moved = true;
        var now = Date.now();
        if (now > drag.lastT) drag.velocity = (ev.clientY - drag.lastY) / (now - drag.lastT); // px/ms，向下為正
        drag.lastY = ev.clientY;
        drag.lastT = now;
        var visible = Math.max(SNAP_PEEK_PX, Math.min(drag.mainH, drag.startVisible - dy));
        sheet.style.transform = 'translateY(' + (drag.mainH - visible) + 'px)';
        drag.visible = visible;
        if (ev.cancelable) ev.preventDefault();
      }
      function dragEnd() {
        if (!drag) return;
        var d = drag;
        drag = null;
        sheet.classList.remove('dragging');
        if (!d.moved) { sheet.style.transform = ''; return; } // 交給 click 循環
        suppressHandleClick = true;
        // 依放開位置＋甩動速度投影吸附：一次拖曳可直達 full（最上）或 peek（最下），
        // 不再只跳一段（舊版從 peek 快速上拉會被拉回 half，感覺卡住）
        var snaps = ['peek', 'half', 'full'];
        var projected = d.visible - d.velocity * 180;
        projected = Math.max(SNAP_PEEK_PX, Math.min(d.mainH, projected));
        var target = snaps.reduce(function (best, s) {
          return Math.abs(sheetVisiblePx(s) - projected) < Math.abs(sheetVisiblePx(best) - projected) ? s : best;
        }, 'half');
        setSnap(target);
        snapCycleIdx = Math.max(0, SNAP_CYCLE.indexOf(target));
      }
      [sheetHandle, sheet.querySelector('.sheet-head')].forEach(function (el) {
        if (!el) return;
        el.addEventListener('pointerdown', dragStart);
      });
      sheet.addEventListener('pointermove', dragMove);
      sheet.addEventListener('pointerup', dragEnd);
      sheet.addEventListener('pointercancel', dragEnd);
    })();
    syncSheetPadding();

    document.getElementById('shareBtn').addEventListener('click', function () {
      track('share_click');
      var data = {
        title: '生日優惠地圖',
        text: '台灣壽星生日優惠，地圖上就近找、一鍵導航，每筆都附出處。',
        url: location.href
      };
      if (navigator.share) {
        navigator.share(data).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(location.href).then(function () { toast('連結已複製'); });
      }
    });

    document.getElementById('legendBtn').addEventListener('click', function () {
      toast('釘子顏色代表類別：' + CATS.map(function (c) { return c.emoji + c.label; }).join(' ') + '；紅色外圈＝需提前加入會員');
    });

    showAllBtn.addEventListener('click', function () {
      var saved = branchSavedView;
      exitBranchMode();
      if (saved) {
        markProg(1200);
        map.setView(saved.center, saved.zoom, { animate: false });
        browseView = { center: map.getCenter(), zoom: map.getZoom() };
        lastBrowseAt = Date.now();
      }
    });

    if (backBtn) backBtn.addEventListener('click', restoreBack);

    document.getElementById('branchClose').addEventListener('click', closeBranches);
    branchPanel.addEventListener('click', function (ev) {
      if (ev.target === branchPanel) closeBranches();
    });
    // 點分店清單某一列：跳到該分店的地圖位置；點「導航」則照常開 Google 地圖，不觸發跳轉
    branchList.addEventListener('click', function (ev) {
      if (ev.target.closest('a')) return;
      var row = ev.target.closest('.branch');
      if (!row) return;
      zoomToBranch(branchZoomPts[parseInt(row.getAttribute('data-i'), 10)]);
    });
    branchList.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      if (ev.target.closest('a')) return;
      var row = ev.target.closest('.branch');
      if (!row) return;
      ev.preventDefault();
      zoomToBranch(branchZoomPts[parseInt(row.getAttribute('data-i'), 10)]);
    });
    var contactPanel = document.getElementById('contactPanel');
    var contactOpener = null;
    function openContact(opener) {
      contactOpener = opener || null;
      contactPanel.classList.add('show');
      contactPanel.setAttribute('aria-hidden', 'false');
      document.getElementById('contactClose').focus();
      // footer「訂閱免費電子報」重用聯絡面板裡既有的訂閱表單，直接捲到表單位置
      if (opener && opener.id === 'brandSubscribeBtn') {
        var sf = document.getElementById('subscribeForm');
        if (sf && sf.scrollIntoView) setTimeout(function () { sf.scrollIntoView({ block: 'center' }); }, 50);
      }
    }
    function closeContact() {
      if (!contactPanel.classList.contains('show')) return;
      contactPanel.classList.remove('show');
      contactPanel.setAttribute('aria-hidden', 'true');
      var cb = contactOpener || document.getElementById('contactTopBtn'); if (cb) cb.focus();
    }
    Array.prototype.forEach.call(document.querySelectorAll('.js-contact-link'), function (a) {
      a.href = CONTACT_FORM_URL;
    });
    // 聯絡入口：頂欄「聯絡我」文字鈕（不要信封 icon，Van 2026-12-25 更正）＋清單底部按鈕
    document.addEventListener('click', function (ev) {
      if (!ev.target.closest) return;
      var opener = ev.target.closest('#contactTopBtn, #contactBtn, #brandSubscribeBtn');
      if (opener) openContact(opener);
    });
    document.getElementById('contactClose').addEventListener('click', closeContact);
    // 免費電子報訂閱：可選、不強迫（Van 2027-01-01）。生日月份選填。
    var subForm = document.getElementById('subscribeForm');
    if (subForm) subForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var status = document.getElementById('subStatus');
      var btn = document.getElementById('subSubmit');
      var email = document.getElementById('subEmail').value.trim();
      var month = document.getElementById('subMonth').value;
      function fail(msg) { status.textContent = msg; status.className = 'sub-status err'; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { fail('Email 好像少了什麼，再檢查一下。'); return; }
      if (!document.getElementById('subConsent').checked) { fail('要勾選同意訂閱，我才會寄給你喔。'); return; }
      btn.disabled = true; status.textContent = '送出中…'; status.className = 'sub-status';
      fetch('/api/subscribe', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: email,
          birth_month: month === '' ? null : Number(month),
          consent: true,
          website: document.getElementById('subWebsite').value
        })
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); })
        .then(function (res) {
          btn.disabled = false;
          if (res.j && res.j.ok) {
            status.textContent = res.j.already ? '你已經訂閱過了，不用重複訂。' : '訂閱完成，謝謝你。開始寄送時會寄到你的信箱。';
            status.className = 'sub-status ok';
            subForm.reset();
          } else if (res.status === 429) { fail('送太多次了，等一分鐘再試。'); }
          else { fail('送出失敗，稍後再試，或直接寄信給我。'); }
        }).catch(function () { btn.disabled = false; fail('網路好像不通，稍後再試，或直接寄信給我。'); });
    });
    contactPanel.addEventListener('click', function (ev) {
      if (ev.target === contactPanel) closeContact();
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { closeBranches(); closeContact(); closeLocFail(); }
    });

    // 圖釘按鈕保留功能、不用 emoji icon（Van 2026-12-25 更正）：SVG 圖釘＋「選位置」
    var pickBtn = document.getElementById('pickBtn');
    function setPicking(on) {
      state.picking = on;
      pickBtn.classList.toggle('active', on);
      pickBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      map.getContainer().classList.toggle('picking', on);
    }
    function startPicking() {
      setPicking(true);
      toast('點地圖上任一點，就用那裡幫你找最近的優惠');
    }
    pickBtn.addEventListener('click', function () {
      if (state.picking) {
        setPicking(false);
        toast('已取消選點');
      } else {
        startPicking();
      }
    });

    // 定位失敗提示的三個按鈕
    document.getElementById('locFailClose').addEventListener('click', closeLocFail);
    locFailPanel.addEventListener('click', function (ev) {
      if (ev.target === locFailPanel) closeLocFail();
    });
    document.getElementById('locFailRetry').addEventListener('click', function () {
      closeLocFail();
      locate(true);
    });
    document.getElementById('locFailCity').addEventListener('click', function () {
      closeLocFail();
      document.getElementById('citySel').focus();
      toast('請從清單上方選單選縣市');
    });
    document.getElementById('locFailPick').addEventListener('click', function () {
      closeLocFail();
      startPicking();
    });

    map.on('click', function (e) {
      if (!state.picking) return;
      var lat = e.latlng.lat;
      var lng = e.latlng.lng;
      setPicking(false);
      state.ref = { lat: lat, lng: lng };
      state.refName = '你選的地點';
      state.located = false;
      if (pickMarker) pickMarker.remove();
      pickMarker = L.marker([lat, lng], {
        icon: L.divIcon({ className: '', html: '<div class="pin-pick"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }),
        zIndexOffset: 1000,
        interactive: false
      }).addTo(map);
      goTo(lat, lng, Math.max(map.getZoom(), 13));
      render();
      toast('已用你選的地點重新排序');
    });

    map.on('moveend', function () {
      updateMaxSavingsSoon(); // 程式跳轉後範圍也變了，提示跟著更新
      if (Date.now() < progUntil) return;
      browseView = { center: map.getCenter(), zoom: map.getZoom() };
      lastBrowseAt = Date.now();
    });

    map.on('popupopen', function (e) {
      captureBack();
      markProg(1500);
      // 點地圖釘子時若抽屜全開覆蓋地圖，降到半屏，清單卡片同步高亮（下方 markCard）
      if (isMobileSheet() && sheetSnap() === 'full') setSnap('half');
      var src = e.popup._source;
      setTimeout(ensurePopupVisible, 30);
      var id = src && src.__offerId;
      if (id) {
        track('card_open', { brand: id });
        state.sel = id;
        markCard();
        var card = listEl.querySelector('.card[data-id="' + id + '"]');
        if (card) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        var offer = DATA.offers.filter(function (o) { return o.id === id; })[0];
        bindPopupActions(offer);
      }
    });

  }

  function openFromHash() {
    var id = (location.hash || '').replace('#', '');
    if (!id) return;
    var found = DATA.offers.some(function (o) { return o.id === id; });
    if (found) selectOffer(id, { fromShare: true });
    else toast('這個分享連結的優惠已下架或不存在，先看全部優惠');
  }

  setTimeout(function () {
    if (!state.located && !state.sel) goTo(state.ref.lat, state.ref.lng, 14);
  }, 700);

  track('pageview', {
    ref: document.referrer ? (function () { try { return new URL(document.referrer).hostname; } catch (e) { return ''; } })() : '',
    device: window.innerWidth < 900 ? 'mobile' : 'desktop'
  });
  // 加到主畫面提示：手機、未安裝、未關閉過才顯示；Android 用 beforeinstallprompt，
  // iOS Safari 沒有該事件，顯示手動步驟。關閉後記在 localStorage，不再打擾。
  (function installHint() {
    var hint = document.getElementById('installHint');
    if (!hint || window.innerWidth >= 900) return;
    var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    var dismissed = false;
    try { dismissed = !!window.localStorage.getItem('bday-install-dismissed'); } catch (e) {}
    if (standalone || dismissed) return;
    var deferred = null;
    var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    function show() { hint.hidden = false; }
    window.addEventListener('beforeinstallprompt', function (ev) {
      ev.preventDefault(); deferred = ev; show();
    });
    if (isIOS) setTimeout(show, 2500);
    document.getElementById('installClose').addEventListener('click', function () {
      hint.hidden = true;
      try { window.localStorage.setItem('bday-install-dismissed', '1'); } catch (e) {}
    });
    document.getElementById('installBtn').addEventListener('click', function () {
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.then(function () { hint.hidden = true; deferred = null; });
      } else {
        toast('點 Safari 下方分享按鈕，再選「加入主畫面」');
      }
    });
  })();
  buildChips();
  buildMonthSelect();
  buildCitySelect();
  buildSearch();
  bindUI();
  render();
  locate(false);
  setTimeout(openFromHash, 1000);
})();
