/* =====================================================================
 * 北京行程 2027 — App 邏輯
 * 純靜態 PWA：無後端、可離線、數據在 js/data.js
 * ===================================================================== */
(function () {
  'use strict';

  var TRIP = window.TRIP;
  var CATS = TRIP.categories;
  var POIS = TRIP.pois;
  var DAYS = TRIP.days;
  var WEEK = ['日', '一', '二', '三', '四', '五', '六'];

  // ------------------------------------------------------------------
  // 小工具
  // ------------------------------------------------------------------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function loadJSON(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ }
  }

  // 測試用網址參數：?now=2027-01-05T12:30:00%2B08:00 &tab=map &day=2027-01-06 &mockpos=39.9130,116.3970
  var qs = new URLSearchParams(location.search);
  var nowOffset = 0;
  if (qs.get('now')) {
    var fake = Date.parse(qs.get('now'));
    if (!isNaN(fake)) nowOffset = fake - Date.now();
  }
  var mockPos = null;
  if (qs.get('mockpos')) {
    var mp = qs.get('mockpos').split(',').map(Number);
    if (mp.length === 2 && !isNaN(mp[0]) && !isNaN(mp[1])) mockPos = mp;
  }
  // 開發驗證用：模擬實時定位（不影響正常使用）
  if (mockPos && navigator.geolocation) {
    navigator.geolocation.watchPosition = function (ok) {
      var fire = function () {
        ok({ coords: { latitude: mockPos[0], longitude: mockPos[1], accuracy: 18, heading: null, speed: null, altitude: null }, timestamp: Date.now() });
      };
      setTimeout(fire, 350);
      return setInterval(fire, 4000);
    };
    navigator.geolocation.clearWatch = function (id) { clearInterval(id); };
    navigator.geolocation.getCurrentPosition = function (ok) {
      setTimeout(function () { ok({ coords: { latitude: mockPos[0], longitude: mockPos[1], accuracy: 18 } }); }, 350);
    };
  }

  var IC = {
    pin: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/></svg>',
    map: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3.5 6.2v13.3L9 17.3l6 2.2 5.5-2.2V4L15 6.2 9 4z"/><path d="M9 4v13.3M15 6.2v13.3"/></svg>',
    nav: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 20 21l-8-4.2L4 21 12 2.5z"/></svg>',
    apple: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.4 12.9c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.2.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.5-1-2.5-3.8zM14.2 5.9c.6-.8 1.1-1.9 1-3-1 0-2.1.6-2.8 1.4-.6.7-1.1 1.8-1 2.9 1.1.1 2.2-.5 2.8-1.3z"/></svg>',
    amap: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21z"/><path d="M9.2 9.8l2.8-2.8 2.8 2.8M12 7v5.6"/></svg>'
  };

  // ------------------------------------------------------------------
  // 座標換算 WGS-84 <-> GCJ-02（高德／騰訊等中國地圖用）
  // ------------------------------------------------------------------
  var PI = Math.PI, GCJ_A = 6378245.0, GCJ_EE = 0.00669342162296594323;
  function _tlat(x, y) {
    var r = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    r += (20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0 / 3.0;
    r += (20.0 * Math.sin(y * PI) + 40.0 * Math.sin(y / 3.0 * PI)) * 2.0 / 3.0;
    r += (160.0 * Math.sin(y / 12.0 * PI) + 320.0 * Math.sin(y * PI / 30.0)) * 2.0 / 3.0;
    return r;
  }
  function _tlng(x, y) {
    var r = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    r += (20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0 / 3.0;
    r += (20.0 * Math.sin(x * PI) + 40.0 * Math.sin(x / 3.0 * PI)) * 2.0 / 3.0;
    r += (150.0 * Math.sin(x / 12.0 * PI) + 300.0 * Math.sin(x / 30.0 * PI)) * 2.0 / 3.0;
    return r;
  }
  function wgs2gcj(lat, lng) {
    var dlat = _tlat(lng - 105.0, lat - 35.0);
    var dlng = _tlng(lng - 105.0, lat - 35.0);
    var radlat = lat / 180.0 * PI;
    var magic = Math.sin(radlat);
    magic = 1 - GCJ_EE * magic * magic;
    var sqrtmagic = Math.sqrt(magic);
    dlat = (dlat * 180.0) / ((GCJ_A * (1 - GCJ_EE)) / (magic * sqrtmagic) * PI);
    dlng = (dlng * 180.0) / (GCJ_A / sqrtmagic * Math.cos(radlat) * PI);
    return [lat + dlat, lng + dlng];
  }
  function gcj2wgs(glat, glng) {
    var wlat = glat, wlng = glng;
    for (var i = 0; i < 8; i++) {
      var t = wgs2gcj(wlat, wlng);
      wlat -= t[0] - glat;
      wlng -= t[1] - glng;
    }
    return [wlat, wlng];
  }

  function hav(aLat, aLng, bLat, bLng) {
    var R = 6371000, r = PI / 180;
    var dLat = (bLat - aLat) * r, dLng = (bLng - aLng) * r;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  function bearingText(aLat, aLng, bLat, bLng) {
    var r = PI / 180;
    var y = Math.sin((bLng - aLng) * r) * Math.cos(bLat * r);
    var x = Math.cos(aLat * r) * Math.sin(bLat * r) - Math.sin(aLat * r) * Math.cos(bLat * r) * Math.cos((bLng - aLng) * r);
    var deg = (Math.atan2(y, x) * 180 / PI + 360) % 360;
    return ['北', '東北', '東', '東南', '南', '西南', '西', '西北'][Math.round(deg / 45) % 8];
  }
  function fmtDist(m) {
    if (m < 1000) return Math.round(m) + ' 米';
    if (m < 10000) return (m / 1000).toFixed(1) + ' 公里';
    return Math.round(m / 1000) + ' 公里';
  }

  // ------------------------------------------------------------------
  // 時間
  // ------------------------------------------------------------------
  function beijingNow() {
    // 北京 = UTC+8，無夏令時間
    var d = new Date(Date.now() + nowOffset + 8 * 3600 * 1000);
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
    var hh = d.getUTCHours(), mm = d.getUTCMinutes(), ss = d.getUTCSeconds();
    var dow = d.getUTCDay();
    return {
      y: y, m: m, d: day, hh: hh, mm: mm, ss: ss, dow: dow,
      key: y + '-' + pad2(m) + '-' + pad2(day),
      min: hh * 60 + mm + ss / 60,
      dateText: m + '月' + day + '日 週' + WEEK[dow],
      clock: pad2(hh) + ':' + pad2(mm)
    };
  }
  function dateKeyToUtcMs(key) {
    var p = key.split('-').map(Number);
    return Date.UTC(p[0], p[1] - 1, p[2]);
  }
  function dayOfKey(key) {
    for (var i = 0; i < DAYS.length; i++) if (DAYS[i].date === key) return DAYS[i];
    return null;
  }
  function dayIndexOf(key) {
    for (var i = 0; i < DAYS.length; i++) if (DAYS[i].date === key) return i;
    return -1;
  }
  function fmtDate(key) {
    var p = key.split('-').map(Number);
    var wd = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
    return p[1] + '月' + p[2] + '日 週' + WEEK[wd];
  }
  function shortDate(key) {
    var p = key.split('-').map(Number);
    return p[1] + '/' + p[2];
  }
  function toMin(hhmm) {
    var p = hhmm.split(':').map(Number);
    return p[0] * 60 + p[1];
  }
  function itemStart(it) { return toMin(it.start || it.est || '12:00'); }
  function itemEnd(it) { return it.end ? toMin(it.end) : itemStart(it) + 45; }
  function itemCat(it) { return it.cat || (it.poi && POIS[it.poi] && POIS[it.poi].cat) || 'attraction'; }
  function fmtCountdown(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    if (d > 0) return d + ' 天 ' + h + ' 小時 ' + pad2(m) + ' 分';
    if (h > 0) return h + ' 小時 ' + pad2(m) + ' 分 ' + pad2(s) + ' 秒';
    return m + ' 分 ' + pad2(s) + ' 秒';
  }
  function fmtClock(ts) {
    var d = new Date(ts + nowOffset + 8 * 3600 * 1000);
    return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()) + ':' + pad2(d.getUTCSeconds());
  }

  function tripPhase(now) {
    if (now.key < TRIP.startDate) {
      var days = Math.round((dateKeyToUtcMs(TRIP.startDate) - dateKeyToUtcMs(now.key)) / 86400000);
      return { phase: 'before', days: days, dayIndex: -1, day: null };
    }
    if (now.key > TRIP.endDate) return { phase: 'after', days: 0, dayIndex: DAYS.length, day: null };
    var idx = dayIndexOf(now.key);
    return { phase: 'during', days: 0, dayIndex: idx, day: DAYS[idx] };
  }

  /* 目前時刻落在哪個行程：current（進行中）／next（下一站）／tomorrow（今日結束）／done */
  function computeFocus(now) {
    var tp = tripPhase(now);
    if (tp.phase === 'before') return { kind: 'before', day: DAYS[0], item: DAYS[0].items[0] };
    if (tp.phase === 'after') return { kind: 'after' };
    var day = tp.day, m = now.min;
    var current = null, next = null, done = 0;
    for (var i = 0; i < day.items.length; i++) {
      var it = day.items[i], s = itemStart(it), e = itemEnd(it);
      if (m >= e) done++;
      else if (m >= s) current = it;
      else if (!next) next = it;
    }
    if (current) return { kind: 'current', day: day, item: current, remainMin: itemEnd(current) - m, done: done };
    if (next) return { kind: 'next', day: day, item: next, inMin: itemStart(next) - m, done: done };
    var idx = dayIndexOf(day.date);
    if (idx + 1 < DAYS.length) {
      var nd = DAYS[idx + 1];
      return { kind: 'tomorrow', day: nd, item: nd.items[0], inMin: 24 * 60 - m + itemStart(nd.items[0]), done: done, prevDay: day };
    }
    return { kind: 'done', day: day, done: done };
  }

  // ------------------------------------------------------------------
  // 花費分攤方式（3 人：銘、琪、楹；錢全部由銘先付）
  // 「應還銘」= 琪／楹 最後要還給銘的金額
  // ------------------------------------------------------------------
  var SPLITS = {
    all3:      { label: '三人平分', hint: '3 人平分，琪、楹各還 1/3 給銘' },
    qi:        { label: '銘代琪付', hint: '銘先幫琪墊付，琪要還全額給銘' },
    ying:      { label: '銘代楹付', hint: '銘先幫楹墊付，楹要還全額給銘' },
    qiying:    { label: '琪楹平分', hint: '琪、楹 2 人平分（銘不用付），各還一半給銘' },
    // 以下係舊版選項，只為讀取／顯示舊紀錄保留，不會再在選單出現
    ming_qi:   { label: '銘＋琪', hint: '' },
    ming_ying: { label: '銘＋楹', hint: '' },
    ming:      { label: '銘自己', hint: '' }
  };
  var SPLIT_ORDER = ['all3', 'qi', 'ying', 'qiying'];

  // ------------------------------------------------------------------
  // State
  // ------------------------------------------------------------------
  var state = {
    tab: 'today',
    planDay: null,
    mapFilter: null,
    mapInited: false,
    mapNeedsFit: true,
    map: null,
    tileLayer: null,
    coordMode: 'amap',
    tileStats: { loaded: 0, errors: 0 },
    fallbackTried: false,
    markers: [],
    userMarker: null,
    userCircle: null,
    selectedPoi: null,
    sheetPoi: null,
    nearPoi: null,
    follow: false,
    overrides: loadJSON('bjtrip.overrides.v1', {}),
    expenses: initExpensesState(),
    weather: initWeatherState(),
    cmawx: initCmaState(),
    // 擁有者模式：可修改花費；只讀模式（分享給別人）：只可查看
    viewMode: hasOwnerFlag() ? 'owner' : 'viewer',
    viewSnapshot: null,
    offline: { loading: false },
    flightSel: null,
    flightGates: loadJSON('bjtrip.flightgates.v1', {}),
    luggage: loadJSON('bjtrip.luggage.v1', {}),
    luggageFriend: loadJSON('bjtrip.luggagefriends.v1', {}),
    bagList: 'self',
    geo: { status: 'idle', lat: null, lng: null, acc: null, ts: 0, err: null, watchId: null },
    phaseSig: '',
    hintShown: false
  };

  // ------------------------------------------------------------------
  // 地點座標（含使用者校正）
  // ------------------------------------------------------------------
  function poiPos(id) {
    var p = POIS[id];
    var o = state.overrides[id];
    if (o && typeof o.lat === 'number') return { lat: o.lat, lng: o.lng, overridden: true, approx: false };
    return { lat: p.lat, lng: p.lng, overridden: false, approx: !!p.approx };
  }
  function toMapLatLng(lat, lng) {
    if (state.coordMode === 'amap') return wgs2gcj(lat, lng);
    return [lat, lng];
  }
  function fromMapLatLng(lat, lng) {
    if (state.coordMode === 'amap') return gcj2wgs(lat, lng);
    return [lat, lng];
  }
  function poiMapLatLng(id) {
    var p = poiPos(id);
    return toMapLatLng(p.lat, p.lng);
  }

  // ------------------------------------------------------------------
  // 頂部時鐘
  // ------------------------------------------------------------------
  function tick() {
    var now = beijingNow();
    $('#clock-time').textContent = pad2(now.hh) + ':' + pad2(now.mm);
    $('#clock-sec').textContent = ':' + pad2(now.ss);
    $('#clock-date').textContent = now.dateText;

    var tp = tripPhase(now);
    var chip = tp.phase === 'before' ? '出發前 ' + tp.days + ' 天'
      : tp.phase === 'during' ? '第 ' + (tp.dayIndex + 1) + '／' + DAYS.length + ' 天'
      : '旅程已結束';
    var chipEl = $('#trip-chip');
    if (chipEl.textContent !== chip) chipEl.textContent = chip;

    // 裝置時區若不是 UTC+8，額外顯示當地時間
    var localEl = $('#clock-local');
    var tzOff = -new Date().getTimezoneOffset();
    if (tzOff !== 480) {
      var d = new Date();
      localEl.textContent = '當地 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    } else if (localEl.textContent) {
      localEl.textContent = '';
    }

    var f = computeFocus(now);
    var sig = [now.key, tp.phase, f.kind, f.item ? f.item.id : '', tp.phase === 'during' ? DAYS[tp.dayIndex].items.length + ':' + f.done : ''].join('|');
    if (sig !== state.phaseSig) {
      var first = state.phaseSig === '';
      state.phaseSig = sig;
      if (first || state.tab === 'today' || state.tab === 'plan') {
        renderToday();
        renderPlan();
      }
    }
    updateCountdowns(now, f);
    updateFlightLive();
    var nl = $('#now-line-time');
    if (nl) nl.textContent = '現在 ' + pad2(now.hh) + ':' + pad2(now.mm);

    // 天氣：官方實況（中國氣象局 54511 北京站）每分鐘檢查更新；UV／降雨機率／24 小時預報每 10 分鐘更新
    // 只在 App 在前景時；失敗後也會等下一個週期自動重試
    if (document.visibilityState !== 'hidden') {
      var cw = state.cmawx;
      if (!cw.loading && Date.now() - Math.max(cw.ts || 0, cw.lastTry || 0) > CMA_TTL) fetchCma(false);
      var w = state.weather;
      if (!w.loading && Date.now() - Math.max(w.ts || 0, w.lastTry || 0) > WX_TTL) fetchWeather(false);
    }
  }

  function updateCountdowns(now, f) {
    var cd = $('#cd-next');
    if (cd) {
      if (f.kind === 'next') cd.textContent = '還有 ' + fmtCountdown((itemStart(f.item) - now.min) * 60000);
      else if (f.kind === 'current') cd.textContent = '剩餘 ' + fmtCountdown((itemEnd(f.item) - now.min) * 60000);
      else if (f.kind === 'tomorrow') cd.textContent = '還有 ' + fmtCountdown(((24 * 60 - now.min) + itemStart(f.item)) * 60000);
    }
    var hc = $('#hero-cd');
    if (hc) {
      var target = dateKeyToUtcMs(TRIP.startDate) - 8 * 3600 * 1000; // 北京 1/4 00:00
      hc.textContent = '距 1/4 00:00 還有 ' + fmtCountdown(target - (Date.now() + nowOffset));
    }
  }

  // ------------------------------------------------------------------
  // 今日
  // ------------------------------------------------------------------
  var installHintDismissed = loadJSON('bjtrip.installhint.v1', false) === true;
  function installHintHtml() {
    if (installHintDismissed || isStandalone() || !isIOS()) return '';
    return '<div class="install-hint" id="install-hint">' +
      '<span><b>添加到主屏幕：</b>點 Safari 的「分享」按鈕 →「添加到主屏幕」，就能像 App 一樣全屏打開、離線使用。</span>' +
      '<button type="button" data-act="dismiss-install" aria-label="關閉提示">✕</button></div>';
  }

  function renderToday() {
    var el = $('#today-content');
    if (!el) return;
    var now = beijingNow();
    var tp = tripPhase(now);
    var html = installHintHtml() + viewBannerHtml() + renderFlightCard() + renderLuggageButton('self') + renderLuggageButton('friend');

    if (tp.phase === 'before') {
      html += '<div class="card hero hero-count">' +
        '<div class="hero-kicker">距離出發還有</div>' +
        '<div class="hero-big"><span>' + tp.days + '</span><small>天</small></div>' +
        '<div class="hero-title">' + esc(TRIP.subtitle) + '</div>' +
        '<div class="hero-sub">' + fmtDate(TRIP.startDate) + ' 20:15 抵達北京大興（AQ1001）<br>' + fmtDate(TRIP.endDate) + ' 20:30 大興起飛（CZ3178）→ 23:40 廣州白雲 T2</div>' +
        '<div class="hero-cd" id="hero-cd"></div>' +
        '</div>';
      html += renderWeatherCard();
      html += renderExpenseCard(tp);
      html += '<div class="section-title">第一天搶先看</div>' + renderTodayList(DAYS[0], now, true);
      html += '<div class="section-title">整趟行程</div>' + renderTripOverview(now);
    } else if (tp.phase === 'during') {
      var f = computeFocus(now);
      var total = tp.day.items.length;
      var done = f.done || 0;
      var pct = total ? Math.min(100, Math.round(done / total * 100)) : 0;
      html += '<div class="card hero hero-today">' +
        '<div class="hero-kicker">旅程第 ' + (tp.dayIndex + 1) + ' 天<span class="sep">·</span>共 ' + DAYS.length + ' 天</div>' +
        '<div class="hero-title">' + fmtDate(tp.day.date) + '</div>' +
        '<div class="hero-sub">' + esc(tp.day.title) + '</div>' +
        '<div class="hero-progress"><div class="bar"><i style="width:' + pct + '%"></i></div><span>已完成 ' + done + '／' + total + ' 項</span></div>' +
        '</div>';
      html += renderReminderCard(tp.day);
      html += renderNextCard(f);
      html += renderWeatherCard();
      html += '<div class="card geo-card" id="geo-card">' + geoCardHtml() + '</div>';
      html += renderExpenseCard(tp);
      html += '<div class="section-title">今天時間表</div>' + renderTodayList(tp.day, now, false);
    } else {
      html += '<div class="card hero hero-after">' +
        '<div class="hero-kicker">2027.1.4 – 1.11</div>' +
        '<div class="hero-title">旅程已結束</div>' +
        '<div class="hero-sub">辛苦了，希望北京之行玩得開心！</div>' +
        '</div>';
      html += renderWeatherCard();
      html += renderExpenseCard(tp);
      html += '<div class="section-title">行程回顧</div>' + renderTripOverview(now);
    }
    html += renderOfflineCard();
    el.innerHTML = html;
    updateCountdowns(now, computeFocus(now));
    setTimeout(updateOfflineCard, 0);
  }

  /* ------------------------------------------------------------------
   * 離線・內地使用：緩存狀態 ＋ 預載高德離線圖磚
   * ------------------------------------------------------------------ */
  function renderOfflineCard() {
    return '<div class="card off-card" id="off-card">' +
      '<div class="off-head"><span class="off-title">使用狀態</span><span class="off-state" id="off-state">檢查中…</span></div>' +
      '<div class="off-rows">' +
        '<div class="off-row"><span>App 離線緩存</span><b id="off-shell">—</b></div>' +
        '<div class="off-row"><span>離線地圖（可選備用）</span><b id="off-tiles">—</b></div>' +
        '<div class="off-row"><span>主屏幕安裝</span><b id="off-standalone">—</b></div>' +
      '</div>' +
      '<div class="off-progress" id="off-progress" hidden><div class="off-bar"><i id="off-bar-fill"></i></div><span id="off-progress-text"></span></div>' +
      '<div class="off-actions">' +
        '<button type="button" class="btn btn-small btn-ghost" data-act="offline-map">下載離線地圖（可選備用）</button>' +
        '<button type="button" class="btn btn-small btn-ghost" data-act="offline-check">重新檢查</button>' +
      '</div>' +
      '<div class="off-note"><b>正常使用不需要做任何設置</b>：在北京有網絡時，打開 App 就能立即看到官方天氣（中國氣象局，每分鐘更新）、高德地圖、高德導航、附近餐廳和花費，全部是內地服務。這裡只是<b>可選備用</b>：想在地鐵／沒信號時也能看地圖，才需要下載離線地圖；不下載也不影響正常使用。</div>' +
      '</div>';
  }

  /* 經緯度 → 高德圖磚座標（Web Mercator；高德圖磚用 GCJ-02） */
  function lngLatToTile(lat, lng, z) {
    var n = Math.pow(2, z);
    var x = Math.floor((lng + 180) / 360 * n);
    var r = lat * Math.PI / 180;
    var y = Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n);
    return [x, y];
  }
  /* 同 Leaflet 默認 subdomain 選法一致：(x + y) % 4 → 1..4 */
  function amapTileUrl(x, y, z) {
    var s = 1 + ((x + y) % 4);
    return 'https://webrd0' + s + '.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=' + x + '&y=' + y + '&z=' + z;
  }
  var OFF_MAP_ROWS = []; // 預留
  function buildOfflineTileList() {
    var set = {}, list = [];
    function add(x, y, z) {
      var k = z + '/' + x + '/' + y;
      if (set[k]) return;
      set[k] = true;
      list.push({ z: z, x: x, y: y, url: amapTileUrl(x, y, z) });
    }
    // 1) 全市概覽（z11、z12 覆蓋 39.5–40.3N, 116.2–116.75E）
    [11, 12].forEach(function (z) {
      var a = lngLatToTile(40.3, 116.2, z), b = lngLatToTile(39.5, 116.75, z);
      for (var x = a[0]; x <= b[0]; x++) for (var y = a[1]; y <= b[1]; y++) add(x, y, z);
    });
    // 2) 每個地點周邊：z14（1×1）、z15（3×3）、z16（3×3）
    Object.keys(POIS).forEach(function (id) {
      var p = poiPos(id);
      var g = wgs2gcj(p.lat, p.lng);
      [[14, 0], [15, 1], [16, 1]].forEach(function (cfg) {
        var z = cfg[0], span = cfg[1];
        var t = lngLatToTile(g[0], g[1], z);
        for (var dx = -span; dx <= span; dx++) for (var dy = -span; dy <= span; dy++) add(t[0] + dx, t[1] + dy, z);
      });
    });
    return list;
  }

  function offlineStore() { return (typeof caches !== 'undefined') ? caches : null; }

  function updateOfflineCard() {
    var stateEl = $('#off-state');
    if (!stateEl) return;
    var shellEl = $('#off-shell'), tileEl = $('#off-tiles'), saEl = $('#off-standalone');
    if (saEl) saEl.textContent = isStandalone() ? '✓ 已從主屏幕打開' : (isIOS() ? '未安裝：Safari 分享 → 添加到主屏幕' : '未安裝（電腦瀏覽器）');
    var cs = offlineStore();
    if (!cs) { stateEl.textContent = '此瀏覽器不支持離線緩存'; return; }
    cs.keys().then(function (keys) {
      var shellKey = null, tileKey = null;
      keys.forEach(function (k) { if (k.indexOf('bjtrip-shell-') === 0) shellKey = k; if (k === 'bjtrip-tiles-v1') tileKey = k; });
      var pShell = shellKey ? cs.open(shellKey).then(function (c) { return c.keys(); }) : Promise.resolve([]);
      var pTiles = tileKey ? cs.open(tileKey).then(function (c) { return c.keys(); }) : Promise.resolve([]);
      return Promise.all([pShell, pTiles, shellKey]);
    }).then(function (arr) {
      var shell = arr[0], tiles = arr[1], shellKey = arr[2];
      var sEl = $('#off-shell'), tEl = $('#off-tiles'), st = $('#off-state');
      if (!sEl || !tEl || !st) return; // 卡片可能已重新渲染
      if (shell.length >= 16) { sEl.textContent = '✓ 已緩存（' + (shellKey || '').replace('bjtrip-shell-', '') + '）'; sEl.className = 'ok'; }
      else { sEl.textContent = '未完成（' + shell.length + ' 個）'; sEl.className = 'warn'; }
      tEl.textContent = tiles.length ? (tiles.length + ' 張（備用已預載）') : '未預載（可選・不影響使用）';
      tEl.className = tiles.length >= 200 ? 'ok' : '';
      var ready = shell.length >= 16 && tiles.length >= 200;
      st.textContent = ready ? '✓ 有網即用・離線備用已就緒' : '✓ 有網即用';
      st.className = 'ok';
    }).catch(function () {});
  }

  function loadImage(url, timeoutMs) {
    return new Promise(function (resolve) {
      var img = new Image();
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; resolve(false); } }, timeoutMs || 15000);
      img.onload = function () { if (done) return; done = true; clearTimeout(timer); resolve(true); };
      img.onerror = function () { if (done) return; done = true; clearTimeout(timer); resolve(false); };
      img.src = url;
    });
  }

  function preloadOfflineMap() {
    var st = state.offline;
    if (st.loading) { showToast('正在下載離線地圖…', 1500); return; }
    var cs = offlineStore();
    if (!cs) { showToast('此瀏覽器不支持離線緩存', 2000); return; }
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller) {
      showToast('離線緩存尚未啟用，請關閉 App 再打開一次（或刷新頁面）後重試', 3200);
      return;
    }
    var all = buildOfflineTileList();
    var prog = $('#off-progress'), bar = $('#off-bar-fill'), ptext = $('#off-progress-text');
    st.loading = true;
    if (prog) prog.hidden = false;
    cs.open('bjtrip-tiles-v1').then(function (cache) { return cache.keys(); }).then(function (keys) {
      var have = {};
      keys.forEach(function (req) { have[req.url] = true; });
      var todo = all.filter(function (t) { return !have[t.url]; });
      var done = 0, ok = 0, fail = 0, idx = 0;
      var total = todo.length;
      var already = all.length - total;
      if (ptext) ptext.textContent = total ? ('準備下載 ' + total + ' 張（已緩存 ' + already + ' 張）') : '所有離線地圖已緩存';
      function step() {
        if (idx >= total) {
          st.loading = false;
          if (bar) bar.style.width = '100%';
          if (ptext) ptext.textContent = '完成：新下載 ' + ok + ' 張，失敗 ' + fail + ' 張（共 ' + (already + ok) + ' 張）';
          showToast('離線備用已完成：新增 ' + ok + ' 張' + (fail ? '（' + fail + ' 張失敗，可再點一次補齊）' : ''), 3200);
          updateOfflineCard();
          return;
        }
        var t = todo[idx++];
        loadImage(t.url, 15000).then(function (good) {
          done++;
          if (good) ok++; else fail++;
          if (bar) bar.style.width = Math.round(done / total * 100) + '%';
          if (ptext) ptext.textContent = '下載中 ' + done + ' / ' + total + '（成功 ' + ok + '，失敗 ' + fail + '）';
          step();
        });
      }
      state.offline.loading = true;
      // 4 路並行
      var lanes = Math.min(4, total);
      for (var i = 0; i < lanes; i++) step();
      if (!total) { st.loading = false; if (ptext) ptext.textContent = '所有離線地圖已緩存（' + already + ' 張）'; updateOfflineCard(); }
    }).catch(function () { st.loading = false; });
  }

  function renderNextCard(f) {
    if (f.kind === 'after' || f.kind === 'done') return '';
    var it = f.item, poiId = it.poi || null, poi = poiId ? POIS[poiId] : null;
    var label = '', cls = '';
    if (f.kind === 'current') label = '<span class="live-dot"></span>進行中 <span class="cd" id="cd-next"></span>';
    else if (f.kind === 'next') label = '<span class="live-dot"></span>下一站 <span class="cd" id="cd-next"></span>';
    else if (f.kind === 'tomorrow') { label = '今天行程已完成<span class="sep">·</span>明天第一站 <span class="cd" id="cd-next"></span>'; cls = ' next-tomorrow'; }
    else if (f.kind === 'before') label = '第一站<span class="sep">·</span>' + fmtDate(f.day.date);
    var dayStr = (f.kind === 'tomorrow' || f.kind === 'before') ? shortDate(f.day.date) + ' 週' + f.day.weekday + ' · ' : '';
    return '<div class="card next-card' + cls + '">' +
      '<div class="next-label">' + label + '</div>' +
      '<div class="next-title">' + esc(it.title) + '</div>' +
      '<div class="next-meta"><span class="nm-time">' + dayStr + esc(it.time) + '</span>' +
      (poi ? '<span class="nm-place">' + IC.pin + esc(poi.short || poi.name) + '</span>' : '') + '</div>' +
      (it.optional ? '<div class="next-optional">✂ ' + esc(it.optional) + '</div>' : '') +
      (it.desc ? '<div class="next-desc">' + esc(it.desc) + '</div>' : '') +
      (poi ? '<div class="next-actions">' +
        '<button type="button" class="btn btn-ghost" data-act="map" data-poi="' + poiId + '" data-day="' + f.day.date + '">' + IC.map + '地圖</button>' +
        '<button type="button" class="btn btn-primary" data-act="nav" data-poi="' + poiId + '" data-day="' + f.day.date + '">' + IC.nav + '導航</button>' +
        '</div>' : '') +
      '</div>';
  }

  function geoCardHtml() {
    var g = state.geo, f = computeFocus(beijingNow());
    var dot = 'off', main = '', sub = '', btn = '';
    if (g.status === 'ok') {
      dot = 'ok';
      main = '<b>實時定位已開啟</b><span>誤差 ±' + Math.round(g.acc || 0) + ' 米 · 更新於 ' + fmtClock(g.ts) + '</span>';
      var target = (f.kind === 'current' || f.kind === 'next' || f.kind === 'tomorrow') ? f.item : null;
      var poiId = target && target.poi;
      if (poiId && POIS[poiId]) {
        var p = poiPos(poiId);
        var d = hav(g.lat, g.lng, p.lat, p.lng);
        var lab = f.kind === 'current' ? '現在的地點' : f.kind === 'next' ? '下一站' : '明天第一站';
        sub = '<div class="geo-sub">距' + lab + '「' + esc(POIS[poiId].short || POIS[poiId].name) + '」直線 <b>' + fmtDist(d) + '</b>（在' + bearingText(g.lat, g.lng, p.lat, p.lng) + '方）</div>';
      }
    } else if (g.status === 'locating') {
      dot = 'wait';
      main = '<b>正在獲取定位…</b><span>請在彈出的提示中點「允許」</span>';
    } else if (g.status === 'denied') {
      dot = 'err';
      main = '<b>定位權限未開啟</b><span>' + (isStandalone()
        ? '請到「設置 → 隱私與安全性 → 定位服務」開啟「北京行程」的位置權限，再回來點重試'
        : '請在 Safari 的網站設置中允許位置，或到「設置 → 隱私與安全性 → 定位服務」開啟') + '</span>';
      btn = '<button type="button" class="btn btn-small btn-ghost" data-act="geo">重試</button>';
    } else if (g.status === 'insecure') {
      dot = 'err';
      main = '<b>需要 HTTPS 網址</b><span>這個頁面不是用 HTTPS 開啟，瀏覽器不允許定位</span>';
    } else if (g.status === 'unsupported') {
      dot = 'err';
      main = '<b>此瀏覽器不支持定位</b>';
    } else if (g.status === 'error') {
      dot = 'err';
      main = '<b>定位失敗</b><span>' + esc(g.err || '請檢查網絡或 GPS 後重試') + '</span>';
      btn = '<button type="button" class="btn btn-small btn-ghost" data-act="geo">重試</button>';
    } else {
      dot = 'off';
      main = '<b>實時定位未開啟</b><span>開啟後可在地圖看到你的位置，並計算與下一站的距離</span>';
      btn = '<button type="button" class="btn btn-small btn-primary" data-act="geo">開啟定位</button>';
    }
    return '<div class="geo-row"><span class="geo-dot ' + dot + '"></span><div class="geo-main">' + main + '</div>' + btn + '</div>' + sub;
  }

  function renderTodayList(day, now, preview) {
    var rows = '';
    for (var i = 0; i < day.items.length; i++) {
      var it = day.items[i];
      var cat = CATS[itemCat(it)] || CATS.attraction;
      var poi = it.poi ? POIS[it.poi] : null;
      var amt = expOf(it.id);
      var st = '', stCls = '';
      if (!preview) {
        var s = itemStart(it), e = itemEnd(it);
        if (now.min >= e) { st = '已過'; stCls = 'past'; }
        else if (now.min >= s) { st = '現在'; stCls = 'now'; }
      }
      var recNote = expRecord(it.id);
      var inner = '<span class="tl-row-time">' + esc(it.time) + '</span>' +
        '<span class="tl-row-dot" style="--c:' + cat.color + '"></span>' +
        '<span class="tl-row-main"><span class="tl-row-title">' + esc(it.title) + (it.optional ? '<span class="tl-row-opt">可去除</span>' : '') + '</span>' +
        ((poi || (recNote && recNote.note))
          ? '<span class="tl-row-meta">' +
            (poi ? '<span class="tl-row-place">' + esc(poi.short || poi.name) + '</span>' : '') +
            ((recNote && recNote.note) ? '<span class="tl-row-note">' + esc(recNote.note) + '</span>' : '') +
            '</span>'
          : '') + '</span>';
      var hit = poi
        ? '<button type="button" class="tl-row-btn" data-act="open-poi" data-poi="' + it.poi + '" data-day="' + day.date + '">' + inner + '</button>'
        : '<div class="tl-row-btn">' + inner + '</div>';
      var expBtn = isOwner()
        ? '<button type="button" class="exp-mini' + (amt > 0 ? ' has' : '') + '" data-act="edit-exp" data-item="' + it.id + '" aria-label="記錄花費：' + esc(it.title) + '" title="' + esc(it.title + (recNote && recNote.note ? '｜' + recNote.note : '')) + '">' + (amt > 0 ? '¥' + moneyShort(amt) : '＋¥') + '</button>'
        : '';
      rows += '<div class="tl-row ' + stCls + '">' + hit +
        (st ? '<span class="tl-row-st ' + stCls + '">' + st + '</span>' : '') + expBtn +
        '</div>';
    }
    return '<div class="card today-list">' + rows + '</div>';
  }

  function renderExpenseCard(tp) {
    var total = tripExpense();
    if (tp.phase === 'before' && total <= 0) return '';
    var stats = '';
    if (tp.phase === 'during') {
      var day = tp.day;
      stats += '<div class="exp-stat"><span>今天花費</span><b>¥' + money(dayExpense(day)) + '</b><i>已記 ' + dayExpenseCount(day) + ' 筆</i></div>';
      stats += '<div class="exp-stat"><span>全程合計</span><b>¥' + money(total) + '</b><i>共 ' + tripExpenseCount() + ' 筆</i></div>';
    } else {
      stats += '<div class="exp-stat"><span>全程花費合計</span><b>¥' + money(total) + '</b><i>共 ' + tripExpenseCount() + ' 筆</i></div>';
    }
    var hint = !isOwner() ? '只讀模式・只能查看'
      : tp.phase === 'during' ? '點下方時間表右邊的 ＋¥ 記花費'
      : tp.phase === 'after' ? '旅程的花費記錄'
      : '在「行程」頁面點「＋ 記錄花費」';
    // 結算只在最後一天（1/11）或旅程結束後先顯示
    var isFinal = tp.phase === 'after' || (tp.phase === 'during' && tp.day.date === TRIP.endDate);
    var st = settlement();
    var settle = isFinal
      ? '<div class="settle-strip">' +
        '<div class="settle-strip-title">全程結算（全部由銘墊付）</div>' +
        settleCellsHtml(st) +
        '</div>'
      : '';
    var shareRow = isOwner()
      ? '<div class="share-row"><button type="button" class="share-btn" data-act="share-view">分享只讀鏈接（對方只能查看）</button></div>'
      : '';
    return '<div class="card exp-card">' +
      '<div class="exp-card-head"><span class="exp-card-title">花費</span><span class="exp-card-hint">' + hint + '</span></div>' +
      '<div class="exp-stats">' + stats + '</div>' + settle + shareRow + '</div>';
  }

  function renderTripOverview(now) {
    var tp = tripPhase(now);
    var rows = DAYS.map(function (d) {
      var isToday = tp.phase === 'during' && now.key === d.date;
      var de = dayExpense(d);
      return '<button type="button" class="ov-row' + (isToday ? ' is-today' : '') + '" data-act="go-day" data-day="' + d.date + '">' +
        '<span class="ov-date"><b>' + shortDate(d.date) + '</b><i>週' + d.weekday + '</i></span>' +
        '<span class="ov-main"><span class="ov-title">' + esc(d.title) + '</span><span class="ov-sub">' + d.items.length + ' 個行程' + (isToday ? ' · 今天' : '') +
        (de > 0 ? ' · 花費 ¥' + money(de) : '') + '</span></span>' +
        '<span class="ov-arrow">›</span></button>';
    }).join('');
    return '<div class="card overview">' + rows + '</div>';
  }

  // ------------------------------------------------------------------
  // 行程
  // ------------------------------------------------------------------
  function defaultPlanDay(now) {
    var tp = tripPhase(now);
    if (tp.phase === 'during') return now.key;
    if (tp.phase === 'before') return TRIP.startDate;
    return TRIP.endDate;
  }

  function renderPlanChips(now) {
    var wrap = $('#plan-chips');
    if (!wrap) return;
    wrap.innerHTML = DAYS.map(function (d) {
      var cls = 'day-chip' + (d.date === state.planDay ? ' active' : '') + (now.key === d.date ? ' is-today' : '');
      return '<button type="button" class="' + cls + '" data-act="plan-day" data-day="' + d.date + '"><b>' + shortDate(d.date) + '</b><span>週' + d.weekday + '</span></button>';
    }).join('');
  }

  function renderPlan() {
    var now = beijingNow();
    if (!state.planDay || !dayOfKey(state.planDay)) state.planDay = defaultPlanDay(now);
    var day = dayOfKey(state.planDay);
    renderPlanChips(now);
    var isToday = now.key === day.date;
    var f = computeFocus(now);
    var curId = f.kind === 'current' && f.day && f.day.date === day.date ? f.item.id : null;
    var nextId = f.kind === 'next' && f.day && f.day.date === day.date ? f.item.id : null;

    var html = viewBannerHtml() + '<div class="plan-head">' +
      '<div class="plan-date">' + fmtDate(day.date) + (isToday ? '<span class="today-badge">今天</span>' : '') + '</div>' +
      '<div class="plan-title">' + esc(day.title) + '</div>' +
      '<div class="plan-meta"><span>' + day.items.length + ' 個行程</span></div>' +
      '</div>' + renderReminderCard(day) + '<div class="timeline">';

    var nowLineDone = false;
    for (var i = 0; i < day.items.length; i++) {
      var it = day.items[i];
      var s = itemStart(it), e = itemEnd(it);
      var cls = '', pill = '';
      if (isToday) {
        if (now.min >= e) { cls = ' past'; pill = '<span class="pill pill-past">已過</span>'; }
        else if (now.min >= s) { cls = ' cur'; pill = '<span class="pill pill-now">現在</span>'; }
        else if (it.id === nextId) { pill = '<span class="pill pill-next">下一站</span>'; }
        if (!nowLineDone && now.min < s) {
          html += '<div class="now-line"><span id="now-line-time">現在 ' + pad2(now.hh) + ':' + pad2(now.mm) + '</span></div>';
          nowLineDone = true;
        }
      }
      var cat = CATS[itemCat(it)] || CATS.attraction;
      var poi = it.poi ? POIS[it.poi] : null;
      var pp = poi ? poiPos(it.poi) : null;
      var rec = expRecord(it.id);
      var amt = rec ? rec.amount : 0;
      html += '<div class="tl-item' + cls + '">' +
        '<div class="tl-rail"><span class="tl-dot" style="--c:' + cat.color + '">' + cat.glyph + '</span></div>' +
        '<div class="tl-card card">' +
          '<div class="tl-head"><span class="tl-time">' + esc(it.time) + '</span><span class="cat-pill" style="color:' + cat.color + ';background:' + cat.bg + '">' + cat.label + '</span>' + pill + '</div>' +
          '<div class="tl-title">' + esc(it.title) + '</div>' +
          (it.optional ? '<div class="tl-optional"><span class="opt-ic" aria-hidden="true">✂</span><span>' + esc(it.optional) + '</span></div>' : '') +
          (it.desc ? '<div class="tl-desc">' + esc(it.desc) + '</div>' : '') +
          (poi ?
            '<div class="tl-place">' + IC.pin + '<span>' + esc(poi.name) + (pp.approx ? '<em class="approx">大致位置</em>' : '') + '</span></div>' +
            '<div class="tl-actions">' +
              '<button type="button" class="btn btn-small btn-ghost" data-act="map" data-poi="' + it.poi + '" data-day="' + day.date + '">' + IC.map + '地圖</button>' +
              '<button type="button" class="btn btn-small btn-primary" data-act="nav" data-poi="' + it.poi + '" data-day="' + day.date + '">' + IC.nav + '導航</button>' +
            '</div>' : '') +
          '<div class="tl-exp">' +
            '<span class="tl-exp-title">花費（人民幣 ¥）' + ((rec && rec.note) ? '<em class="tl-exp-note">' + esc(rec.note) + '</em>' : '') + '</span>' +
            (isOwner()
              ? '<button type="button" class="exp-btn' + (rec ? ' has' : '') + '" data-act="edit-exp" data-item="' + it.id + '" title="點擊修改花費">' +
                (rec ? '¥' + money(amt) + ' · ' + SPLITS[rec.split].label : '＋ 記錄花費') + '</button>'
              : (rec ? '<span class="exp-static has">¥' + money(amt) + ' · ' + SPLITS[rec.split].label + '</span>' : '<span class="exp-static">未記錄</span>')) +
          '</div>' +
        '</div>' +
        '</div>';
    }
    if (isToday && !nowLineDone) {
      html += '<div class="now-line"><span id="now-line-time">現在 ' + pad2(now.hh) + ':' + pad2(now.mm) + '</span></div>';
    }
    html += '</div>';
    if (day.tip) {
      html += '<div class="tip-card"><span class="tip-icon">!</span><div><b>小提示</b><p>' + esc(day.tip) + '</p></div></div>';
    }
    // 每日最底：當日花費總數；最後一天（1/11）再加全程結算
    html += renderDayTotalCard(day);
    if (day.date === TRIP.endDate) html += renderSettlementCard();
    $('#plan-content').innerHTML = html;
  }

  // ------------------------------------------------------------------
  // 地圖
  // ------------------------------------------------------------------
  var TILE_AMAP_URL = 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}';
  var TILE_OSM_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  function ensureMap() {
    if (state.mapInited) return;
    state.mapInited = true;
    state.mapNeedsFit = true;
    var map = L.map('map', {
      zoomControl: false, attributionControl: true,
      center: [39.908, 116.397], zoom: 10, minZoom: 3, maxZoom: 19
    });
    state.map = map;
    map.attributionControl.setPrefix(false);
    map.on('dragstart', function () {
      if (state.follow) { state.follow = false; updateLocateBtn(); }
    });
    addTileLayer();
  }

  function addTileLayer() {
    if (state.tileLayer) { state.map.removeLayer(state.tileLayer); state.tileLayer = null; }
    state.tileStats = { loaded: 0, errors: 0 };
    var amap = state.coordMode === 'amap';
    var layer = L.tileLayer(amap ? TILE_AMAP_URL : TILE_OSM_URL, amap ? {
      subdomains: ['1', '2', '3', '4'], maxZoom: 19, minZoom: 3, attribution: '底圖 © 高德地圖'
    } : {
      maxZoom: 19, minZoom: 3, attribution: '© OpenStreetMap contributors'
    });
    layer.on('tileload', function () { state.tileStats.loaded++; });
    layer.on('tileerror', function () {
      state.tileStats.errors++;
      if (state.coordMode === 'amap' && !state.fallbackTried && state.tileStats.loaded === 0 && state.tileStats.errors >= 4) {
        state.fallbackTried = true;
        showToast('高德底圖加載失敗，已改用 OpenStreetMap 底圖', 3200);
        setCoordMode('osm');
      }
    });
    layer.addTo(state.map);
    state.tileLayer = layer;
    var btn = $('#map-layer');
    if (btn) btn.textContent = amap ? '底圖：高德' : '底圖：OSM';
  }

  function setCoordMode(mode) {
    if (!state.map || mode === state.coordMode) return;
    var c = state.map.getCenter();
    var logical = fromMapLatLng(c.lat, c.lng);
    var z = state.map.getZoom();
    state.coordMode = mode;
    addTileLayer();
    state.map.setView(toMapLatLng(logical[0], logical[1]), z, { animate: false });
    renderMarkers();
    updateUserOnMap();
  }

  function resolveMapFilter() {
    var now = beijingNow(), tp = tripPhase(now);
    var f = state.mapFilter;
    if (!f) f = tp.phase === 'during' ? 'today' : 'all';
    if (f === 'today' && tp.phase !== 'during') f = 'all';
    if (f !== 'all' && f !== 'today' && !dayOfKey(f)) f = 'all';
    state.mapFilter = f;
    return f;
  }

  function renderMapChips() {
    var wrap = $('#map-chips');
    if (!wrap) return;
    var f = resolveMapFilter(), now = beijingNow(), tp = tripPhase(now);
    var html = '';
    function chip(val, text) {
      return '<button type="button" class="m-chip' + (f === val ? ' active' : '') + '" data-filter="' + val + '">' + text + '</button>';
    }
    if (tp.phase === 'during') html += chip('today', '今日');
    html += chip('all', '全部');
    html += DAYS.map(function (d) { return chip(d.date, shortDate(d.date) + ' 週' + d.weekday); }).join('');
    wrap.innerHTML = html;
  }

  function collectDayPois(day, numbered) {
    var seen = {}, out = [], order = 0;
    day.items.forEach(function (it) {
      if (it.poi && !seen[it.poi]) {
        if (numbered) order++;
        seen[it.poi] = true;
        out.push({ id: it.poi, order: numbered ? order : null, via: false });
      }
      (it.via || []).forEach(function (v) {
        if (!seen[v]) { seen[v] = true; out.push({ id: v, order: null, via: true }); }
      });
    });
    return out;
  }

  function mapEntries() {
    var f = resolveMapFilter(), now = beijingNow();
    if (f === 'all') {
      var seen = {}, out = [];
      DAYS.forEach(function (d) {
        collectDayPois(d, false).forEach(function (e) { if (!seen[e.id]) { seen[e.id] = true; out.push(e); } });
      });
      return out;
    }
    var date = f === 'today' ? now.key : f;
    var day = dayOfKey(date);
    return day ? collectDayPois(day, true) : [];
  }

  function renderMarkers() {
    if (!state.map) return;
    state.markers.forEach(function (m) {
      if (state.clusterGroup) state.clusterGroup.removeLayer(m);
      else state.map.removeLayer(m);
    });
    state.markers = [];
    if (state.clusterGroup) { state.map.removeLayer(state.clusterGroup); state.clusterGroup = null; }

    var entries = mapEntries();
    // 地點重疊時自動收成群組（點一下放大揭開）；單日模式群組顯示「+N」，展開後是行程順序編號
    var numbered = resolveMapFilter() !== 'all';
    var useCluster = typeof L.markerClusterGroup === 'function';
    var group = useCluster ? L.markerClusterGroup({
      maxClusterRadius: numbered ? 38 : 46,
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      zoomToBoundsOnClick: true,
      spiderLegPolylineOptions: { weight: 1.5, color: '#6B6258', opacity: 0.5 },
      iconCreateFunction: function (cluster) {
        var n = cluster.getChildCount();
        return L.divIcon({
          className: 'cluster-wrap',
          html: '<div class="cluster' + (numbered ? ' cluster-day' : '') + '">' + (numbered ? '+' + n : n) + '</div>',
          iconSize: [40, 40],
          iconAnchor: [20, 20]
        });
      }
    }) : null;

    entries.forEach(function (e) {
      var poi = POIS[e.id];
      if (!poi) return;
      var cat = CATS[poi.cat] || CATS.attraction;
      var label = e.order != null ? String(e.order) : cat.glyph;
      var active = state.selectedPoi === e.id;
      var cls = 'pin' + (e.via ? ' pin-via' : '') + (e.order != null ? ' pin-num' : '') + (active ? ' active' : '');
      var icon = L.divIcon({
        className: 'pin-wrap',
        html: '<div class="' + cls + '" style="--c:' + cat.color + '"><span>' + label + '</span></div>',
        iconSize: e.via ? [26, 34] : [32, 42],
        iconAnchor: e.via ? [13, 30] : [16, 38]
      });
      var marker = L.marker(poiMapLatLng(e.id), {
        icon: icon, keyboard: false,
        zIndexOffset: e.via ? -50 : (active ? 500 : 0)
      });
      marker.on('click', function () { openPoiSheet(e.id); });
      if (group) group.addLayer(marker);
      else marker.addTo(state.map);
      state.markers.push(marker);
    });
    if (group) {
      state.clusterGroup = group;
      state.map.addLayer(group);
    }
  }

  function fitToEntries() {
    if (!state.map) return;
    var entries = mapEntries();
    var pts = entries.map(function (e) { return poiMapLatLng(e.id); });
    if (!pts.length) return;
    if (pts.length === 1) { state.map.setView(pts[0], 15, { animate: true }); return; }
    state.map.fitBounds(L.latLngBounds(pts), {
      paddingTopLeft: [34, 84], paddingBottomRight: [34, 46], maxZoom: 15, animate: true
    });
  }

  function updateLocateBtn() {
    var b = $('#map-locate');
    if (!b) return;
    b.classList.toggle('on', state.follow && state.geo.status === 'ok');
  }

  function updateUserOnMap() {
    if (!state.map) return;
    var g = state.geo;
    if (g.status === 'ok' && g.lat != null) {
      var ll = toMapLatLng(g.lat, g.lng);
      if (!state.userMarker) {
        var icon = L.divIcon({ className: 'me-wrap', html: '<div class="me-dot"><i></i></div>', iconSize: [22, 22], iconAnchor: [11, 11] });
        state.userMarker = L.marker(ll, { icon: icon, zIndexOffset: 800, interactive: false, keyboard: false }).addTo(state.map);
        state.userCircle = L.circle(ll, {
          radius: Math.max(g.acc || 25, 15), color: '#2F7BFF', weight: 1, opacity: 0.5,
          fillColor: '#2F7BFF', fillOpacity: 0.10, interactive: false
        }).addTo(state.map);
      } else {
        state.userMarker.setLatLng(ll);
        state.userCircle.setLatLng(ll).setRadius(Math.max(g.acc || 20, 15));
      }
      if (state.follow && state.tab === 'map') {
        state.map.setView(ll, Math.max(state.map.getZoom(), 16), { animate: true });
      }
    } else if (state.userMarker) {
      state.map.removeLayer(state.userMarker);
      state.map.removeLayer(state.userCircle);
      state.userMarker = null;
      state.userCircle = null;
    }
  }

  function focusPoi(poiId, dayDate) {
    if (!POIS[poiId]) return;
    switchTab('map');
    var f = resolveMapFilter();
    if (f !== 'all') {
      var has = mapEntries().some(function (e) { return e.id === poiId; });
      if (!has) {
        state.mapFilter = dayDate || 'all';
        renderMapChips();
        renderMarkers();
      }
    }
    state.follow = false;
    updateLocateBtn();
    state.map.setView(poiMapLatLng(poiId), 16, { animate: true });
    setTimeout(function () { openPoiSheet(poiId, dayDate); }, 280);
  }

  // ------------------------------------------------------------------
  // 地點面板 + 導航
  // ------------------------------------------------------------------
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isStandalone() {
    return window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }

  /* 導航只用高德（全程打車）：打車／步行／公交
   * 高德 URI 的 t：0 = 駕車路線（高德 App 內可選「打車」）、1 = 公交、2 = 步行
   * 座標用 GCJ-02；iPhone 直接以 URL Scheme 喚起高德 App，沒裝才退回高德網頁 */
  var NAV_MODES = { taxi: '打車', walk: '步行', transit: '公交' };
  function amapUrls(lat, lng, mode, name) {
    var g = wgs2gcj(lat, lng);
    var t = mode === 'walk' ? 2 : (mode === 'transit' ? 1 : 0);
    var mp = mode === 'walk' ? 'walk' : (mode === 'transit' ? 'bus' : 'car');
    var enc = encodeURIComponent(name || '目的地');
    var q = 'dlat=' + g[0].toFixed(6) + '&dlon=' + g[1].toFixed(6) + '&dname=' + enc + '&dev=0&t=' + t;
    return {
      // 高德官方 URI：amapuri://route/plan/ ；較舊版 App 用 iosamap://path
      amapuri: 'amapuri://route/plan/?sourceApplication=BeijingTrip2027&' + q,
      iosamap: 'iosamap://path?sourceApplication=BeijingTrip2027&' + q,
      web: 'https://uri.amap.com/navigation?to=' + g[1].toFixed(6) + ',' + g[0].toFixed(6) + ',' + enc +
        '&mode=' + mp + '&policy=1&src=BeijingTrip2027&coordinate=gaode&callnative=1'
    };
  }
  function openAmap(lat, lng, mode, name) {
    var u = amapUrls(lat, lng, mode, name);
    if (!isIOS()) { window.open(u.web, '_blank', 'noopener'); return; }
    tryOpenApp([u.amapuri, u.iosamap], u.web);
  }
  /* 依序嘗試 App 的 URL Scheme；頁面一被切到背景（App 被打開）就停止；全部失敗才開網頁版 */
  function tryOpenApp(appUrls, webUrl) {
    var list = Array.isArray(appUrls) ? appUrls.slice() : [appUrls];
    var left = false;
    var onVis = function () { if (document.hidden) left = true; };
    document.addEventListener('visibilitychange', onVis);
    var i = 0;
    function cleanup() { document.removeEventListener('visibilitychange', onVis); }
    function next() {
      if (left || document.hidden) { cleanup(); return; }
      if (i < list.length) {
        var url = list[i++];
        try { window.location.href = url; } catch (e) { /* ignore */ }
        setTimeout(next, 1200);
      } else {
        cleanup();
        window.location.href = webUrl;
      }
    }
    next();
  }

  /* 各景點／餐廳的相關鏈接（大眾點評、美團、官網、微信小程序／公眾號） */
  function poiLinks(poiId) {
    var db = window.TRIP_LINKS || {};
    var info = db[poiId];
    if (!info) return [];
    var out = [];
    (info.app || []).forEach(function (a) {
      out.push({ type: 'app', label: a.label || '打開 App', url: a.url });
    });
    (info.web || []).forEach(function (w) {
      out.push({ type: 'web', label: w.label || '官方網站', url: w.url });
    });
    (info.wechat || []).forEach(function (w) {
      out.push({
        type: 'wechat', kind: w.kind || 'miniapp', kw: w.name, note: w.note || '',
        label: (w.kind === 'account' ? '微信公眾號・' : '微信小程序・') + w.name
      });
    });
    var kw = info.kw || '';
    if (kw) {
      var enc = encodeURIComponent(kw);
      out.push({ type: 'dianping', label: '大眾點評', url: 'https://m.dianping.com/search/keyword/2/0_' + enc });
      out.push({ type: 'meituan', label: '美團', url: 'https://i.meituan.com/s/' + enc });
    }
    return out;
  }

  function openPoiLink(d) {
    var type = d.link;
    if (type === 'app') {
      // 打開手機 App：iOS 用 itms-apps:// 直接開 App Store 頁（已安裝會顯示「開啟」）；失敗退回 https
      var appUrl = d.url || '';
      if (!appUrl) return;
      if (isIOS()) tryOpenApp(['itms-apps://' + appUrl.replace(/^https?:\/\//, '')], appUrl);
      else openExternal(appUrl);
      return;
    }
    if (type === 'wechat') {
      var kw = d.kw || '';
      var isMP = d.kind !== 'account';
      copyText(kw, '已複製「' + kw + '」，正在打開微信…');
      setTimeout(function () {
        showToast('在微信「搜一搜」貼上「' + kw + '」，選擇' + (isMP ? '小程序' : '公眾號') + (d.note ? '（' + d.note + '）' : ''), 4800);
      }, 400);
      setTimeout(function () { try { window.location.href = 'weixin://'; } catch (e) { /* ignore */ } }, 1200);
      return;
    }
    var url = d.url || '';
    if (!url) return;
    // 外部鏈接：用新視窗／Safari 檢視開啟；大眾點評／美團 App 已安裝時，手機版網頁會引導打開 App
    var w = window.open(url, '_blank', 'noopener');
    if (!w) window.location.href = url;
  }

  /* ---- 附近餐廳推薦（朋友臨時不想吃原來的安排） ---- */
  function amapNearUrl(lat, lng, kw) {
    var g = wgs2gcj(lat, lng);
    return 'https://uri.amap.com/search?keyword=' + encodeURIComponent(kw || '餐厅') +
      '&center=' + g[1].toFixed(6) + ',' + g[0].toFixed(6) +
      '&radius=1000&city=110000&view=list&src=BeijingTrip2027&coordinate=gaode&callnative=1';
  }
  function openExternal(url) {
    var w = window.open(url, '_blank', 'noopener');
    if (!w) window.location.href = url;
  }
  var nearCloseTimer = null;
  function nearData() { return window.TRIP_NEAR || {}; }
  function nearInfoFor(poiId) {
    var cfg = nearData();
    var key = cfg.byPoi && cfg.byPoi[poiId];
    var area = key && cfg.areas && cfg.areas[key];
    return area || null;
  }
  function openNearSheet(poiId) {
    var area = nearInfoFor(poiId);
    if (!area) { showToast('這個位置暫時沒有附近餐廳推薦', 1800); return; }
    var poi = POIS[poiId];
    var pos = poiPos(poiId);
    var picks = area.picks || [];
    var kws = area.searchKws || ['餐厅', '烤鸭', '火锅', '北京菜', '小吃', '咖啡'];
    var chips = kws.map(function (k) {
      return '<button type="button" class="near-chip" data-near-amap="' + esc(k) + '">高德・' + esc(k) + '</button>';
    }).join('');
    var dpKw = area.dpKw || area.label || '';
    var cards = picks.map(function (p) {
      var d = hav(pos.lat, pos.lng, p.lat, p.lng);
      return '<div class="near-card">' +
        '<div class="near-card-head"><div class="near-name">' + esc(p.name) + '<em class="near-cuisine">' + esc(p.cuisine || '') + '</em></div>' +
        '<span class="near-price">' + esc(p.price || '') + '</span></div>' +
        (p.why ? '<div class="near-why">' + esc(p.why) + '</div>' : '') +
        '<div class="near-meta">距「' + esc(poi ? (poi.short || poi.name) : '') + '」直線' + (p.approx ? '約' : '') + ' ' + fmtDist(d) + '</div>' +
        '<div class="near-actions">' +
          '<button type="button" class="near-act primary" data-near-nav="1" data-lat="' + p.lat + '" data-lng="' + p.lng + '" data-name="' + esc(p.name) + '">' + IC.nav + '高德導航</button>' +
          (p.kw ? '<button type="button" class="near-act" data-near-dp="' + esc(p.kw) + '"><i class="link-badge dp">評</i>大眾點評</button>' +
                  '<button type="button" class="near-act" data-near-mt="' + esc(p.kw) + '"><i class="link-badge mt">團</i>美團</button>' : '') +
        '</div></div>';
    }).join('');
    var html = '<div class="near-head"><span class="cat-pill" style="color:#8A4B12;background:#FBEEDA">附近餐廳</span>' +
      '<button type="button" class="sheet-x" data-near-close="1" aria-label="關閉">✕</button></div>' +
      '<h2 class="sheet-title">' + esc(area.label || (poi ? poi.short || poi.name : '')) + '<small class="near-sub">　以「' + esc(poi ? (poi.short || poi.name) : '') + '」為中心</small></h2>' +
      '<div class="near-note">朋友不想吃原來的安排？以下是這附近網上人氣高／評分好的熱門餐廳（老字號、必吃榜、熱門榜常客）。想看<b>實時評分、人均、排隊和營業時間</b>：點下面的「高德・…」快速搜索，或每家餐廳的「大眾點評」。最後更新：2026-12-29（離線整理，商家可能變動）。</div>' +
      '<div class="near-live"><div class="near-live-title">實時評分／附近更多選擇</div>' +
      '<div class="near-chips">' + chips + '</div>' +
      '<div class="link-pills">' +
        '<button type="button" class="link-pill" data-near-dp="' + esc(dpKw) + '"><i class="link-badge dp">評</i><span class="link-text">大眾點評・' + esc(dpKw) + '</span></button>' +
        '<button type="button" class="link-pill" data-near-mt="' + esc(dpKw) + '"><i class="link-badge mt">團</i><span class="link-text">美團・' + esc(dpKw) + '</span></button>' +
      '</div></div>' +
      '<div class="sheet-sec-title">精選推薦（' + picks.length + ' 家）</div>' +
      '<div class="near-list">' + cards + '</div>' +
      '<div class="near-foot">「高德・…」會用高德地圖搜索這個位置 1 公里內的餐廳（高德 App 內有評分／人均／排隊）；大眾點評／美團會打開手機版搜索（安裝了 App 通常會自動跳轉到 App）。</div>';
    $('#near-body').innerHTML = html;
    state.nearPoi = poiId;
    var wrap = $('#near-wrap');
    clearTimeout(nearCloseTimer);
    wrap.classList.remove('sheet-hidden');
    wrap.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { wrap.classList.add('sheet-open'); });
    });
    $('#near-sheet').scrollTop = 0;
  }
  function closeNearSheet() {
    var wrap = $('#near-wrap');
    if (!wrap || wrap.classList.contains('sheet-hidden')) return;
    wrap.classList.remove('sheet-open');
    wrap.setAttribute('aria-hidden', 'true');
    clearTimeout(nearCloseTimer);
    nearCloseTimer = setTimeout(function () { wrap.classList.add('sheet-hidden'); }, 300);
  }

  function openPoiSheet(poiId, dayDate) {
    var poi = POIS[poiId];
    if (!poi) return;
    var pos = poiPos(poiId);
    var cat = CATS[poi.cat] || CATS.attraction;
    var g = state.geo;
    var dist = (g.status === 'ok' && g.lat != null) ? hav(g.lat, g.lng, pos.lat, pos.lng) : null;
    var mode = 'taxi'; // 全程打車：默認「打車」，可改步行／公交

    var rel = [];
    DAYS.forEach(function (d) {
      d.items.forEach(function (it) {
        if (it.poi === poiId) rel.push({ d: d, it: it, main: true });
        else if ((it.via || []).indexOf(poiId) !== -1) rel.push({ d: d, it: it, main: false });
      });
    });
    rel.sort(function (a, b) {
      var ka = a.d.date === dayDate ? 0 : 1, kb = b.d.date === dayDate ? 0 : 1;
      if (ka !== kb) return ka - kb;
      return a.d.date.localeCompare(b.d.date) || itemStart(a.it) - itemStart(b.it);
    });

    var distText = dist != null
      ? '距你直線 <b>' + fmtDist(dist) + '</b>（在' + bearingText(g.lat, g.lng, pos.lat, pos.lng) + '方）'
      : (g.status === 'idle' ? '開啟定位後可顯示距你的直線距離' : '');

    var links = poiLinks(poiId);
    var linksHtml = '';
    if (links.length) {
      linksHtml = '<div class="sheet-sec-title">相關鏈接</div><div class="link-pills">' + links.map(function (l) {
        if (l.type === 'wechat') {
          return '<button type="button" class="link-pill" data-link="wechat" data-kw="' + esc(l.kw) + '" data-kind="' + esc(l.kind || 'miniapp') + '" data-note="' + esc(l.note || '') + '">' +
            '<i class="link-badge wx">微</i><span class="link-text">' + esc(l.label) + '</span></button>';
        }
        if (l.type === 'app') {
          return '<button type="button" class="link-pill link-pill-app" data-link="app" data-url="' + esc(l.url) + '">' +
            '<i class="link-badge app">開</i><span class="link-text">' + esc(l.label) + '</span></button>';
        }
        var badge = l.type === 'dianping' ? 'dp">評' : (l.type === 'meituan' ? 'mt">團' : 'web">網');
        return '<button type="button" class="link-pill" data-link="' + esc(l.type) + '" data-url="' + esc(l.url) + '">' +
          '<i class="link-badge ' + badge + '</i><span class="link-text">' + esc(l.label) + '</span></button>';
      }).join('') + '</div>';
    }

    var html = '<div class="sheet-head">' +
      '<span class="cat-pill" style="color:' + cat.color + ';background:' + cat.bg + '">' + cat.glyph + ' ' + cat.label + '</span>' +
      (pos.overridden ? '<span class="chip-ok">已用定位校準</span>' : (pos.approx ? '<span class="chip-warn">大致位置</span>' : '')) +
      '</div>' +
      '<h2 class="sheet-title">' + esc(poi.name) + '</h2>' +
      '<div class="sheet-addr">' + esc(poi.address || '') + '</div>' +
      (poi.note ? '<div class="sheet-note">' + esc(poi.note) + '</div>' : '') +
      '<div class="sheet-dist" id="sheet-dist">' + distText + '</div>' +
      linksHtml +
      (nearInfoFor(poiId)
        ? '<button type="button" class="near-open-btn" data-act="near-open" data-poi="' + poiId + '">🍜 ' +
          (poi.cat === 'food' ? '不想吃這家？看附近餐廳推薦' : '看附近餐廳推薦') + '<i>›</i></button>'
        : '') +
      (rel.length ? '<div class="sheet-sec-title">行程中的安排</div><div class="sheet-rel">' +
        rel.map(function (r) {
          return '<button type="button" class="rel-row" data-act="go-day" data-day="' + r.d.date + '">' +
            '<span class="rel-date">' + shortDate(r.d.date) + ' 週' + r.d.weekday + '</span>' +
            '<span class="rel-time">' + esc(r.it.time) + '</span>' +
            '<span class="rel-title">' + esc(r.it.title) + (r.main ? '' : '<em>途經</em>') + '</span></button>';
        }).join('') + '</div>' : '') +
      '<div class="sheet-sec-title">導航（高德地圖）</div>' +
      '<div class="mode-seg" role="group" aria-label="交通方式">' +
        '<button type="button" data-mode="taxi" class="active">打車</button>' +
        '<button type="button" data-mode="walk">步行</button>' +
        '<button type="button" data-mode="transit">公交</button>' +
      '</div>' +
      '<div class="nav-btns">' +
        '<button type="button" class="btn btn-amap" data-nav="amap">' + IC.amap + '<span id="nav-go-label">用高德地圖導航・打車</span></button>' +
      '</div>' +
      '<div class="nav-hint">點一下會直接跳轉到 iPhone 上的高德 App 開始導航（會同時帶入所選交通方式；「打車」會打開高德的路線規劃，可在 App 內選打車）；未安裝高德時才會打開高德網頁版。</div>' +
      '<div class="sheet-fix">' +
        '<button type="button" class="link-btn" data-act="fix-here">📍 ' + (poiId === TRIP.hotelPoi ? '用當前位置設為住宿點' : '用當前位置校準此地點') + '</button>' +
        (pos.overridden ? '<button type="button" class="link-btn muted" data-act="reset-pos">恢復默認位置</button>' : '') +
      '</div>';

    $('#sheet-body').innerHTML = html;
    state.sheetPoi = poiId;
    state.selectedPoi = poiId;
    var wrap = $('#sheet-wrap');
    clearTimeout(sheetCloseTimer);
    wrap.classList.remove('sheet-hidden');
    wrap.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { wrap.classList.add('sheet-open'); });
    });
    renderMarkers();
    $('#sheet').scrollTop = 0;
  }

  var sheetCloseTimer = null;
  function closeSheet() {
    var wrap = $('#sheet-wrap');
    if (!wrap || wrap.classList.contains('sheet-hidden')) return;
    wrap.classList.remove('sheet-open');
    wrap.setAttribute('aria-hidden', 'true');
    clearTimeout(sheetCloseTimer);
    sheetCloseTimer = setTimeout(function () { wrap.classList.add('sheet-hidden'); }, 300);
    state.sheetPoi = null;
    state.selectedPoi = null;
    renderMarkers();
  }

  function refreshGeoUI() {
    var card = $('#geo-card');
    if (card) card.innerHTML = geoCardHtml();
    var sd = $('#sheet-dist');
    if (sd && state.sheetPoi) {
      var g = state.geo, pos = poiPos(state.sheetPoi);
      if (g.status === 'ok' && g.lat != null) {
        var d = hav(g.lat, g.lng, pos.lat, pos.lng);
        sd.innerHTML = '距你直線 <b>' + fmtDist(d) + '</b>（在' + bearingText(g.lat, g.lng, pos.lat, pos.lng) + '方）';
      }
    }
  }

  // ------------------------------------------------------------------
  // 實時定位
  // ------------------------------------------------------------------
  function startGeo() {
    var g = state.geo;
    if (g.status === 'ok' || g.status === 'locating') return;
    if (!window.isSecureContext) { g.status = 'insecure'; refreshGeoUI(); return; }
    if (!('geolocation' in navigator)) { g.status = 'unsupported'; refreshGeoUI(); return; }
    if (g.watchId != null) { try { navigator.geolocation.clearWatch(g.watchId); } catch (e) { /* ignore */ } g.watchId = null; }
    g.status = 'locating';
    g.err = null;
    refreshGeoUI();
    try {
      g.watchId = navigator.geolocation.watchPosition(onGeoPos, onGeoErr, {
        enableHighAccuracy: true, maximumAge: 3000, timeout: 25000
      });
    } catch (e) {
      g.status = 'error';
      g.err = String(e && e.message || e);
      refreshGeoUI();
    }
  }
  function onGeoPos(p) {
    var g = state.geo;
    g.status = 'ok';
    g.lat = p.coords.latitude;
    g.lng = p.coords.longitude;
    g.acc = p.coords.accuracy;
    g.ts = Date.now();
    g.err = null;
    updateUserOnMap();
    updateLocateBtn();
    refreshGeoUI();
  }
  function onGeoErr(err) {
    var g = state.geo;
    if (err && err.code === 1) {
      g.status = 'denied';
      if (g.watchId != null) { try { navigator.geolocation.clearWatch(g.watchId); } catch (e) { /* ignore */ } g.watchId = null; }
    } else if (g.status !== 'ok') {
      g.status = 'error';
      g.err = (err && err.message) || '定位失敗（請確認已開啟定位服務）';
    }
    updateLocateBtn();
    refreshGeoUI();
  }

  // ------------------------------------------------------------------
  // 校正位置（用目前 GPS 覆寫某個地點）
  // ------------------------------------------------------------------
  function fixHere() {
    var poiId = state.sheetPoi;
    if (!poiId) return;
    var g = state.geo;
    if (g.status === 'idle' || g.status === 'error' || g.status === 'denied') { startGeo(); showToast('正在獲取定位，請稍候再點一次', 2600); return; }
    if (g.status !== 'ok' || g.lat == null) { showToast('尚未獲取定位，請稍候', 2000); return; }
    var name = POIS[poiId].short || POIS[poiId].name;
    var d = hav(g.lat, g.lng, poiPos(poiId).lat, poiPos(poiId).lng);
    var msg = poiId === TRIP.hotelPoi
      ? '要把「' + name + '」的位置設為你當前的位置嗎？\n（目前標記距你直線約 ' + fmtDist(d) + '）'
      : '要把「' + name + '」的位置改成你當前的位置嗎？\n（目前標記距你直線約 ' + fmtDist(d) + '，誤差 ±' + Math.round(g.acc || 0) + ' 米）';
    if (!window.confirm(msg)) return;
    state.overrides[poiId] = { lat: g.lat, lng: g.lng, acc: g.acc, ts: Date.now() };
    saveJSON('bjtrip.overrides.v1', state.overrides);
    showToast('已更新「' + name + '」的位置', 2200);
    renderMarkers();
    renderToday();
    renderPlan();
    openPoiSheet(poiId, qs.get('day') || null);
  }
  function resetPos(poiId) {
    if (!state.overrides[poiId]) return;
    if (!window.confirm('要恢復「' + (POIS[poiId].short || POIS[poiId].name) + '」的默認位置嗎？')) return;
    delete state.overrides[poiId];
    saveJSON('bjtrip.overrides.v1', state.overrides);
    showToast('已恢復默認位置', 1800);
    renderMarkers();
    renderToday();
    renderPlan();
    openPoiSheet(poiId, qs.get('day') || null);
  }

  // ------------------------------------------------------------------
  // 花費記賬（存在這支手機的 localStorage，不會上傳）
  // 錢都是銘先付；每筆可選分攤方式：三人平分／銘＋琪／銘＋楹／只幫琪付／只幫楹付／銘自己
  // ------------------------------------------------------------------
  var EXP_KEY = 'bjtrip.expenses.v1';
  var OWNER_FLAG_KEY = 'bjtrip.owner.v1';
  var VIEWSNAP_KEY = 'bjtrip.viewsnap.v1';

  /* 把任何格式的花費數據整理成 { itemId: { amount, split } }（舊版只存數字 → 當作三人平分） */
  function normalizeExpenses(raw) {
    var out = {};
    if (raw && typeof raw === 'object') {
      Object.keys(raw).forEach(function (k) {
        var v = raw[k];
        if (typeof v === 'number' && v > 0) out[k] = { amount: Math.round(v * 100) / 100, split: 'all3', note: '' };
        else if (v && typeof v.amount === 'number' && v.amount > 0) {
          out[k] = {
            amount: Math.round(v.amount * 100) / 100,
            split: SPLITS[v.split] ? v.split : 'all3',
            note: (typeof v.note === 'string') ? v.note.slice(0, 30) : ''
          };
        }
      });
    }
    return out;
  }

  function initExpensesState() {
    // 注意：這裡在 state 建立時就被呼叫，EXP_KEY 還沒賦值，所以直接用字串 key
    // 只有擁有者模式才讀這部手機自己的記賬；只讀模式會用分享鏈接帶入的數據
    if (!hasOwnerFlag()) return {};
    return normalizeExpenses(loadJSON('bjtrip.expenses.v1', {}));
  }

  /* ---- 擁有者／只讀模式 ---- */
  function ownerConfig() { return window.TRIP_CONFIG || {}; }
  function ownerConfigured() { return !!(ownerConfig().ownerHash); }
  function hasOwnerFlag() {
    // 未設定擁有者密碼（本機測試）→ 當作擁有者
    if (!ownerConfigured()) return true;
    // 注意：state 建立時 OWNER_FLAG_KEY 還未賦值（var 提升），所以直接用字串 key
    try { return localStorage.getItem('bjtrip.owner.v1') === String(ownerConfig().ownerHash); } catch (e) { return false; }
  }
  function isOwner() { return state.viewMode === 'owner'; }

  function parseHashParams() {
    var out = {};
    String(location.hash || '').replace(/^#/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i > 0) out[kv.slice(0, i)] = kv.slice(i + 1);
    });
    return out;
  }

  function sha256Hex(str) {
    if (!(window.crypto && window.crypto.subtle && window.crypto.subtle.digest)) return Promise.reject(new Error('no crypto'));
    var data = new TextEncoder().encode(String(str));
    return window.crypto.subtle.digest('SHA-256', data).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }

  /* ---- 分享只讀鏈接：把花費壓成很短的字串放在網址 #view= 裡（不用後端，對方一定看到同一份） ---- */
  var SPLIT_CODES = ['all3', 'ming_qi', 'ming_ying', 'qi', 'ying', 'ming', 'qiying'];
  function encodeExpensesPayload() {
    var parts = [];
    DAYS.forEach(function (d) {
      d.items.forEach(function (it) {
        var r = expRecord(it.id);
        if (!r) return;
        var idx = SPLIT_CODES.indexOf(r.split);
        var note = r.note ? ('~' + encodeURIComponent(r.note).replace(/~/g, '%7E')) : '';
        parts.push(it.id + '~' + Math.round(r.amount * 100) + '~' + (idx < 0 ? 0 : idx) + note);
      });
    });
    var raw = '1.' + Date.now() + '.' + parts.join('_');
    return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeExpensesPayload(b64) {
    try {
      var s = String(b64 || '').replace(/-/g, '+').replace(/_/g, '/');
      while (s.length % 4) s += '=';
      var raw = atob(s);
      var m = /^1\.(\d+)\.(.*)$/.exec(raw);
      if (!m) return null;
      var out = {};
      (m[2] ? m[2].split('_') : []).forEach(function (p) {
        var a = p.split('~');
        if (a.length < 3) return;
        var id = a[0], cents = parseInt(a[1], 10), sp = SPLIT_CODES[parseInt(a[2], 10) || 0];
        if (!id || !(cents > 0) || !SPLITS[sp] || !findItem(id)) return;
        var note = '';
        if (a.length > 3) { try { note = decodeURIComponent(a.slice(3).join('~')).slice(0, 30); } catch (e) { note = ''; } }
        out[id] = { amount: cents / 100, split: sp, note: note };
      });
      return { ts: Number(m[1]) || 0, expenses: out };
    } catch (e) { return null; }
  }

  function fallbackCopy(text, okMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(ok ? okMsg : '複製失敗，請長按網址手動複製', 2600);
    } catch (e) { showToast('複製失敗，請長按網址手動複製', 2600); }
  }
  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(okMsg, 2600); }).catch(function () { fallbackCopy(text, okMsg); });
    } else fallbackCopy(text, okMsg);
  }
  function buildViewLink() {
    return location.origin + location.pathname + '#view=' + encodeExpensesPayload();
  }
  function shareViewLink() {
    if (!isOwner()) return;
    var url = buildViewLink();
    if (navigator.share) {
      navigator.share({ title: '北京行程 2027・花費只讀版（只能查看）', text: '北京行程花費（只讀模式，只能查看，不能修改）', url: url }).catch(function (e) {
        if (e && e.name === 'AbortError') return;
        copyText(url, '已複製只讀鏈接，發給朋友即可（對方只能查看）');
      });
    } else {
      copyText(url, '已複製只讀鏈接，發給朋友即可（對方只能查看）');
    }
  }

  function viewBannerHtml() {
    if (isOwner()) return '';
    var snap = state.viewSnapshot;
    return '<div class="viewer-banner"><b>只讀模式</b><span>只有 銘 可以修改記賬內容；你現在看到的是只讀版本' +
      (snap && snap.ts ? '（分享於 ' + fmtClock(snap.ts).slice(0, 5) + '）' : '') + '。' +
      (snap ? '要看最新花費，請向 銘 索取最新的分享鏈接。' : '請向 銘 索取最新的分享鏈接。') + '</span>' +
      '<button type="button" class="vb-owner" data-act="owner-open">我是管理員</button></div>';
  }
  function expRecord(itemId) {
    var v = state.expenses[itemId];
    if (typeof v === 'number' && v > 0) return { amount: v, split: 'all3', note: '' };
    if (v && typeof v.amount === 'number' && v.amount > 0) {
      return { amount: v.amount, split: SPLITS[v.split] ? v.split : 'all3', note: (typeof v.note === 'string') ? v.note : '' };
    }
    return null;
  }
  function expOf(itemId) {
    var r = expRecord(itemId);
    return r ? r.amount : 0;
  }
  /* 一筆錢按分攤方式算出琪、楹各要還銘多少（以「分」計算，避免浮點誤差）
   * 三人平分：各 1/3；銘代琪付：琪全額；銘代楹付：楹全額；琪楹平分：琪、楹各 1/2（銘 0） */
  function splitCents(amountCents, split) {
    if (split === 'all3') return { qi: Math.round(amountCents / 3), ying: Math.round(amountCents / 3) };
    if (split === 'qi') return { qi: amountCents, ying: 0 };
    if (split === 'ying') return { qi: 0, ying: amountCents };
    if (split === 'qiying') { var q = Math.floor(amountCents / 2); return { qi: q, ying: amountCents - q }; }
    // 舊版選項（舊紀錄）
    if (split === 'ming_qi') return { qi: Math.round(amountCents / 2), ying: 0 };
    if (split === 'ming_ying') return { qi: 0, ying: Math.round(amountCents / 2) };
    return { qi: 0, ying: 0 };
  }
  /* 全行程結算：總花費、琪應還銘、楹應還銘、銘自己 */
  function settlement() {
    var total = 0, qi = 0, ying = 0;
    DAYS.forEach(function (d) {
      d.items.forEach(function (it) {
        var r = expRecord(it.id);
        if (!r) return;
        var c = Math.round(r.amount * 100);
        var sh = splitCents(c, r.split);
        total += c; qi += sh.qi; ying += sh.ying;
      });
    });
    return { total: total / 100, qi: qi / 100, ying: ying / 100, ming: (total - qi - ying) / 100 };
  }
  function money(n) {
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function moneyShort(n) {
    return (Math.round(n * 100) % 100 === 0) ? String(Math.round(n)) : Number(n).toFixed(2);
  }
  function dayExpense(day) {
    var t = 0;
    day.items.forEach(function (it) { t += expOf(it.id); });
    return Math.round(t * 100) / 100;
  }
  function dayExpenseCount(day) {
    var n = 0;
    day.items.forEach(function (it) { if (expOf(it.id) > 0) n++; });
    return n;
  }
  function tripExpense() {
    var t = 0;
    DAYS.forEach(function (d) { t += dayExpense(d); });
    return Math.round(t * 100) / 100;
  }
  function tripExpenseCount() {
    var n = 0;
    DAYS.forEach(function (d) { n += dayExpenseCount(d); });
    return n;
  }

  function settleCellsHtml(st) {
    return '<div class="settle-grid">' +
      '<div class="settle-cell"><span>琪 應還給銘</span><b class="' + (st.qi > 0 ? 'owed' : '') + '">¥' + money(st.qi) + '</b></div>' +
      '<div class="settle-cell"><span>楹 應還給銘</span><b class="' + (st.ying > 0 ? 'owed' : '') + '">¥' + money(st.ying) + '</b></div>' +
      '<div class="settle-cell"><span>銘自己</span><b>¥' + money(st.ming) + '</b></div>' +
      '</div>';
  }

  /* 行程頁每日最底的「當日花費總數」卡 */
  function renderDayTotalCard(day) {
    var de = dayExpense(day);
    var n = dayExpenseCount(day);
    return '<div class="card day-total" id="day-total">' +
      '<div class="day-total-head"><span class="day-total-label">' + fmtDate(day.date) + ' 花費總數</span><b>¥' + money(de) + '</b></div>' +
      '<div class="day-total-sub">已記 ' + n + ' 筆' + (isOwner() ? ' · 點各項右邊的「＋ 記錄花費」新增' : '') + '</div>' +
      '</div>';
  }

  /* 最後一天（1/11）最底的「全程結算」卡 */
  function renderSettlementCard() {
    var st = settlement();
    return '<div class="plan-settle" id="plan-settle">' +
      '<div class="settle-kicker">全程結算</div>' +
      '<div class="settle-head"><span>全程花費合計（已記 ' + tripExpenseCount() + ' 筆）</span><b>¥' + money(st.total) + '</b></div>' +
      settleCellsHtml(st) +
      '<div class="settle-note">所有錢由銘先墊付；「應還給銘」就是琪／楹最後要還給銘的總數。</div>' +
      (isOwner() ? '<div class="share-row"><button type="button" class="share-btn" data-act="share-view">分享只讀鏈接（對方只能查看）</button></div>' : '') +
      '</div>';
  }

  /* 花費面板裡的實時預覽：輸入金額＋選分攤方式後，馬上看到誰要還銘多少 */
  function splitPreviewHtml(amountRaw, split) {
    var info = SPLITS[split] || SPLITS.all3;
    var raw = String(amountRaw == null ? '' : amountRaw).replace(/[,\s¥￥]/g, '').replace(/^(nt|hk|rmb|cny)\$/i, '');
    var cents = 0;
    if (/^\d+(\.\d{0,2})?$/.test(raw)) cents = Math.round(parseFloat(raw) * 100);
    if (!(cents > 0)) {
      return '<span class="sp-hint">' + esc(info.hint) + '；輸入金額後自動計算誰要還給銘多少</span>';
    }
    var sh = splitCents(cents, split);
    var ming = cents - sh.qi - sh.ying;
    return '<span class="sp-item">琪 <b>' + (sh.qi > 0 ? '應還給銘 ¥' + money(sh.qi / 100) : '不用付') + '</b></span>' +
      '<span class="sp-item">楹 <b>' + (sh.ying > 0 ? '應還給銘 ¥' + money(sh.ying / 100) : '不用付') + '</b></span>' +
      '<span class="sp-item">銘自己 <b>¥' + money(ming / 100) + '</b></span>';
  }
  function updateSplitPreview() {
    var el = $('#split-preview');
    if (!el) return;
    var inp = $('#exp-input');
    var act = $('#exp-body [data-split].active');
    el.innerHTML = splitPreviewHtml(inp ? inp.value : '', act ? act.dataset.split : 'all3');
  }

  var expItemId = null;
  var expCloseTimer = null;

  function findItem(itemId) {
    var found = null;
    DAYS.forEach(function (d) {
      d.items.forEach(function (it) { if (it.id === itemId) found = { day: d, it: it }; });
    });
    return found;
  }

  function openExpSheet(itemId) {
    if (!isOwner()) { showToast('只讀模式：只能查看，不能修改花費', 2000); return; }
    var found = findItem(itemId);
    if (!found) return;
    expItemId = itemId;
    var rec = expRecord(itemId);
    var cur = rec ? rec.amount : 0;
    var split = rec ? rec.split : 'all3';
    if (SPLIT_ORDER.indexOf(split) < 0) split = 'all3'; // 舊版分攤方式 → 默認帶入三人平分
    var noteVal = (rec && rec.note) ? rec.note : '';
    var cat = CATS[itemCat(found.it)] || CATS.attraction;
    var chips = SPLIT_ORDER.map(function (k) {
      return '<button type="button" class="split-chip' + (k === split ? ' active' : '') + '" data-split="' + k + '">' + SPLITS[k].label + '</button>';
    }).join('');
    $('#exp-body').innerHTML =
      '<div class="exp-head"><span class="cat-pill" style="color:' + cat.color + ';background:' + cat.bg + '">' +
        shortDate(found.day.date) + ' 週' + found.day.weekday + ' · ' + esc(found.it.time) + '</span></div>' +
      '<div class="exp-title">' + esc(found.it.title) + '</div>' +
      '<label class="exp-label" for="exp-input">花費金額（人民幣 ¥）</label>' +
      '<div class="exp-input-row"><span class="exp-cur">¥</span>' +
        '<input id="exp-input" class="exp-input" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="0.00" value="' + (cur > 0 ? cur.toFixed(2) : '') + '"></div>' +
      '<div class="exp-err" id="exp-err"></div>' +
      '<label class="exp-label exp-label-note" for="exp-note-input">項目／備註（選填）</label>' +
      '<div class="exp-note-row"><input id="exp-note-input" class="exp-note-input" type="text" maxlength="30" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="例如：晚餐、車費、門票費、酒店" value="' + esc(noteVal) + '"></div>' +
      '<div class="exp-label exp-label-split">這筆錢怎麼分？（錢由銘先墊付）</div>' +
      '<div class="split-grid" role="group" aria-label="分攤方式">' + chips + '</div>' +
      '<div class="split-preview" id="split-preview">' + splitPreviewHtml(cur > 0 ? cur.toFixed(2) : '', split) + '</div>' +
      '<div class="exp-actions">' +
        (cur > 0 ? '<button type="button" class="btn btn-ghost exp-clear" data-exp="clear">清除</button>' : '') +
        '<button type="button" class="btn btn-ghost exp-cancel" data-exp="cancel">取消</button>' +
        '<button type="button" class="btn btn-primary exp-save" data-exp="save">保存</button>' +
      '</div>' +
      '<div class="exp-note">每項活動記一個總額（人民幣）＋分攤方式（三人平分／銘代琪付／銘代楹付／琪楹平分），可加文字備註（晚餐、車費、門票費…）。App 會自動計算「琪／楹 最後要還給銘多少」；金額只保存在這台手機裡。</div>';

    $$('.exp-mini.active, .exp-btn.active').forEach(function (b) { b.classList.remove('active'); });
    $$('[data-act="edit-exp"][data-item="' + itemId + '"]').forEach(function (b) { b.classList.add('active'); });

    var wrap = $('#exp-wrap');
    clearTimeout(expCloseTimer);
    wrap.classList.remove('sheet-hidden');
    wrap.setAttribute('aria-hidden', 'false');
    var panel = $('#exp-sheet');
    if (panel) panel.style.transform = '';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { wrap.classList.add('sheet-open'); });
    });
    // 直接 focus 才能在 iPhone 上帶出數字鍵盤
    var inp = $('#exp-input');
    if (inp) { try { inp.focus(); inp.select(); } catch (e) { /* ignore */ } }
  }

  function closeExpSheet() {
    var wrap = $('#exp-wrap');
    if (!wrap || wrap.classList.contains('sheet-hidden')) return;
    wrap.classList.remove('sheet-open');
    wrap.setAttribute('aria-hidden', 'true');
    var panel = $('#exp-sheet');
    if (panel) panel.style.transform = '';
    $$('.exp-mini.active, .exp-btn.active').forEach(function (b) { b.classList.remove('active'); });
    clearTimeout(expCloseTimer);
    expCloseTimer = setTimeout(function () { wrap.classList.add('sheet-hidden'); }, 300);
    expItemId = null;
  }

  function expError(msg) {
    var e = $('#exp-err');
    if (e) e.textContent = msg || '';
  }

  function saveExp() {
    if (!isOwner()) { closeExpSheet(); showToast('只讀模式：只能查看，不能修改花費', 2000); return; }
    if (!expItemId) return;
    var inp = $('#exp-input');
    if (!inp) return;
    var raw = String(inp.value || '').replace(/[,\s¥￥]/g, '').replace(/^(nt|hk|rmb|cny)\$/i, '');
    if (raw === '') { expError('請輸入金額'); inp.focus(); return; }
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) { expError('請輸入有效金額（最多兩位小數，例如 128.50）'); return; }
    var val = Math.round(parseFloat(raw) * 100) / 100;
    if (!(val > 0)) { expError('金額要大於 0'); return; }
    if (val > 9999999) { expError('金額太大了'); return; }
    var actSplit = $('#exp-body [data-split].active');
    var split = (actSplit && SPLITS[actSplit.dataset.split]) ? actSplit.dataset.split : 'all3';
    var noteEl = $('#exp-note-input');
    var note = noteEl ? String(noteEl.value || '').trim().slice(0, 30) : '';
    state.expenses[expItemId] = { amount: val, split: split, note: note };
    saveJSON(EXP_KEY, state.expenses);
    closeExpSheet();
    var sh = splitCents(Math.round(val * 100), split);
    var tail = sh.qi + sh.ying > 0
      ? '（' + (sh.qi > 0 ? '琪還 ¥' + money(sh.qi / 100) : '') + (sh.qi > 0 && sh.ying > 0 ? '、' : '') + (sh.ying > 0 ? '楹還 ¥' + money(sh.ying / 100) : '') + '）'
      : '（' + SPLITS[split].label + '）';
    showToast('已記錄' + (note ? '「' + note + '」' : '') + ' ¥' + money(val) + tail, 2400);
    renderToday();
    renderPlan();
  }

  function clearExp() {
    if (!isOwner()) { closeExpSheet(); showToast('只讀模式：只能查看，不能修改花費', 2000); return; }
    if (!expItemId) return;
    delete state.expenses[expItemId];
    saveJSON(EXP_KEY, state.expenses);
    closeExpSheet();
    showToast('已清除這項花費', 1600);
    renderToday();
    renderPlan();
  }

  /* ------------------------------------------------------------------
   * 擁有者解鎖（只讀模式 → 輸入密碼 → 擁有者模式）
   * ------------------------------------------------------------------ */
  var ownerCloseTimer = null;
  function openOwnerSheet() {
    $('#owner-body').innerHTML =
      '<div class="exp-head"><span class="cat-pill" style="color:#7A5EA8;background:#EEE8F7">管理模式</span></div>' +
      '<div class="exp-title">開啟管理權限</div>' +
      '<div class="owner-note">只有 銘 可以修改記賬內容。輸入管理密碼後，這台手機就可以新增／修改／清除花費（只需輸入一次）。</div>' +
      '<label class="exp-label" for="owner-pin">管理密碼</label>' +
      '<div class="exp-input-row"><input id="owner-pin" class="owner-input" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="請輸入密碼"></div>' +
      '<div class="exp-err" id="owner-err"></div>' +
      '<div class="exp-actions"><button type="button" class="btn btn-ghost" data-owner="cancel">取消</button><button type="button" class="btn btn-primary" data-owner="ok">確認</button></div>';
    var wrap = $('#owner-wrap');
    clearTimeout(ownerCloseTimer);
    wrap.classList.remove('sheet-hidden');
    wrap.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { wrap.classList.add('sheet-open'); });
    });
    var inp = $('#owner-pin');
    if (inp) { try { inp.focus(); } catch (e) { /* ignore */ } }
  }
  function closeOwnerSheet() {
    var wrap = $('#owner-wrap');
    if (!wrap || wrap.classList.contains('sheet-hidden')) return;
    wrap.classList.remove('sheet-open');
    wrap.setAttribute('aria-hidden', 'true');
    clearTimeout(ownerCloseTimer);
    ownerCloseTimer = setTimeout(function () { wrap.classList.add('sheet-hidden'); }, 300);
  }
  function ownerError(msg) {
    var e = $('#owner-err');
    if (e) e.textContent = msg || '';
  }
  function submitOwnerPin() {
    var cfg = ownerConfig();
    var inp = $('#owner-pin');
    var pin = inp ? String(inp.value || '') : '';
    if (!pin) { ownerError('請輸入密碼'); if (inp) inp.focus(); return; }
    if (!cfg.ownerHash) { ownerError('此版本未設定管理密碼'); return; }
    sha256Hex(pin).then(function (h) {
      if (h && h.toLowerCase() === String(cfg.ownerHash).toLowerCase()) {
        try { localStorage.setItem(OWNER_FLAG_KEY, String(cfg.ownerHash)); } catch (e) { /* ignore */ }
        closeOwnerSheet();
        enterOwnerMode();
        showToast('已開啟管理模式：可以修改花費', 2400);
      } else {
        ownerError('密碼錯誤');
        if (inp) { try { inp.select(); } catch (e) { /* ignore */ } }
      }
    }).catch(function () {
      ownerError('驗證失敗（需要用 HTTPS 網址開啟）');
    });
  }
  function enterOwnerMode() {
    state.viewMode = 'owner';
    state.viewSnapshot = null;
    state.expenses = normalizeExpenses(loadJSON(EXP_KEY, {}));
    if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } }
    renderToday();
    renderPlan();
  }

  /* iPhone 鍵盤彈出時把花費面板往上移，避免被鍵盤遮住 */
  function expKeyboardShift() {
    var wrap = $('#exp-wrap'), panel = $('#exp-sheet');
    if (!wrap || !panel) return;
    if (wrap.classList.contains('sheet-hidden') || !wrap.classList.contains('sheet-open')) { panel.style.transform = ''; return; }
    var vv = window.visualViewport;
    if (!vv) return;
    var kb = window.innerHeight - vv.height - (vv.offsetTop || 0);
    panel.style.transform = kb > 60 ? 'translateY(-' + Math.round(kb) + 'px)' : '';
  }

  // ------------------------------------------------------------------
  // 頁面切換
  // ------------------------------------------------------------------
  function switchTab(tab) {
    if (tab !== 'today' && tab !== 'plan' && tab !== 'map') tab = 'today';
    state.tab = tab;
    $$('#tabbar button').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === tab); });
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.dataset.view === tab); });
    if (tab === 'today') renderToday();
    if (tab === 'plan') renderPlan();
    if (tab === 'map') {
      ensureMap();
      state.map.invalidateSize();
      renderMapChips();
      renderMarkers();
      updateUserOnMap();
      updateLocateBtn();
      if (state.mapNeedsFit) { state.mapNeedsFit = false; fitToEntries(); }
      if (state.follow && state.geo.status === 'ok') {
        state.map.setView(toMapLatLng(state.geo.lat, state.geo.lng), Math.max(state.map.getZoom(), 16), { animate: false });
      }
      if (state.geo.status === 'idle' && !state.hintShown) {
        state.hintShown = true;
        showToast('點右下角 ◎ 可在地圖上顯示你的實時位置', 3600);
      }
    }
  }

  // ------------------------------------------------------------------
  // Toast
  // ------------------------------------------------------------------
  var toastTimer = null;
  function showToast(msg, ms) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 2200);
  }

  // ------------------------------------------------------------------
  // 事件
  // ------------------------------------------------------------------
  document.addEventListener('click', function (ev) {
    var target = ev.target;
    if (!(target instanceof Element)) return;

    var tabBtn = target.closest('#tabbar button');
    if (tabBtn) { switchTab(tabBtn.dataset.tab); return; }

    var ownAct = target.closest('#owner-wrap [data-owner]');
    if (ownAct) {
      if (ownAct.dataset.owner === 'ok') submitOwnerPin();
      else closeOwnerSheet();
      return;
    }

    var expAct = target.closest('#exp-body [data-exp]');
    if (expAct) {
      if (expAct.dataset.exp === 'save') saveExp();
      else if (expAct.dataset.exp === 'clear') clearExp();
      else closeExpSheet();
      return;
    }

    var bagClose = target.closest('#bag-body [data-bag-close]');
    if (bagClose) { closeBagSheet(); return; }

    var nearEl = target.closest('#near-body [data-near-close], #near-body [data-near-amap], #near-body [data-near-dp], #near-body [data-near-mt], #near-body [data-near-nav]');
    if (nearEl) {
      var nd = nearEl.dataset;
      if (nearEl.dataset.nearClose) closeNearSheet();
      else if (nd.nearAmap) {
        var np = state.nearPoi ? poiPos(state.nearPoi) : { lat: 39.9042, lng: 116.4074 };
        openExternal(amapNearUrl(np.lat, np.lng, nd.nearAmap));
      }
      else if (nd.nearDp) openExternal('https://m.dianping.com/search/keyword/2/0_' + encodeURIComponent(nd.nearDp));
      else if (nd.nearMt) openExternal('https://i.meituan.com/s/' + encodeURIComponent(nd.nearMt));
      else if (nearEl.dataset.nearNav) openAmap(Number(nd.lat), Number(nd.lng), 'taxi', nd.name);
      return;
    }

    var linkBtn = target.closest('#sheet-body [data-link]');
    if (linkBtn) { openPoiLink(linkBtn.dataset); return; }

    var splitBtn = target.closest('#exp-body [data-split]');
    if (splitBtn) {
      $$('#exp-body [data-split]').forEach(function (b) { b.classList.toggle('active', b === splitBtn); });
      updateSplitPreview();
      return;
    }

    var fchip = target.closest('#map-chips [data-filter]');
    if (fchip) {
      state.mapFilter = fchip.dataset.filter;
      closeSheet();
      renderMapChips();
      renderMarkers();
      fitToEntries();
      return;
    }

    var mchip = target.closest('#plan-chips [data-day]');
    if (mchip) {
      state.planDay = mchip.dataset.day;
      renderPlan();
      var pv = $('#view-plan');
      if (pv) pv.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    var modeBtn = target.closest('#sheet-body [data-mode]');
    if (modeBtn) {
      $$('#sheet-body [data-mode]').forEach(function (b) { b.classList.toggle('active', b === modeBtn); });
      var goLbl = $('#nav-go-label');
      if (goLbl) goLbl.textContent = '用高德地圖導航・' + (NAV_MODES[modeBtn.dataset.mode] || '打車');
      return;
    }

    var navBtn = target.closest('#sheet-body [data-nav]');
    if (navBtn) {
      var poiId = state.sheetPoi;
      if (!poiId) return;
      var active = $('#sheet-body [data-mode].active');
      var mode = active ? active.dataset.mode : 'taxi';
      var pos = poiPos(poiId);
      var nm = POIS[poiId].short || POIS[poiId].name;
      openAmap(pos.lat, pos.lng, mode, nm);
      return;
    }

    var el = target.closest('[data-act]');
    if (!el) return;
    var act = el.dataset.act;
    if (act === 'map') { closeSheet(); focusPoi(el.dataset.poi, el.dataset.day); }
    else if (act === 'nav') { openPoiSheet(el.dataset.poi, el.dataset.day || null); }
    else if (act === 'open-poi') { openPoiSheet(el.dataset.poi, el.dataset.day || null); }
    else if (act === 'geo') { state.follow = true; startGeo(); }
    else if (act === 'plan-day') {
      state.planDay = el.dataset.day; renderPlan();
      var pv2 = $('#view-plan'); if (pv2) pv2.scrollTo({ top: 0, behavior: 'smooth' });
    }
    else if (act === 'go-day') {
      var day = el.dataset.day;
      closeSheet();
      state.planDay = day;
      switchTab('plan');
      var pv3 = $('#view-plan'); if (pv3) pv3.scrollTo({ top: 0 });
    }
    else if (act === 'fix-here') { fixHere(); }
    else if (act === 'reset-pos') { if (state.sheetPoi) resetPos(state.sheetPoi); }
    else if (act === 'edit-exp') { openExpSheet(el.dataset.item); }
    else if (act === 'share-view') { shareViewLink(); }
    else if (act === 'owner-open') { openOwnerSheet(); }
    else if (act === 'near-open') { openNearSheet(el.dataset.poi); }
    else if (act === 'offline-map') { preloadOfflineMap(); }
    else if (act === 'offline-check') { updateOfflineCard(); showToast('已重新檢查離線緩存', 1500); }
    else if (act === 'flt-tab') { state.flightSel = el.dataset.flt; rerenderFlightCard(); }
    else if (act === 'flt-gate') { editFlightGate(el.dataset.flt); }
    else if (act === 'bag-open') { openBagSheet(el.dataset.bagList); }
    else if (act === 'bag-toggle') { toggleBagItem(el.dataset.bagList, el.dataset.bag); }
    else if (act === 'bag-reset') { resetBag(el.dataset.bagList); }
    else if (act === 'wx-refresh') { fetchCma(true); fetchWeather(true); }
    else if (act === 'dismiss-install') {
      installHintDismissed = true;
      saveJSON('bjtrip.installhint.v1', true);
      var ih = $('#install-hint');
      if (ih) ih.parentNode.removeChild(ih);
    }
  });

  $('#sheet-backdrop').addEventListener('click', closeSheet);
  $('#exp-backdrop').addEventListener('click', closeExpSheet);
  $('#owner-backdrop').addEventListener('click', closeOwnerSheet);
  $('#near-backdrop').addEventListener('click', closeNearSheet);
  $('#bag-backdrop').addEventListener('click', closeBagSheet);
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      var bw = $('#bag-wrap');
      if (bw && !bw.classList.contains('sheet-hidden')) { closeBagSheet(); return; }
      var ow = $('#owner-wrap');
      if (ow && !ow.classList.contains('sheet-hidden')) { closeOwnerSheet(); return; }
      var ew = $('#exp-wrap');
      if (ew && !ew.classList.contains('sheet-hidden')) { closeExpSheet(); return; }
      var nw = $('#near-wrap');
      if (nw && !nw.classList.contains('sheet-hidden')) { closeNearSheet(); return; }
      closeSheet();
    }
  });
  $('#exp-body').addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') { ev.preventDefault(); saveExp(); }
  });
  $('#owner-body').addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') { ev.preventDefault(); submitOwnerPin(); }
  });
  $('#owner-body').addEventListener('input', function (ev) {
    if (ev.target && ev.target.id === 'owner-pin') ownerError('');
  });
  $('#exp-body').addEventListener('input', function (ev) {
    if (ev.target && ev.target.id === 'exp-input') { expError(''); updateSplitPreview(); }
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', expKeyboardShift);
    window.visualViewport.addEventListener('scroll', expKeyboardShift);
  }

  $('#map-locate').addEventListener('click', function () {
    if (state.geo.status === 'ok') {
      state.follow = true;
      updateLocateBtn();
      state.map.setView(toMapLatLng(state.geo.lat, state.geo.lng), Math.max(state.map.getZoom(), 16), { animate: true });
    } else {
      state.follow = true;
      startGeo();
    }
  });

  $('#map-layer').addEventListener('click', function () {
    var next = state.coordMode === 'amap' ? 'osm' : 'amap';
    setCoordMode(next);
    showToast(next === 'amap' ? '已切換為高德底圖' : '已切換為 OpenStreetMap 底圖', 1600);
  });

  // ------------------------------------------------------------------
  // 北京實時天氣（Open-Meteo，免 API Key；每 10 分鐘更新；離線時用最後一次緩存）
  // ------------------------------------------------------------------
  var WX_KEY = 'bjtrip.weather.v1';
  var WX_TTL = 10 * 60 * 1000;
  var WX_URL = 'https://api.open-meteo.com/v1/forecast?latitude=39.9042&longitude=116.4074' +
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,showers,weather_code,cloud_cover,wind_speed_10m,is_day' +
    '&hourly=uv_index,precipitation_probability,temperature_2m,weather_code,is_day' +
    '&daily=weather_code,uv_index_max,precipitation_probability_max,precipitation_sum,temperature_2m_max,temperature_2m_min,wind_speed_10m_max' +
    '&timezone=Asia%2FShanghai&forecast_days=16';

  /* ---- 官方實況：中國氣象局 weather.cma.cn・北京站 54511（北京市氣象台觀測站）----
   * 免 API Key；回應帶 Access-Control-Allow-Origin: *，但會擋「外站 Referer」→ 必須 no-referrer。
   * 每分鐘檢查一次，官方 lastUpdate 一變就更新畫面；抓不到時退回 Open-Meteo，再不行用最後緩存。 */
  var CMA_KEY = 'bjtrip.cmawx.v1';
  var CMA_TTL = 60 * 1000;
  var CMA_NOW_URL = 'https://weather.cma.cn/api/now/54511';
  var CMA_VIEW_URL = 'https://weather.cma.cn/api/weather/view?stationid=54511';

  function initCmaState() {
    // 注意：這裡在 state 建立時就被呼叫，CMA_KEY 還沒賦值，所以直接用字串 key
    var c = loadJSON('bjtrip.cmawx.v1', null);
    if (c && c.data && c.data.temp != null) {
      // 先顯示上次的官方數據，App 一開就會馬上向氣象局檢查有沒有更新
      return { data: c.data, ts: c.ts || 0, status: 'ok', loading: false, error: null, cached: false, lastTry: 0 };
    }
    return { data: null, ts: 0, status: 'idle', loading: false, error: null, cached: false, lastTry: 0 };
  }

  /* 北京時間字串 "2026/12/29 08:35" → UTC 毫秒 */
  function parseBjt(s) {
    var m = /(\d{4})\/(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})/.exec(String(s || ''));
    if (!m) return null;
    return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 8, +m[5]);
  }

  /* 把氣象局 now + view 兩個回應整理成 App 要用的欄位 */
  function deriveCma(jNow, jView) {
    var dNow = (jNow && jNow.data) || {};
    var n = dNow.now || {};
    var dView = (jView && jView.data) || {};
    var daily = dView.daily || [];
    var today = daily[0] || null;
    var now = beijingNow();
    var dayTime = now.hh >= 6 && now.hh < 18;
    var text = today ? (dayTime ? (today.dayText || today.nightText || '') : (today.nightText || today.dayText || '')) : '';
    var alarms = [];
    [dNow.alarm, dView.alarm].forEach(function (arr) {
      if (arr && arr.length) arr.forEach(function (a) { alarms.push(a); });
    });
    var lu = dView.lastUpdate || dNow.lastUpdate || '';
    return {
      station: (dNow.location && dNow.location.id) || '54511',
      name: (dNow.location && dNow.location.name) || '北京',
      temp: toNum(n.temperature),
      feels: toNum(n.feelst),
      humidity: toNum(n.humidity),
      pressure: toNum(n.pressure),
      precip: toNum(n.precipitation) || 0,
      windDir: n.windDirection || '',
      windSpeed: toNum(n.windSpeed),
      windScale: n.windScale || '',
      text: text,
      high: today ? toNum(today.high) : null,
      low: today ? toNum(today.low) : null,
      alarms: alarms,
      lastUpdate: lu,
      lastUpdateTs: parseBjt(lu),
      date: today ? today.date : ''
    };
  }

  function alarmTitle(a) {
    if (!a) return '';
    if (typeof a === 'string') return a;
    if (a.title) return String(a.title);
    var parts = [];
    if (a.signaltype) parts.push(a.signaltype);
    if (a.signallevel) parts.push(a.signallevel);
    return parts.length ? parts.join('') + '預警' : '氣象預警';
  }
  function alarmContent(a) {
    if (!a || typeof a === 'string') return '';
    return String(a.issuecontent || a.content || a.text || '').replace(/\s+/g, ' ').slice(0, 140);
  }

  /* 由天氣描述文字對應圖示（氣象局回傳的是文字：晴／多雲／陰／小雨…） */
  function wxIconFromText(text, isDay) {
    var t = String(text || '');
    if (t.indexOf('雷') !== -1) return '⛈️';
    if (t.indexOf('雪') !== -1) return t.indexOf('小') !== -1 ? '🌨️' : '❄️';
    if (t.indexOf('雨') !== -1) return (t.indexOf('小') !== -1 || t.indexOf('陣') !== -1) ? '🌦️' : '🌧️';
    if (t.indexOf('霧') !== -1 || t.indexOf('霾') !== -1) return '🌫️';
    if (t.indexOf('陰') !== -1) return '☁️';
    if (t.indexOf('雲') !== -1) return isDay === 0 ? '☁️' : '⛅';
    if (t.indexOf('晴') !== -1) return isDay === 0 ? '🌙' : '☀️';
    if (t.indexOf('風') !== -1 || t.indexOf('沙') !== -1 || t.indexOf('塵') !== -1) return '💨';
    return isDay === 0 ? '🌙' : '⛅';
  }

  function fetchJsonNoRef(url, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) { /* ignore */ } } reject(new Error('timeout')); }, timeoutMs || 9000);
      fetch(url, { cache: 'no-store', referrerPolicy: 'no-referrer', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) { clearTimeout(timer); resolve(j); })
        .catch(function (e) { clearTimeout(timer); reject(e); });
    });
  }

  /* JSONP 後備（<script> 加載；index.html 已設 <meta name="referrer" content="no-referrer">，不會帶 Referer） */
  var jsonpSeq = 0;
  function jsonpJson(url, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var name = '__bjtripJsonp' + (++jsonpSeq) + '_' + Date.now();
      var s = document.createElement('script');
      var done = false;
      var timer = null;
      function cleanup() {
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (s.parentNode) s.parentNode.removeChild(s);
        clearTimeout(timer);
      }
      window[name] = function (data) { if (done) return; done = true; cleanup(); resolve(data); };
      s.onerror = function () { if (done) return; done = true; cleanup(); reject(new Error('jsonp error')); };
      timer = setTimeout(function () { if (done) return; done = true; cleanup(); reject(new Error('jsonp timeout')); }, timeoutMs || 9000);
      s.src = url + (url.indexOf('?') === -1 ? '?' : '&') + 'callback=' + name + '&_=' + Date.now();
      s.async = true;
      document.head.appendChild(s);
    });
  }
  function cmaFetch(url) {
    return fetchJsonNoRef(url + (url.indexOf('?') === -1 ? '?' : '&') + '_=' + Date.now(), 9000)
      .catch(function () { return jsonpJson(url, 9000); });
  }

  function fetchCma(force) {
    var w = state.cmawx;
    if (w.loading) return;
    if (!force && w.data && (Date.now() - w.ts) < CMA_TTL) return;
    if (typeof fetch !== 'function') return;
    w.loading = true;
    w.lastTry = Date.now();
    if (!w.data) { w.status = 'loading'; refreshWeatherUI(); }
    $$('#wx-card .wx-refresh').forEach(function (b) { b.classList.add('spin'); });
    var pNow = cmaFetch(CMA_NOW_URL);
    var pView = cmaFetch(CMA_VIEW_URL).catch(function () { return null; });
    Promise.all([pNow, pView]).then(function (arr) {
      var data = deriveCma(arr[0], arr[1]);
      if (data.temp == null) throw new Error('bad cma data');
      state.cmawx = { data: data, ts: Date.now(), status: 'ok', loading: false, error: null, cached: false, lastTry: Date.now() };
      saveJSON(CMA_KEY, { ts: state.cmawx.ts, data: data });
      refreshWeatherUI();
    }).catch(function (e) {
      var curW = state.cmawx;
      curW.loading = false;
      curW.error = String((e && e.message) || e);
      if (curW.data) { curW.status = 'ok'; curW.cached = true; } else { curW.status = 'error'; }
      refreshWeatherUI();
    });
  }

  function initWeatherState() {
    // 注意：這裡在 state 建立時就被呼叫，WX_KEY 還沒賦值，所以直接用字串 key
    var c = loadJSON('bjtrip.weather.v1', null);
    if (c && c.data && typeof c.data.temp === 'number') {
      return { data: c.data, ts: c.ts || 0, status: 'ok', loading: false, error: null, cached: false, lastTry: 0 };
    }
    return { data: null, ts: 0, status: 'idle', loading: false, error: null, cached: false, lastTry: 0 };
  }

  /* WMO 天氣代碼 → 中文說明＋圖示 */
  function wxInfo(code, isDay) {
    var day = isDay !== 0;
    if (code === 0) return { text: '晴', icon: day ? '☀️' : '🌙' };
    if (code === 1) return { text: '大致晴朗', icon: day ? '🌤️' : '🌙' };
    if (code === 2) return { text: '局部多雲', icon: '⛅' };
    if (code === 3) return { text: '陰', icon: '☁️' };
    if (code === 45 || code === 48) return { text: '有霧', icon: '🌫️' };
    if (code === 51 || code === 53 || code === 55) return { text: '毛毛雨', icon: '🌦️' };
    if (code === 56 || code === 57) return { text: '凍毛毛雨', icon: '🌧️' };
    if (code === 61) return { text: '小雨', icon: '🌧️' };
    if (code === 63) return { text: '中雨', icon: '🌧️' };
    if (code === 65) return { text: '大雨', icon: '🌧️' };
    if (code === 66 || code === 67) return { text: '凍雨', icon: '🌧️' };
    if (code === 71) return { text: '小雪', icon: '🌨️' };
    if (code === 73) return { text: '中雪', icon: '🌨️' };
    if (code === 75 || code === 77) return { text: '大雪', icon: '❄️' };
    if (code === 80) return { text: '小陣雨', icon: '🌦️' };
    if (code === 81) return { text: '中陣雨', icon: '🌦️' };
    if (code === 82) return { text: '強陣雨', icon: '⛈️' };
    if (code === 85 || code === 86) return { text: '陣雪', icon: '🌨️' };
    if (code === 95) return { text: '雷雨', icon: '⛈️' };
    if (code === 96 || code === 99) return { text: '雷雨伴冰雹', icon: '⛈️' };
    return { text: '多雲', icon: '⛅' };
  }

  /* UV 指數分級（WHO 標準） */
  function uvLevel(uv) {
    if (uv == null || isNaN(uv)) return { text: '—', color: '#857B70', bg: '#F0ECE5' };
    if (uv < 3) return { text: '低', color: '#2F7F4F', bg: '#E3F1E7' };
    if (uv < 6) return { text: '中等', color: '#9A6A10', bg: '#FBF0D8' };
    if (uv < 8) return { text: '高', color: '#C0561A', bg: '#FCE6D6' };
    if (uv < 11) return { text: '很高', color: '#B03A2E', bg: '#F9DFDB' };
    return { text: '極高', color: '#6E3AA0', bg: '#EEE4F7' };
  }

  function toNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }

  /* 把 Open-Meteo 的回傳整理成 App 要用的欄位 */
  function deriveWeather(j) {
    var cur = (j && j.current) || {};
    var h = (j && j.hourly) || {};
    var d = (j && j.daily) || {};
    // 用「真實的北京現在時間」對應 hourly（每小時一筆），與測試用的 ?now 無關
    var b = new Date(Date.now() + 8 * 3600 * 1000);
    var hourKey = b.getUTCFullYear() + '-' + pad2(b.getUTCMonth() + 1) + '-' + pad2(b.getUTCDate()) + 'T' + pad2(b.getUTCHours()) + ':00';
    var idx = -1;
    if (h.time && h.time.length) {
      idx = h.time.indexOf(hourKey);
      if (idx < 0) {
        for (var i = 0; i < h.time.length; i++) { if (h.time[i] <= hourKey) idx = i; else break; }
      }
    }
    var uvNow = (idx >= 0 && h.uv_index) ? toNum(h.uv_index[idx]) : null;
    var popNow = (idx >= 0 && h.precipitation_probability) ? toNum(h.precipitation_probability[idx]) : null;
    var popNext3 = null;
    if (idx >= 0 && h.precipitation_probability && h.precipitation_probability.length) {
      var vals = h.precipitation_probability.slice(idx, idx + 4).filter(function (v) { return typeof v === 'number'; });
      if (vals.length) popNext3 = Math.max.apply(null, vals);
    }
    var uvMax = (d.uv_index_max && d.uv_index_max.length) ? toNum(d.uv_index_max[0]) : null;
    var popMax = (d.precipitation_probability_max && d.precipitation_probability_max.length) ? toNum(d.precipitation_probability_max[0]) : null;
    var tMax = (d.temperature_2m_max && d.temperature_2m_max.length) ? toNum(d.temperature_2m_max[0]) : null;
    var tMin = (d.temperature_2m_min && d.temperature_2m_min.length) ? toNum(d.temperature_2m_min[0]) : null;
    var info = wxInfo(cur.weather_code, cur.is_day);
    // 每日預報（16 日：俾每日溫馨提醒按當日天氣調整帶備提示）
    var days = {};
    if (d.time && d.time.length) {
      for (var di = 0; di < d.time.length; di++) {
        days[d.time[di]] = {
          tMax: toNum(d.temperature_2m_max ? d.temperature_2m_max[di] : null),
          tMin: toNum(d.temperature_2m_min ? d.temperature_2m_min[di] : null),
          pop: toNum(d.precipitation_probability_max ? d.precipitation_probability_max[di] : null),
          precip: toNum(d.precipitation_sum ? d.precipitation_sum[di] : null),
          uv: toNum(d.uv_index_max ? d.uv_index_max[di] : null),
          wind: toNum(d.wind_speed_10m_max ? d.wind_speed_10m_max[di] : null),
          code: (d.weather_code && d.weather_code[di] != null) ? d.weather_code[di] : null
        };
      }
    }
    // 未來 24 小時（每小時：時間、溫度、天氣代碼、降雨機率）
    var hours = [];
    if (idx >= 0 && h.time) {
      for (var k = idx; k < Math.min(idx + 24, h.time.length); k++) {
        hours.push({
          time: String(h.time[k]).slice(11, 16),
          temp: toNum(h.temperature_2m ? h.temperature_2m[k] : null),
          code: h.weather_code ? h.weather_code[k] : null,
          pop: h.precipitation_probability ? toNum(h.precipitation_probability[k]) : null,
          isDay: h.is_day ? h.is_day[k] : 1
        });
      }
    }
    return {
      hours: hours,
      days: days,
      apiTime: cur.time || '',
      temp: toNum(cur.temperature_2m),
      feels: toNum(cur.apparent_temperature),
      humidity: toNum(cur.relative_humidity_2m),
      wind: toNum(cur.wind_speed_10m),
      precip: toNum(cur.precipitation) || 0,
      rain: toNum(cur.rain) || 0,
      showers: toNum(cur.showers) || 0,
      code: cur.weather_code,
      isDay: cur.is_day,
      text: info.text,
      icon: info.icon,
      uvNow: uvNow,
      uvMax: uvMax,
      popNow: popNow,
      popNext3: popNext3,
      popMax: popMax,
      tMax: tMax,
      tMin: tMin
    };
  }

  function refreshWeatherUI() {
    var el = $('#wx-card');
    if (!el || !el.parentNode) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = renderWeatherCard();
    if (tmp.firstChild) el.parentNode.replaceChild(tmp.firstChild, el);
  }

  function fetchWeather(force) {
    var w = state.weather;
    if (w.loading) return;
    if (!force && w.data && w.data.days && (Date.now() - w.ts) < WX_TTL) return;
    if (typeof fetch !== 'function') return;
    w.loading = true;
    w.lastTry = Date.now();
    if (!w.data) { w.status = 'loading'; refreshWeatherUI(); }
    $$('#wx-card .wx-refresh').forEach(function (b) { b.classList.add('spin'); });
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) { /* ignore */ } } }, 12000);
    fetch(WX_URL, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) {
        clearTimeout(timer);
        var data = deriveWeather(j);
        if (data.temp == null) throw new Error('bad data');
        state.weather = { data: data, ts: Date.now(), status: 'ok', loading: false, error: null, cached: false, lastTry: Date.now() };
        saveJSON(WX_KEY, { ts: state.weather.ts, data: data });
        refreshWeatherUI();
        refreshReminderCards();
      })
      .catch(function (e) {
        clearTimeout(timer);
        var curW = state.weather;
        curW.loading = false;
        curW.error = String((e && e.message) || e);
        if (curW.data) { curW.status = 'ok'; curW.cached = true; }
        else { curW.status = 'error'; }
        refreshWeatherUI();
      });
  }

  // ------------------------------------------------------------------
  // 每日溫馨提醒（當日活動 tips + 當日天氣預報）
  // ------------------------------------------------------------------
  function reminderData(date) { return (window.TRIP_REMINDERS || {})[date] || []; }
  function reminderWeather(date) {
    var w = state.weather && state.weather.data;
    var d = w && w.days && w.days[date];
    if (!d || d.tMin == null || d.tMax == null) return null;
    var info = wxInfo(d.code, 1);
    return { d: d, icon: info.icon, text: info.text };
  }
  function reminderWeatherLine(date) {
    var rw = reminderWeather(date);
    if (!rw) return '北京 1 月約 -8～3°C（預報未覆蓋／離線）';
    var d = rw.d;
    var code = d.code;
    var wetCode = code != null && ((code >= 51 && code <= 67) || (code >= 71 && code <= 77) || (code >= 80 && code <= 86) || code >= 95);
    var s = rw.icon + ' ' + Math.round(d.tMin) + '～' + Math.round(d.tMax) + '°C・' + rw.text;
    if (d.pop != null && (d.pop >= 10 || wetCode)) s += '・降雨 ' + Math.round(d.pop) + '%';
    if (d.wind != null && d.wind >= 18) s += '・風 ' + Math.round(d.wind) + ' km/h';
    return s;
  }
  function reminderWeatherTip(date) {
    var rw = reminderWeather(date);
    if (!rw) return '北京 1 月嚴寒（約 -8～3°C）：羽絨、帽、手套、暖包必備。';
    var d = rw.d;
    var code = d.code;
    var snow = code != null && ((code >= 71 && code <= 77) || code === 85 || code === 86);
    var rain = code != null && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95);
    if ((d.pop != null && d.pop >= 30) || snow || rain) {
      return (snow ? '預報有雪' : '可能有雨／雪') + (d.pop != null ? '（' + Math.round(d.pop) + '%）' : '') + '：帶摺疊傘、防滑鞋，電子器材加防水袋。';
    }
    if (d.tMin <= -8) return '預報最低 ' + Math.round(d.tMin) + '°C，早晚嚴寒：暖包、厚襪、手套；手機／相機電池放內袋保溫。';
    if (d.tMin <= -4) return '預報最低 ' + Math.round(d.tMin) + '°C，早晚寒冷：羽絨、帽、手套、暖包。';
    if (d.wind != null && d.wind >= 18) return '風較大（約 ' + Math.round(d.wind) + ' km/h）：防風帽／頸巾，帽要戴穩。';
    if (d.uv != null && d.uv >= 3) return '紫外線較強（UV ' + Number(d.uv).toFixed(1) + '）：太陽眼鏡、防曬霜。';
    if (d.tMax != null && d.tMax <= 0) return '全日約 0°C 以下：羽絨＋防風外套，暖足貼。';
    return '日夜溫差大：洋蔥式穿法（保暖內衣＋中層＋羽絨），進室內可加減。';
  }
  function renderReminderCard(day) {
    if (!day) return '';
    var tips = reminderData(day.date).slice();
    tips.push(reminderWeatherTip(day.date));
    // 每日最多 4 條（3 條活動 + 1 條天氣）
    tips = tips.slice(0, 4);
    return '<div class="card day-reminder" data-reminder-date="' + esc(day.date) + '">' +
      '<div class="rm-head"><span class="rm-title"><span class="rm-ic" aria-hidden="true">💡</span>溫馨提醒</span>' +
        '<span class="rm-wx">' + esc(reminderWeatherLine(day.date)) + '</span></div>' +
      '<ul class="rm-list">' + tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '</div>';
  }
  function refreshReminderCards() {
    $$('.day-reminder[data-reminder-date]').forEach(function (el) {
      var date = el.getAttribute('data-reminder-date');
      var day = dayOfKey(date);
      if (!day || !el.parentNode) return;
      var tmp = document.createElement('div');
      tmp.innerHTML = renderReminderCard(day);
      if (tmp.firstChild) el.parentNode.replaceChild(tmp.firstChild, el);
    });
  }

  function fmtTemp1(v) { return v == null ? '—' : Number(v).toFixed(1); }

  function renderWeatherCard() {
    var omS = state.weather, cmS = state.cmawx;
    var c = cmS.data || null, o = omS.data || null;
    var head = '<div class="wx-head"><span class="wx-title">北京 · 實時天氣</span>';
    if (!c && !o) {
      var h0 = head + '<span class="wx-updated"><button type="button" class="wx-refresh" data-act="wx-refresh" aria-label="刷新天氣">↻</button></span></div>';
      if (cmS.error && omS.error) {
        return '<div class="card wx-card" id="wx-card">' + h0 +
          '<div class="wx-empty">暫時無法獲取天氣數據（可能離線或連接失敗）。<br><button type="button" class="link-btn" data-act="wx-refresh">再試一次</button></div></div>';
      }
      return '<div class="card wx-card" id="wx-card">' + h0 + '<div class="wx-empty">正在獲取北京天氣…</div></div>';
    }
    var now = beijingNow();
    var isDay = o ? o.isDay : ((now.hh >= 6 && now.hh < 18) ? 1 : 0);
    // 實況數值優先採用官方（中國氣象局 54511 北京站）；沒有才用 Open-Meteo
    var temp = (c && c.temp != null) ? c.temp : (o ? o.temp : null);
    var feels = (c && c.feels != null) ? c.feels : (o ? o.feels : null);
    var hum = (c && c.humidity != null) ? c.humidity : (o ? o.humidity : null);
    var windKmh = (c && c.windSpeed != null) ? Math.round(c.windSpeed * 3.6) : (o && o.wind != null ? Math.round(o.wind) : null);
    var windDir = (c && c.windDir) ? c.windDir : '';
    var text = (c && c.text) ? c.text : (o ? o.text : '—');
    var icon = (c && c.text) ? wxIconFromText(c.text, isDay) : (o ? o.icon : '⛅');
    var tMax = (c && c.high != null) ? c.high : (o ? o.tMax : null);
    var tMin = (c && c.low != null) ? c.low : (o ? o.tMin : null);
    var precip = (c && c.precip != null) ? c.precip : (o ? o.precip : 0);
    var raining = precip >= 0.1;
    // UV、降雨機率、24 小時預報：Open-Meteo（官方 now API 沒有這些欄位）
    var uvNow = o ? o.uvNow : null, uvMax = o ? o.uvMax : null;
    var uv = uvLevel(uvNow);
    var popTxt = o ? (o.popNext3 != null ? ('未來 3 小時 ' + Math.round(o.popNext3) + '%') : (o.popMax != null ? ('今天 ' + Math.round(o.popMax) + '%') : '—')) : '—';

    // 只有「最近一次向氣象局／Open-Meteo 抓取失敗」才標成未能更新；App 剛開時先顯示上次的官方數據係正常
    var cmaFresh = !!(c && !cmS.error);
    var stale = c ? !!(cmS.error) : !!(omS.error);
    var staleTxt = (typeof navigator !== 'undefined' && navigator.onLine === false) ? '離線緩存' : '未能更新';
    var updatedTxt = (c && c.lastUpdate) ? ('官方 ' + String(c.lastUpdate).slice(-5) + ' 更新')
      : (o && omS.ts ? (fmtClock(omS.ts).slice(0, 5) + ' 更新') : '');

    var alertHtml = '';
    if (c && c.alarms && c.alarms.length) {
      alertHtml = '<div class="wx-alert">' + c.alarms.map(function (a) {
        var ct = alarmContent(a);
        return '<div class="wx-alert-row"><b>⚠ ' + esc(alarmTitle(a)) + '</b>' + (ct ? '<span>' + esc(ct) + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    }

    var range = (tMin != null && tMax != null) ? ('今天 ' + Math.round(tMin) + '° ~ ' + Math.round(tMax) + '°') : '';
    var windTxt = (windDir ? windDir + ' ' : '') + (windKmh == null ? '—' : windKmh + ' km/h');

    // 未來 24 小時（每小時降雨機率；沒有官方實況可對照時才加顯示 Open-Meteo 的模式預報溫度，避免同卡兩個溫度打架）
    var hoursHtml = '';
    if (o && o.hours && o.hours.length) {
      var showHourTemp = !c;
      hoursHtml = '<div class="wx-hours-title">未來 24 小時<span>（每小時降雨機率' + (showHourTemp ? '、模式預報溫度' : '') + '）</span></div><div class="wx-hours">' +
        o.hours.map(function (h, i) {
          var ic = wxInfo(h.code, h.isDay);
          return '<div class="wx-hour' + (i === 0 ? ' now' : '') + '">' +
            '<span>' + (i === 0 ? '現在' : esc(h.time)) + '</span>' +
            '<em>' + ic.icon + '</em>' +
            (showHourTemp ? '<b>' + (h.temp == null ? '—' : Math.round(h.temp) + '°') + '</b>' : '') +
            '<i>' + (h.pop == null ? '–' : Math.round(h.pop) + '%') + '</i>' +
            '</div>';
        }).join('') + '</div>';
    }

    var foot = cmaFresh
      ? '實況：中國氣象局 weather.cma.cn・北京站 ' + esc(c.station || '54511') + '（每分鐘自動檢查更新）'
      : (c ? '官方數據暫時未能更新，顯示 ' + esc(String(c.lastUpdate || '').slice(-5)) + ' 的官方實況（每分鐘自動重試）'
           : '實況：Open-Meteo（官方數據暫時連不上，先用備用來源）');
    if (o) foot += '｜UV、降雨機率、24 小時預報：Open-Meteo';

    return '<div class="card wx-card" id="wx-card">' +
      head + '<span class="wx-updated">' +
        (stale ? '<em class="wx-stale">' + staleTxt + '</em>' : '') + esc(updatedTxt) +
        '<button type="button" class="wx-refresh" data-act="wx-refresh" aria-label="刷新天氣">↻</button></span></div>' +
      alertHtml +
      '<div class="wx-main">' +
        '<span class="wx-icon" aria-hidden="true">' + icon + '</span>' +
        '<span class="wx-temp">' + fmtTemp1(temp) + '<small>°C</small></span>' +
        '<span class="wx-side"><b>' + esc(text) + '</b>' + (range ? '<i>' + range + '</i>' : '') + '</span>' +
      '</div>' +
      '<div class="wx-grid">' +
        '<div class="wx-cell"><span>體感溫度</span><b>' + fmtTemp1(feels) + '°</b><i>濕度 ' + Math.round(hum == null ? 0 : hum) + '% · ' + esc(windTxt) + '</i></div>' +
        '<div class="wx-cell"><span>UV 指數</span><b>' + (uvNow == null ? '—' : uvNow.toFixed(1)) + '<em class="uv-badge" style="color:' + uv.color + ';background:' + uv.bg + '">' + uv.text + '</em></b><i>今天最高 ' + (uvMax == null ? '—' : uvMax.toFixed(1)) + '</i></div>' +
        '<div class="wx-cell"><span>降雨</span><b>' + (raining ? Number(precip).toFixed(1) + ' mm' : '無雨') + '</b><i>' + (raining ? '正在下雨' : '目前無雨') + '</i><i>' + popTxt + '</i></div>' +
      '</div>' +
      hoursHtml +
      '<div class="wx-foot">' + foot + '</div>' +
    '</div>';
  }

  // ------------------------------------------------------------------
  // 繁體／簡體 一鍵切換（右上角「簡／繁」掣；原文內容保持繁體，用 OpenCC 實時轉簡體）
  // ------------------------------------------------------------------
  var LANG_KEY = 'bjtrip.lang.v1';
  var langConv = null, langApplying = false, langObserver = null;
  function getLang() {
    try { return localStorage.getItem(LANG_KEY) === 'zh-Hans' ? 'zh-Hans' : 'zh-Hant'; } catch (e) { return 'zh-Hant'; }
  }
  function t2s(str) {
    if (!langConv || !str) return str;
    try { return langConv(str); } catch (e) { return str; }
  }
  function ensureLangConv() {
    if (langConv) return true;
    if (window.OpenCC && typeof window.OpenCC.Converter === 'function') {
      try { langConv = window.OpenCC.Converter({ from: 'hk', to: 'cn' }); } catch (e) { langConv = null; }
    }
    return !!langConv;
  }
  function convAttrs(el) {
    if (!el || el.nodeType !== 1 || !el.getAttribute) return;
    var attrs = ['title', 'placeholder', 'aria-label'];
    for (var i = 0; i < attrs.length; i++) {
      if (el.hasAttribute(attrs[i])) {
        var v = el.getAttribute(attrs[i]);
        var nv = t2s(v);
        if (nv !== v) el.setAttribute(attrs[i], nv);
      }
    }
  }
  function convSubtree(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      var p = root.parentNode;
      if (p && p.nodeType === 1 && p.closest && p.closest('[data-no-i18n]')) return;
      var nv0 = t2s(root.data);
      if (nv0 !== root.data) root.data = nv0;
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (!(root.closest && root.closest('[data-no-i18n]'))) convAttrs(root);
      var list = root.querySelectorAll ? root.querySelectorAll('[title],[placeholder],[aria-label]') : [];
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        if (el.closest && el.closest('[data-no-i18n]')) continue;
        convAttrs(el);
      }
    }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (p && p.nodeType === 1 && p.closest && p.closest('[data-no-i18n]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    for (var j = 0; j < nodes.length; j++) {
      var t = nodes[j];
      var v = t2s(t.data);
      if (v !== t.data) t.data = v;
    }
  }
  function onLangMutations(muts) {
    if (langApplying) return;
    langApplying = true;
    try {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'characterData') convSubtree(m.target);
        else if (m.type === 'childList') {
          for (var j = 0; j < m.addedNodes.length; j++) {
            var nd = m.addedNodes[j];
            if (nd.nodeType === 3 || nd.nodeType === 1) convSubtree(nd);
          }
        }
      }
    } finally { langApplying = false; }
  }
  function applyLangButton() {
    var b = $('#lang-btn');
    if (!b) return;
    var hans = getLang() === 'zh-Hans';
    b.textContent = hans ? '繁' : '簡';
    b.setAttribute('title', hans ? '切換回繁體字' : '切換成簡體字');
    b.setAttribute('aria-label', hans ? '切換回繁體字' : '切換成簡體字');
  }
  function initLang() {
    applyLangButton();
    if (getLang() === 'zh-Hans' && ensureLangConv()) {
      convSubtree($('#app'));
      if (document.title) document.title = t2s(document.title);
      if (langObserver) langObserver.disconnect();
      var appEl = $('#app');
      if (window.MutationObserver && appEl) {
        langObserver = new MutationObserver(onLangMutations);
        langObserver.observe(appEl, { childList: true, subtree: true, characterData: true });
      }
    }
  }
  function toggleLang() {
    try { localStorage.setItem(LANG_KEY, getLang() === 'zh-Hans' ? 'zh-Hant' : 'zh-Hans'); } catch (e) { /* ignore */ }
    location.reload();
  }

  // ------------------------------------------------------------------
  // 主頁頂：航班實時卡（去程 AQ1001 / 回程 CZ3178）
  // 每秒倒數「距登機時間」、登機中／已起飛等狀態；登機口可點擊手動輸入
  // ------------------------------------------------------------------
  function flightById(id) { var fl = window.TRIP_FLIGHTS || {}; return fl[id] || null; }
  function flightTimes(f) {
    var d = f.date.split('-').map(Number);
    var dp = f.depTime.split(':').map(Number), ar = f.arrTime.split(':').map(Number);
    var dep = Date.UTC(d[0], d[1] - 1, d[2], dp[0] - 8, dp[1]);
    var arr = Date.UTC(d[0], d[1] - 1, d[2], ar[0] - 8, ar[1]);
    if (arr < dep) arr += 24 * 3600 * 1000;
    return { dep: dep, arr: arr, board: dep - (f.boardingBefore || 45) * 60000, close: dep - (f.closeBefore || 20) * 60000, checkin: dep - 24 * 3600 * 1000 };
  }
  function fmtBjtHM(ms) { var d = new Date(ms + 8 * 3600 * 1000); return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()); }
  function fmtFlightDur(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var dd = Math.floor(s / 86400); s -= dd * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    if (dd > 0) return dd + ' 天 ' + h + ' 小時 ' + pad2(m) + ' 分';
    if (h > 0) return h + ' 小時 ' + pad2(m) + ' 分 ' + pad2(s) + ' 秒';
    return m + ' 分 ' + pad2(s) + ' 秒';
  }
  function defaultFlightId(nowMs) {
    var fl = window.TRIP_FLIGHTS || {};
    if (!fl.out && !fl.ret) return null;
    if (fl.out && nowMs < flightTimes(fl.out).arr + 60 * 60000) return 'out';
    return fl.ret ? 'ret' : 'out';
  }
  function flightStatus(f, nowMs) {
    var t = flightTimes(f);
    var depAp = f.dep.airport + (f.dep.terminal ? ' ' + f.dep.terminal : '');
    var arrAp = f.arr.airport + (f.arr.terminal ? ' ' + f.arr.terminal : '');
    if (nowMs < t.checkin) {
      return { phase: 'pre', badge: '未出發', main: '距登機 ' + fmtFlightDur(t.board - nowMs), sub: '起飛 ' + shortDate(f.date) + ' ' + f.depTime + '（' + depAp + '）· 登機 ' + fmtBjtHM(t.board) };
    }
    if (nowMs < t.board) {
      return { phase: 'checkin', badge: '可值機', main: '距登機 ' + fmtFlightDur(t.board - nowMs), sub: '可以辦理值機／過安檢 · ' + fmtBjtHM(t.board) + ' 開始登機（' + depAp + '）' };
    }
    if (nowMs < t.close) {
      return { phase: 'board', badge: '登機中', main: '登機中 · 還有 ' + fmtFlightDur(t.close - nowMs), sub: '登機口 ' + fmtBjtHM(t.close) + ' 關閉 · 請馬上前往登機口' };
    }
    if (nowMs < t.dep) {
      return { phase: 'closing', badge: '即將關閉', main: '登機口即將關閉 · ' + fmtFlightDur(t.dep - nowMs) + ' 後起飛', sub: '請立即前往登機口（' + depAp + '）' };
    }
    if (nowMs < t.arr) {
      return { phase: 'inflight', badge: '已起飛', main: '已起飛 · 預計 ' + f.arrTime + ' 到達', sub: '還有 ' + fmtFlightDur(t.arr - nowMs) + ' · ' + arrAp };
    }
    return { phase: 'landed', badge: '已到達', main: '已到達 ' + arrAp, sub: f.arrTime + ' 到達（' + shortDate(f.date) + '）' };
  }
  function renderFlightCard() {
    var fl = window.TRIP_FLIGHTS || {};
    var nowMs = Date.now() + nowOffset;
    if (!state.flightSel) state.flightSel = defaultFlightId(nowMs);
    var sel = state.flightSel;
    var f = flightById(sel);
    if (!f) return '';
    var t = flightTimes(f);
    var st = flightStatus(f, nowMs);
    var gate = state.flightGates[sel] || '';
    var tabs = ['out', 'ret'].filter(function (k) { return !!fl[k]; }).map(function (k) {
      return '<button type="button" class="flt-tab' + (k === sel ? ' active' : '') + '" data-act="flt-tab" data-flt="' + k + '">' + esc(fl[k].label) + ' ' + shortDate(fl[k].date) + '</button>';
    }).join('');
    var cls = 'card flt-card' + (st.phase === 'board' || st.phase === 'closing' ? ' flt-board' : (st.phase === 'inflight' ? ' flt-air' : ''));
    return '<div class="' + cls + '" id="flt-card">' +
      '<div class="flt-head"><div class="flt-tabs">' + tabs + '</div>' +
        '<span class="flt-badge"><i class="flt-dot"></i><span id="flt-badge-txt">' + esc(st.badge) + '</span></span></div>' +
      '<div class="flt-route">' +
        '<div class="flt-end"><b>' + esc(f.depTime) + '</b><span>' + esc(f.dep.airport) + (f.dep.terminal ? ' ' + esc(f.dep.terminal) : '') + '</span></div>' +
        '<div class="flt-mid"><i class="flt-plane">✈</i><em>' + esc(f.airline) + ' ' + esc(f.flightNo) + '</em><small>' + esc(f.duration) + '</small></div>' +
        '<div class="flt-end right"><b>' + esc(f.arrTime) + '</b><span>' + esc(f.arr.airport) + (f.arr.terminal ? ' ' + esc(f.arr.terminal) : '') + '</span></div>' +
      '</div>' +
      '<div class="flt-date">' + fmtDate(f.date) + ' · ' + esc(f.airline) + ' ' + esc(f.flightNo) + ' · 已出票</div>' +
      '<div class="flt-live"><div class="flt-main" id="flt-main">' + esc(st.main) + '</div><div class="flt-sub" id="flt-sub">' + esc(st.sub) + '</div></div>' +
      '<div class="flt-grid">' +
        '<button type="button" class="flt-cell flt-gate" data-act="flt-gate" data-flt="' + sel + '"><span>登機口（點擊設置）</span><b id="flt-gate">' + (gate ? esc(gate) : '未公佈') + '</b></button>' +
        '<div class="flt-cell"><span>開始登機</span><b>' + fmtBjtHM(t.board) + '</b></div>' +
        '<div class="flt-cell"><span>登機口關閉</span><b>' + fmtBjtHM(t.close) + '</b></div>' +
      '</div>' +
      '<div class="flt-foot"><span>出行人：' + esc((f.passengers || []).join('、')) + '</span>' +
        (f.airportLink ? '<a class="flt-link" href="' + esc(f.airportLink.url) + '" target="_blank" rel="noopener">' + esc(f.airportLink.label) + ' ›</a>' : '') + '</div>' +
      '</div>';
  }
  function rerenderFlightCard() {
    var card = $('#flt-card');
    if (!card) { renderToday(); return; }
    card.outerHTML = renderFlightCard();
    updateFlightLive();
  }
  function updateFlightLive() {
    var card = $('#flt-card');
    if (!card) return;
    var f = flightById(state.flightSel);
    if (!f) return;
    var nowMs = Date.now() + nowOffset;
    var st = flightStatus(f, nowMs);
    var m = $('#flt-main'), sb = $('#flt-sub'), bd = $('#flt-badge-txt');
    if (m && m.textContent !== st.main) m.textContent = st.main;
    if (sb && sb.textContent !== st.sub) sb.textContent = st.sub;
    if (bd && bd.textContent !== st.badge) bd.textContent = st.badge;
    card.classList.toggle('flt-board', st.phase === 'board' || st.phase === 'closing');
    card.classList.toggle('flt-air', st.phase === 'inflight');
  }
  function editFlightGate(id) {
    var f = flightById(id);
    if (!f) return;
    var cur = state.flightGates[id] || '';
    var v = window.prompt('請輸入 ' + f.flightNo + '（' + f.label + ' ' + shortDate(f.date) + '）的登機口，例如 B12、104。\n留空後點確定 = 清除。', cur);
    if (v === null) return;
    v = String(v).trim().slice(0, 12);
    if (v) state.flightGates[id] = v; else delete state.flightGates[id];
    saveJSON('bjtrip.flightgates.v1', state.flightGates);
    rerenderFlightCard();
    showToast(v ? '已更新 ' + f.flightNo + ' 登機口：' + v : '已清除 ' + f.flightNo + ' 登機口', 1800);
  }

  // ------------------------------------------------------------------
  // 要帶的行李：第一頁按鈕 + 底部清單面板（勾選存在 localStorage）
  // ------------------------------------------------------------------
  var LUG_KEYS = { self: 'bjtrip.luggage.v1', friend: 'bjtrip.luggagefriends.v1' };
  var bagCloseTimer = null;
  function bagWhich(which) { return which === 'friend' ? 'friend' : 'self'; }
  function bagState(which) { return bagWhich(which) === 'friend' ? state.luggageFriend : state.luggage; }
  function bagListData(which) {
    which = bagWhich(which);
    var d = window.TRIP_LUGGAGE || {};
    if (which === 'friend') {
      var f = d.friend || {};
      return {
        which: 'friend',
        entryTitle: f.entryTitle || '美女行李清單',
        kicker: f.kicker || '兩位美女各自準備',
        title: f.title || '美女行李清單',
        note: f.note || '',
        categories: f.categories || [],
        cls: ' friend',
        icon: '👩'
      };
    }
    return {
      which: 'self',
      entryTitle: '要帶的行李',
      kicker: '出發前收拾行李',
      title: '要帶的行李',
      note: '',
      categories: d.categories || [],
      cls: '',
      icon: '🧳'
    };
  }
  function luggageStats(which) {
    which = bagWhich(which);
    var st = bagState(which), total = 0, done = 0;
    bagListData(which).categories.forEach(function (c) {
      (c.items || []).forEach(function (it) { total++; if (st[it.id]) done++; });
    });
    return { total: total, done: done };
  }
  function renderLuggageButton(which) {
    which = bagWhich(which);
    var data = bagListData(which);
    var s = luggageStats(which);
    if (!s.total) return '';
    var allDone = s.done >= s.total;
    return '<button type="button" class="luggage-entry' + data.cls + (allDone ? ' done' : '') + '" id="luggage-entry-' + which + '" data-act="bag-open" data-bag-list="' + which + '" aria-label="打開' + esc(data.title) + '">' +
      '<span class="luggage-ic" aria-hidden="true">' + data.icon + '</span>' +
      '<span class="luggage-txt"><b>' + esc(data.entryTitle) + '</b><small>' + (allDone ? '全部 ' + s.total + ' 項已準備 ✓' : '已準備 ' + s.done + '／' + s.total + ' 項・點擊查看清單') + '</small></span>' +
      '<span class="luggage-count">' + s.done + '<small>/' + s.total + '</small></span>' +
      '<span class="luggage-arrow" aria-hidden="true">›</span>' +
      '</button>';
  }
  function refreshLuggageButton(which) {
    which = bagWhich(which);
    var b = $('#luggage-entry-' + which);
    if (b) b.outerHTML = renderLuggageButton(which);
  }
  function renderBagSheet(which) {
    which = bagWhich(which);
    var data = bagListData(which), st = bagState(which);
    var s = luggageStats(which);
    var pct = s.total ? Math.round(s.done / s.total * 100) : 0;
    var cats = data.categories.map(function (cat, idx) {
      var items = cat.items || [];
      var cdone = items.filter(function (it) { return !!st[it.id]; }).length;
      var rows = items.map(function (it) {
        var on = !!st[it.id];
        return '<button type="button" class="bag-item' + (on ? ' on' : '') + '" data-act="bag-toggle" data-bag-list="' + which + '" data-bag="' + esc(it.id) + '" role="checkbox" aria-checked="' + (on ? 'true' : 'false') + '">' +
          '<span class="bag-check" aria-hidden="true">' + (on ? '✓' : '') + '</span>' +
          '<span class="bag-text">' + esc(it.text) + '</span></button>';
      }).join('');
      return '<section class="bag-cat">' +
        '<div class="bag-cat-head"><span class="bag-cat-no">' + (idx + 1) + '</span><h3 class="bag-cat-title">' + esc(cat.title) + '</h3>' +
          '<span class="bag-cat-count" data-bag-cat="' + esc(cat.id) + '">' + cdone + '/' + items.length + '</span></div>' +
        '<div class="bag-items">' + rows + '</div></section>';
    }).join('');
    $('#bag-body').innerHTML =
      '<div class="bag-top' + data.cls + '">' +
        '<div class="bag-head"><div><div class="bag-kicker">' + esc(data.kicker) + '</div><h2 class="bag-title">' + esc(data.title) + '</h2></div>' +
          '<button type="button" class="sheet-x" data-bag-close="1" aria-label="關閉">✕</button></div>' +
        (data.note ? '<div class="bag-friend-note">' + esc(data.note) + '</div>' : '') +
        '<div class="bag-summary"><div class="bag-sum-bar"><i id="bag-sum-fill" style="width:' + pct + '%"></i></div>' +
          '<div class="bag-sum-row"><span id="bag-sum-text">已準備 ' + s.done + '／' + s.total + ' 項</span>' +
            '<button type="button" class="bag-reset" data-act="bag-reset" data-bag-list="' + which + '">全部取消</button></div></div>' +
      '</div>' +
      '<div class="bag-list">' + cats + '</div>' +
      '<div class="bag-foot">點一下項目即可勾選／取消；進度會自動保存在這台手機，離線也看得到。</div>';
  }
  function openBagSheet(which) {
    which = bagWhich(which);
    state.bagList = which;
    renderBagSheet(which);
    var wrap = $('#bag-wrap');
    if (!wrap) return;
    var panel = $('#bag-sheet');
    if (panel) {
      panel.classList.toggle('bag-friend', which === 'friend');
      panel.setAttribute('aria-label', bagListData(which).title);
    }
    clearTimeout(bagCloseTimer);
    wrap.classList.remove('sheet-hidden');
    wrap.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { wrap.classList.add('sheet-open'); });
    });
    if (panel) panel.scrollTop = 0;
  }
  function closeBagSheet() {
    var wrap = $('#bag-wrap');
    if (!wrap || wrap.classList.contains('sheet-hidden')) return;
    wrap.classList.remove('sheet-open');
    wrap.setAttribute('aria-hidden', 'true');
    clearTimeout(bagCloseTimer);
    bagCloseTimer = setTimeout(function () { wrap.classList.add('sheet-hidden'); }, 300);
  }
  function toggleBagItem(which, id) {
    which = bagWhich(which);
    if (!id) return;
    var st = bagState(which);
    var on = !st[id];
    if (on) st[id] = true; else delete st[id];
    saveJSON(LUG_KEYS[which], st);
    var btn = $('#bag-body [data-bag="' + id + '"]');
    if (btn) {
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
      var chk = btn.querySelector('.bag-check');
      if (chk) chk.textContent = on ? '✓' : '';
    }
    var cat = null;
    bagListData(which).categories.forEach(function (c) {
      (c.items || []).forEach(function (it) { if (it.id === id) cat = c; });
    });
    var s = luggageStats(which);
    var pct = s.total ? Math.round(s.done / s.total * 100) : 0;
    var fill = $('#bag-sum-fill');
    if (fill) fill.style.width = pct + '%';
    var txt = $('#bag-sum-text');
    if (txt) txt.textContent = '已準備 ' + s.done + '／' + s.total + ' 項';
    if (cat) {
      var cc = document.querySelector('#bag-body [data-bag-cat="' + cat.id + '"]');
      if (cc) {
        var n = (cat.items || []).filter(function (it) { return !!st[it.id]; }).length;
        cc.textContent = n + '/' + (cat.items || []).length;
      }
    }
    refreshLuggageButton(which);
  }
  function resetBag(which) {
    which = bagWhich(which);
    var s = luggageStats(which);
    if (!s.done) { showToast('目前沒有已勾選的項目', 1500); return; }
    if (!window.confirm('要清除全部行李勾選嗎？')) return;
    if (which === 'friend') state.luggageFriend = {}; else state.luggage = {};
    saveJSON(LUG_KEYS[which], bagState(which));
    renderBagSheet(which);
    refreshLuggageButton(which);
    showToast('已清除全部行李勾選', 1600);
  }

  // ------------------------------------------------------------------
  // 啟動
  // ------------------------------------------------------------------
  function init() {
    if (qs.get('day') && dayOfKey(qs.get('day'))) state.planDay = qs.get('day');
    // 只讀模式：由分享鏈接 #view=... 加載花費快照（並存在這台手機，添加到主屏幕後再開也看到同一份）
    if (state.viewMode !== 'owner') {
      var hp = parseHashParams();
      var snap = hp.view ? decodeExpensesPayload(hp.view) : null;
      if (snap) {
        try { localStorage.setItem(VIEWSNAP_KEY, JSON.stringify({ ts: snap.ts, expenses: snap.expenses })); } catch (e) { /* ignore */ }
      } else {
        var cachedSnap = loadJSON(VIEWSNAP_KEY, null);
        if (cachedSnap && cachedSnap.expenses) snap = { ts: cachedSnap.ts || 0, expenses: cachedSnap.expenses };
      }
      if (snap) {
        state.expenses = normalizeExpenses(snap.expenses);
        state.viewSnapshot = { ts: snap.ts || 0 };
      }
    }
    state.phaseSig = '';
    tick();               // 時鐘 + 首次渲染 今日／行程
    setTimeout(updateOfflineCard, 800);
    switchTab(qs.get('tab') || 'today');
    var langBtn = $('#lang-btn');
    if (langBtn) langBtn.addEventListener('click', toggleLang);
    initLang();
    // 已經授權過定位就自動開始
    if (mockPos) {
      startGeo();
    } else {
      try {
        if (navigator.permissions && navigator.permissions.query) {
          navigator.permissions.query({ name: 'geolocation' }).then(function (p) {
            if (p.state === 'granted') startGeo();
          }).catch(function () { /* ignore */ });
        }
      } catch (e) { /* ignore */ }
    }
    setInterval(tick, 1000);

    // 天氣：加載時先顯示緩存，並馬上向氣象局檢查有沒有更新；之後每分鐘檢查（前景時），回到前景／重新連接也馬上檢查
    fetchCma(true);
    fetchWeather(false);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { fetchCma(false); fetchWeather(false); }
    });
    window.addEventListener('online', function () { fetchCma(true); fetchWeather(true); });

    // 除錯用：?selftest=1 會在 console 印出座標換算與行程檢查
    if (qs.get('selftest')) selfTest();
  }

  // 除錯／自動測試用（不影響功能）
  window.__bjtrip = {
    amapUrls: amapUrls, wgs2gcj: wgs2gcj, state: state,
    fetchWeather: fetchWeather, deriveWeather: deriveWeather, wxInfo: wxInfo, uvLevel: uvLevel,
    refreshWeatherUI: refreshWeatherUI, refreshGeoUI: refreshGeoUI, renderToday: renderToday, renderPlan: renderPlan,
    settlement: settlement, splitCents: splitCents, SPLITS: SPLITS,
    fetchCma: fetchCma, deriveCma: deriveCma, wxIconFromText: wxIconFromText, alarmTitle: alarmTitle,
    encodeExpensesPayload: encodeExpensesPayload, decodeExpensesPayload: decodeExpensesPayload,
    buildViewLink: buildViewLink, enterOwnerMode: enterOwnerMode, isOwner: isOwner,
    poiLinks: poiLinks, openNearSheet: openNearSheet, nearInfoFor: nearInfoFor, amapNearUrl: amapNearUrl,
    buildOfflineTileList: buildOfflineTileList, preloadOfflineMap: preloadOfflineMap, updateOfflineCard: updateOfflineCard,
    t2s: t2s, getLang: getLang,
    flightTimes: flightTimes, flightStatus: flightStatus, renderFlightCard: renderFlightCard
  };

  function selfTest() {
    try {
      var out = [];
      var all = [];
      DAYS.forEach(function (d) { all = all.concat(d.items); });
      all.forEach(function (it) {
        if (it.poi && !POIS[it.poi]) out.push('MISSING poi ' + it.poi + ' in ' + it.id);
        (it.via || []).forEach(function (v) { if (!POIS[v]) out.push('MISSING via poi ' + v + ' in ' + it.id); });
        if (!it.title) out.push('MISSING title ' + it.id);
        if (!it.time) out.push('MISSING time ' + it.id);
      });
      Object.keys(POIS).forEach(function (id) {
        var p = POIS[id];
        if (!(Math.abs(p.lat - 39.9) < 1.2 && Math.abs(p.lng - 116.4) < 0.9)) out.push('OUT OF BEIJING ' + id + ' ' + p.lat + ',' + p.lng);
      });
      out.push('days=' + DAYS.length + ' items=' + all.length + ' pois=' + Object.keys(POIS).length);
      var g = wgs2gcj(39.912, 116.3912);
      out.push('gcj(午門)=' + g[0].toFixed(5) + ',' + g[1].toFixed(5) + ' (expect ~39.91340,116.39744)');
      console.log('[selftest] ' + out.join(' | '));
    } catch (e) { console.log('[selftest] error ' + e); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // Service Worker（離線 + 更新）
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function (e) { console.warn('SW 註冊失敗', e); });
    });
  }
})();
