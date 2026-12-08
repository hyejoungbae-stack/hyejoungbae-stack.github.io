/* 쩡쩡빌리지 ─ 숲속 힐링 마을 미니앱 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  /* ─────────── 상수 ─────────── */
  var GRID_SIZE = 7, TILE_N = GRID_SIZE * GRID_SIZE;
  var BRIDGE_COL = (GRID_SIZE - 1) / 2;
  var STORE = {
    tiles: 'jv.tiles',
    res: 'jv.res',
    quest: 'jv.quest',
    stats: 'jv.stats',
    pref: 'jv.pref',
    seen: 'jv.seen',
    tidytip: 'jv.tidytip'
  };

  var CROPS = {
    straw:   { name: '딸기',     emoji: '🍓', ms: 5000,  cost: 3,  gold: 8,  berry: 0, xp: 2 },
    basil:   { name: '바질',     emoji: '🌿', ms: 8000,  cost: 4,  gold: 12, berry: 0, xp: 3 },
    blue:    { name: '블루베리', emoji: '🫐', ms: 12000, cost: 6,  gold: 18, berry: 1, xp: 4 },
    corn:    { name: '옥수수',   emoji: '🌽', ms: 18000, cost: 9,  gold: 26, berry: 0, xp: 7 },
    pumpkin: { name: '호박',     emoji: '🎃', ms: 25000, cost: 12, gold: 34, berry: 0, xp: 9 },
    tomato:  { name: '토마토',   emoji: '🍅', ms: 32000, cost: 15, gold: 43, berry: 1, xp: 11 },
    violet:  { name: '보라꽃',   emoji: '💜', ms: 40000, cost: 20, gold: 55, berry: 2, xp: 14 }
  };

  var BUILDS = {
    house:  { name: '버섯 집',    emoji: '🍄', gold: 60,  berry: 1, note: '주민 +2명 · 마을이 북적여요' },
    bakery: { name: '숲속 빵집',  emoji: '🥐', gold: 90,  berry: 2, note: '35초마다 빵이 구워져요' },
    lab:    { name: '물약 공방',  emoji: '🧪', gold: 120, berry: 3, note: '45초마다 반짝 물약' },
    flower: { name: '꽃밭',       emoji: '🌸', gold: 22,  berry: 0, note: '행복도 +4 · 수확 보너스' },
    bench:  { name: '나무벤치',   emoji: '🪵', gold: 28,  berry: 0, note: '행복도 +5 · 수확 보너스' },
    deco:   { name: '꾸미기 버섯', emoji: '🍄', gold: 14, berry: 0, note: '행복도 +2 · 수확 보너스' },
    plot:   { name: '새 밭',      emoji: '🌱', gold: 8,   berry: 0, note: '작물을 심을 수 있어요' }
  };
  var BUILD_ORDER = ['plot', 'house', 'bakery', 'lab', 'flower', 'bench', 'deco'];

  var BAKE_MS = 35000, BAKE_MAX = 3, POTION_MS = 45000, POTION_MAX = 2, POTION_BAG = 9;

  var QUESTS = [
    { ico: '🫐', text: '밭에 블루베리 심기',   metric: 'blue',      goal: 1,  gold: 15, berry: 1 },
    { ico: '🍄', text: '버섯 집 1채 더 짓기',   metric: 'house',     goal: 1,  gold: 20, berry: 2 },
    { ico: '🥐', text: '숲속 빵집 짓기',        metric: 'bakery',    goal: 1,  gold: 30, berry: 2 },
    { ico: '🍞', text: '구운 빵 3개 모으기',    metric: 'bread',     goal: 3,  gold: 25, berry: 1 },
    { ico: '🧪', text: '물약 공방 짓기',        metric: 'lab',       goal: 1,  gold: 45, berry: 3 },
    { ico: '🌸', text: '꽃밭 2곳 만들기',       metric: 'flower',    goal: 2,  gold: 30, berry: 2 },
    { ico: '👥', text: '주민 6명 모으기',       metric: 'residents', goal: 6,  gold: 55, berry: 3 },
    { ico: '🌾', text: '작물 10번 수확하기',    metric: 'harvest',   goal: 10, gold: 60, berry: 3 }
  ];

  var REPEAT = [
    { ico: '🌾', text: '작물 5번 수확하기',      metric: 'harvest',    goal: 5, gold: 40, berry: 1 },
    { ico: '🍞', text: '구운 빵 3개 모으기',     metric: 'bread',      goal: 3, gold: 30, berry: 1 },
    { ico: '🧪', text: '반짝 물약 2개 만들기',   metric: 'potionsMade', goal: 2, gold: 35, berry: 1 },
    { ico: '🍄', text: '버섯 집 1채 더 짓기',    metric: 'house',      goal: 1, gold: 35, berry: 2 },
    { ico: '🌸', text: '꽃밭 1곳 더 만들기',     metric: 'flower',     goal: 1, gold: 25, berry: 1 }
  ];

  var BUBBLES = [
    '오늘도 화이팅!', '딸기 다 익었나?', '쩡쩡빌리지 최고~', '냠냠, 빵 냄새~',
    '물약이 반짝반짝!', '나무 그늘 시원해~', '꽃이 피었어!', '빨리 자라라~',
    '여기 숨바꼭질 하자!', '보라베리 하나 먹어도 돼?', '마을이 점점 예뻐져~', '물소리 졸졸~'
  ];

  var HAT = [
    ['#f4837d', '#7aa7d9'], ['#b48ce0', '#eda86a'], ['#8fc9e8', '#c9a4e8'],
    ['#f0b04a', '#8ecb7a'], ['#ef8fb5', '#7fc9c0'], ['#9ad06a', '#e88f8f']
  ];

  /* ─────────── 상태 ─────────── */
  var S = null;
  var els = [];
  var clearing = false, placing = null, movingFrom = null, selected = null;
  var migrated = false;

  function defaults() {
    var tiles = [], i;
    for (i = 0; i < TILE_N; i++) tiles.push({ t: 'grass' });
    var put = function (r, c, tile) { tiles[r * GRID_SIZE + c] = tile; };

    // 위쪽 중앙에 버섯 집 한 채, 양옆에 빈 밭 두 칸
    put(0, 2, { t: 'plot' });
    put(0, 3, { t: 'house', col: 0 });
    put(0, 4, { t: 'plot' });
    // 꽃밭과 나무 몇 그루
    put(1, 1, { t: 'flower' });
    put(1, 5, { t: 'tree' });
    put(2, 3, { t: 'flower' });
    // 맨 아랫줄은 시냇물, 가운데는 나무 다리
    for (i = 0; i < GRID_SIZE; i++) {
      put(GRID_SIZE - 1, i, { t: i === BRIDGE_COL ? 'bridge' : 'water' });
    }

    return {
      tiles: tiles,
      gold: 60, berry: 3, xp: 0, lv: 1, potions: 0,
      quest: { idx: 0, base: 0 },
      stats: { harvest: 0, bread: 0, planted: 0, bluePlanted: 0, built: 0, potionsMade: 0, cleared: 0 },
      muted: false
    };
  }

  /* 4×4(16칸)·5×5(25칸) 시절에 저장된 마을을 7×7(49칸)로 넓혀요.
     왼쪽 위(행 0~3, 열 0~4)의 건물·작물·꽃밭·나무는 그대로 옮기고,
     새로 열린 오른쪽 두 열과 아래쪽 두 줄은 빈 풀밭으로 둬요.
     시냇물·나무 다리는 새 맨 아랫줄(행 6)로 옮겨 마을 아래를 흐르게 해요. */
  function migrateTiles(old, oldSize) {
    var out = [], i, r, c, t;
    for (i = 0; i < TILE_N; i++) out.push({ t: 'grass' });
    var rows = Math.min(4, oldSize), cols = Math.min(5, oldSize);
    for (r = 0; r < rows; r++) {
      for (c = 0; c < cols; c++) {
        t = old[r * oldSize + c];
        if (!t || typeof t.t !== 'string') t = { t: 'grass' };
        if (t.t === 'water' || t.t === 'bridge') t = { t: 'grass' };
        out[r * GRID_SIZE + c] = t;
      }
    }
    for (c = 0; c < GRID_SIZE; c++) {
      out[(GRID_SIZE - 1) * GRID_SIZE + c] = { t: c === BRIDGE_COL ? 'bridge' : 'water' };
    }
    return out;
  }

  function load() {
    var d = defaults();
    try {
      var t = JSON.parse(localStorage.getItem(STORE.tiles) || 'null');
      if (Array.isArray(t)) {
        if (t.length === TILE_N) d.tiles = t;
        else if (t.length === 16 || t.length === 25) {
          d.tiles = migrateTiles(t, Math.round(Math.sqrt(t.length)));
          migrated = true;
        }
      }
      var r = JSON.parse(localStorage.getItem(STORE.res) || 'null');
      if (r && typeof r === 'object') {
        if (typeof r.g === 'number') d.gold = r.g;
        if (typeof r.b === 'number') d.berry = r.b;
        if (typeof r.x === 'number') d.xp = r.x;
        if (typeof r.l === 'number') d.lv = r.l;
        if (typeof r.p === 'number') d.potions = r.p;
      }
      var q = JSON.parse(localStorage.getItem(STORE.quest) || 'null');
      if (q && typeof q.idx === 'number') d.quest = { idx: q.idx, base: q.base || 0 };
      var st = JSON.parse(localStorage.getItem(STORE.stats) || 'null');
      if (st && typeof st === 'object') {
        for (var k in d.stats) if (typeof st[k] === 'number') d.stats[k] = st[k];
      }
      var p = JSON.parse(localStorage.getItem(STORE.pref) || 'null');
      if (p && typeof p.muted === 'boolean') d.muted = p.muted;
    } catch (e) { /* 저장값이 깨져도 처음 마을로 시작 */ }
    return d;
  }

  function save() {
    try {
      localStorage.setItem(STORE.tiles, JSON.stringify(S.tiles));
      localStorage.setItem(STORE.res, JSON.stringify({ g: S.gold, b: S.berry, x: S.xp, l: S.lv, p: S.potions }));
      localStorage.setItem(STORE.quest, JSON.stringify(S.quest));
      localStorage.setItem(STORE.stats, JSON.stringify(S.stats));
      localStorage.setItem(STORE.pref, JSON.stringify({ muted: S.muted }));
    } catch (e) { /* 저장 공간이 없으면 조용히 넘어감 */ }
  }

  /* ─────────── 계산 ─────────── */
  function countType(type) {
    var n = 0;
    for (var i = 0; i < S.tiles.length; i++) if (S.tiles[i].t === type) n++;
    return n;
  }
  function residents() { return 1 + 2 * countType('house'); }
  function happiness() { return countType('flower') * 4 + countType('bench') * 5 + countType('deco') * 2; }
  function bonus() { return Math.min(0.5, happiness() / 100); }
  function needXp(lv) { return 30 + (lv - 1) * 20; }
  function stageOf(t) {
    var p = (Date.now() - (t.at || Date.now())) / CROPS[t.c].ms;
    return p >= 1 ? 2 : p >= 0.45 ? 1 : 0;
  }
  function bakeReady(t) {
    return Math.max(0, Math.min(BAKE_MAX, Math.floor((Date.now() - (t.at || Date.now())) / BAKE_MS)));
  }
  function potionReady(t) {
    return Math.max(0, Math.min(POTION_MAX, Math.floor((Date.now() - (t.at || Date.now())) / POTION_MS)));
  }

  function metricValue(m) {
    switch (m) {
      case 'blue': return S.stats.bluePlanted;
      case 'house': return Math.max(0, countType('house') - 1);
      case 'bakery': return countType('bakery');
      case 'lab': return countType('lab');
      case 'flower': return countType('flower');
      case 'bread': return S.stats.bread;
      case 'harvest': return S.stats.harvest;
      case 'potionsMade': return S.stats.potionsMade;
      case 'residents': return residents();
      default: return 0;
    }
  }
  function questDef(idx) {
    if (idx < QUESTS.length) return QUESTS[idx];
    return REPEAT[(idx - QUESTS.length) % REPEAT.length];
  }

  /* ─────────── 그림 (인라인 SVG) ─────────── */
  function artGrass() {
    return '<svg viewBox="0 0 100 100">' +
      '<g fill="#8cc96c" opacity=".85">' +
      '<path d="M24 86c1.2-8 2.6-9.4 4-9.4s2.8 1.4 4 9.4z"/>' +
      '<path d="M72 78c1-6.4 2.2-7.6 3.4-7.6s2.4 1.2 3.4 7.6z"/>' +
      '<path d="M46 92c.8-5 1.8-6 2.8-6s2 1 2.8 6z"/>' +
      '</g>' +
      '<circle cx="60" cy="88" r="2" fill="#a8db88"/>' +
      '<ellipse cx="32" cy="72" rx="7" ry="2.6" fill="#cfeab6" opacity=".85"/>' +
      '<ellipse cx="74" cy="93" rx="5" ry="2" fill="#cfeab6" opacity=".7"/>' +
      '</svg>';
  }

  function soilBed() {
    return '<rect x="8" y="26" width="84" height="66" rx="13" fill="url(#gSoil)"/>' +
      '<rect x="9" y="27" width="82" height="64" rx="12" fill="none" stroke="#7a4f2f" stroke-width="2" opacity=".22"/>' +
      '<g stroke="#6f4626" stroke-width="3.2" stroke-linecap="round" opacity=".3">' +
      '<path d="M18 44h64"/><path d="M18 58h64"/><path d="M18 72h64"/></g>';
  }

  function artPlot() {
    return '<svg viewBox="0 0 100 100">' + soilBed() +
      '<g fill="#6aa84f" opacity=".92">' +
      '<path d="M32 66c2-5 3.6-5.6 5-5.6s3 1.6 4 5.6z"/><path d="M58 66c2-5 3.6-5.6 5-5.6s3 1.6 4 5.6z"/></g>' +
      '<g fill="#cfeab6" opacity=".5"><ellipse cx="30" cy="78" rx="6" ry="2.2"/><ellipse cx="64" cy="80" rx="5" ry="1.8"/></g>' +
      '</svg>';
  }

  function strawberry(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<path d="M0 6c0-5.4 4.4-8 8-8s8 2.6 8 8c0 6.4-3.8 11-8 11S0 12.4 0 6z" fill="#ee5c5c"/>' +
      '<path d="M1 4c2-3 5-4 7-4s5 1 7 4c-3-1-5-1.4-7-1.4S4 3 1 4z" fill="#5faa4a"/>' +
      '<g fill="#ffe9b8"><circle cx="4" cy="7" r="1"/><circle cx="8" cy="4.6" r="1"/><circle cx="12" cy="7" r="1"/>' +
      '<circle cx="6" cy="11" r="1"/><circle cx="10" cy="11" r="1"/></g></g>';
  }
  function blueberries(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<circle cx="0" cy="0" r="5.2" fill="#6f62c9"/><circle cx="-1.7" cy="-1.7" r="1.5" fill="#cfc8f4" opacity=".85"/>' +
      '<circle cx="9" cy="3.4" r="5.2" fill="#7d6fd6"/><circle cx="7.3" cy="1.7" r="1.5" fill="#cfc8f4" opacity=".85"/>' +
      '<circle cx="4.4" cy="-5.6" r="4.6" fill="#8a7de0"/>' +
      '</g>';
  }
  function pumpkin(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<ellipse cx="0" cy="0" rx="9" ry="8" fill="#ef9a3d"/>' +
      '<ellipse cx="-2.6" cy="0" rx="4.6" ry="7.4" fill="#f7b158" opacity=".8"/>' +
      '<ellipse cx="3" cy="0" rx="4.4" ry="7.2" fill="#f7b158" opacity=".8"/>' +
      '<path d="M-3 -7h6v3h-6z" fill="#6f9b4a"/>' +
      '</g>';
  }
  function violet(x, y, s) {
    var petals = '';
    for (var i = 0; i < 5; i++) {
      var a = -90 + i * 72;
      petals += '<ellipse cx="0" cy="-6.4" rx="4.4" ry="6" fill="#b28ae6" transform="rotate(' + a + ')"/>';
    }
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + petals +
      '<circle cx="0" cy="0" r="3.4" fill="#ffe07a"/></g>';
  }

  /* 옥수수 · 바질 · 토마토 */
  function cornEar(x, y, s, rot, ripe) {
    var kern = '';
    for (var r = 0; r < 5; r++) {
      for (var c = 0; c < 3; c++) {
        var kx = -3.6 + c * 3.6 + (r % 2 ? 0.9 : -0.9);
        var ky = -8 + r * 3.6;
        kern += '<circle cx="' + kx.toFixed(1) + '" cy="' + ky.toFixed(1) + '" r="1.5" fill="' +
          (ripe ? '#ffe27a' : '#f0dc9a') + '"/>';
      }
    }
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + s + ')">' +
      '<path d="M0 -13c6.6 0 9.6 5.6 9.6 13.6 0 6.2-4 12.4-9.6 12.4s-9.6-6.2-9.6-12.4C-9.6-7.4-6.6-13 0-13z" fill="' +
      (ripe ? '#f5c02f' : '#dbc76e') + '" stroke="' + (ripe ? '#d99f18' : '#c3ae59') + '" stroke-width="1.2"/>' +
      kern +
      '<path d="M-9.4 2C-15 1-18-4.6-16.4-9.6c4.2 1.4 7.4 4.8 8.6 9.2z" fill="#6fae4e"/>' +
      '<path d="M9.4 2C15 1 18-4.6 16.4-9.6c-4.2 1.4-7.4 4.8-8.6 9.2z" fill="#5f9f45"/>' +
      '</g>';
  }

  function cornPlant(full) {
    var out = '<path d="M50 86V30" stroke="#5f9b4a" stroke-width="3.8" stroke-linecap="round"/>' +
      '<path d="M50 76c-11-1-18-6-20-14 11 0 18 5 20 12z" fill="#7dc25f"/>' +
      '<path d="M50 76c11-1 18-6 20-14-11 0-18 5-20 12z" fill="#63ae4c"/>' +
      '<path d="M50 58c-9-1-15-5-17-12 9 1 15 5 17 10z" fill="#8ed46a"/>' +
      '<path d="M50 58c9-1 15-5 17-12-9 1-15 5-17 10z" fill="#74bb56"/>' +
      '<path d="M50 42c-7-1-11-4-13-9 7 1 11 4 13 7z" fill="#8ed46a"/>' +
      '<path d="M50 30c-1-5 .4-9 2.4-11M50 30c1.6-4.4 4-7 7-8M50 30c-2-4.6-4.6-7.4-7.6-8" stroke="#e3c878" stroke-width="1.8" stroke-linecap="round" fill="none"/>';
    out += full
      ? cornEar(41, 63, 1.05, -10, true) + cornEar(60, 46, .92, 12, true)
      : cornEar(43, 66, .82, -8, false) + cornEar(59, 50, .7, 10, false);
    return out;
  }

  function basilLeaf(x, y, s, rot, dark) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + s + ')">' +
      '<path d="M0 0C-1-8 3-14 10-14 11-6 7 0 0 0z" fill="' + (dark ? '#4f9e40' : '#66b74d') + '"/>' +
      '<path d="M1.2-1.6 8.4-11.6" stroke="#a6dc84" stroke-width="1.2" stroke-linecap="round" opacity=".85"/>' +
      '</g>';
  }

  function basilPlant(full) {
    var s = full ? 1 : .8;
    var out = '<path d="M50 86V52" stroke="#5f9b4a" stroke-width="3.2" stroke-linecap="round"/>' +
      basilLeaf(50, 78, .95 * s, -18, true) + basilLeaf(50, 78, .95 * s, 198, false) +
      basilLeaf(50, 64, 1.05 * s, -158, false) + basilLeaf(50, 64, 1.05 * s, 22, true) +
      basilLeaf(50, 52, .92 * s, -122, true) + basilLeaf(50, 52, .92 * s, 58, false) +
      '<ellipse cx="46" cy="43" rx="6.4" ry="4.4" fill="#74c25a" transform="rotate(-20 46 43)"/>' +
      '<ellipse cx="55" cy="41" rx="5.6" ry="4" fill="#5fae4c" transform="rotate(18 55 41)"/>';
    if (full) {
      out += '<path d="M50 38v-9" stroke="#6aa84f" stroke-width="2" stroke-linecap="round"/>' +
        '<g fill="#fffdf2"><circle cx="47" cy="27" r="2.4"/><circle cx="53.4" cy="26" r="2.1"/><circle cx="50" cy="31" r="2.6"/></g>';
    }
    return out;
  }

  function tomatoFruit(x, y, s, ripe) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<circle cx="0" cy="0" r="6.6" fill="' + (ripe ? '#e4574c' : '#e8a95f') + '"/>' +
      '<path d="M-3.6-2.4a4.2 4.2 0 0 1 2.6-3" stroke="#fff" stroke-width="1.6" fill="none" opacity=".55" stroke-linecap="round"/>' +
      '<path d="M0-7.2-4.6-4.8 0-2.4 4.6-4.8z" fill="#5faa4a"/>' +
      '</g>';
  }

  function tomatoPlant(full) {
    var out = '<path d="M50 86V48" stroke="#5f9b4a" stroke-width="3.8" stroke-linecap="round"/>' +
      '<path d="M50 74c-10-1-16-6-18-13 10 0 16 5 18 11z" fill="#7dc25f"/>' +
      '<path d="M50 74c10-1 16-6 18-13-10 0-16 5-18 11z" fill="#63ae4c"/>' +
      '<path d="M50 58c-8-1-12-5-14-10 8 1 12 4 14 8z" fill="#8ed46a"/>' +
      '<path d="M50 46c0-6 3-10 8-12" stroke="#5f9b4a" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
    out += full
      ? tomatoFruit(38, 63, 1.1, true) + tomatoFruit(61, 55, 1.0, true) + tomatoFruit(50, 40, .92, true)
      : tomatoFruit(39, 67, .8, false) + tomatoFruit(61, 59, .7, false);
    return out;
  }

  function artCrop(kind, st) {
    var soil = soilBed();
    var base = '<ellipse cx="50" cy="84" rx="24" ry="6" fill="#a8763f" opacity=".4"/>';

    if (st === 0) {
      return '<svg viewBox="0 0 100 100">' + soil +
        '<path d="M50 84V66" stroke="#6aa84f" stroke-width="3.4" stroke-linecap="round"/>' +
        '<path d="M50 72c-8-1-12-5-12-9 7-1 11 2 12 6z" fill="#8ed46a"/>' +
        '<path d="M50 72c8-1 12-5 12-9-7-1-11 2-12 6z" fill="#6fbb4f"/>' +
        '<circle cx="50" cy="64" r="2.4" fill="#a8e081"/>' + base +
        '</svg>';
    }

    var big = '';
    if (st === 1) {
      if (kind === 'corn') { big = cornPlant(false); }
      else if (kind === 'basil') { big = basilPlant(false); }
      else if (kind === 'tomato') { big = tomatoPlant(false); }
      else big = '<path d="M50 84V44" stroke="#5f9b4a" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M50 68c-11-1-16-6-16-12 9-1 15 3 16 9z" fill="#7dc25f"/>' +
        '<path d="M50 68c11-1 16-6 16-12-9-1-15 3-16 9z" fill="#63ae4c"/>' +
        '<path d="M50 54c-7 0-10-3-10-7 5-1 9 1 10 4z" fill="#8ed46a"/>' +
        '<path d="M50 54c7 0 10-3 10-7-5-1-9 1-10 4z" fill="#74bb56"/>' +
        '<circle cx="50" cy="42" r="3.6" fill="#bfe08a"/>';
    } else {
      big = '<path d="M50 84V40" stroke="#5f9b4a" stroke-width="4.2" stroke-linecap="round"/>' +
        '<path d="M50 70c-13-1-19-7-19-14 11-1 18 4 19 10z" fill="#7dc25f"/>' +
        '<path d="M50 70c13-1 19-7 19-14-11-1-18 4-19 10z" fill="#63ae4c"/>' +
        '<path d="M50 52c-8 0-12-4-12-9 6-1 11 2 12 6z" fill="#8ed46a"/>' +
        '<path d="M50 52c8 0 12-4 12-9-6-1-11 2-12 6z" fill="#74bb56"/>';
      if (kind === 'straw') {
        big += strawberry(30, 60, 1.15) + strawberry(44, 52, .95) + strawberry(52, 68, 1.0);
      } else if (kind === 'blue') {
        big += blueberries(30, 56, 1.05) + blueberries(50, 44, .9) + blueberries(52, 66, .95);
      } else if (kind === 'pumpkin') {
        big += pumpkin(34, 66, 1.15) + pumpkin(58, 60, .95);
      } else if (kind === 'corn') {
        big += cornPlant(true);
      } else if (kind === 'basil') {
        big += basilPlant(true);
      } else if (kind === 'tomato') {
        big += tomatoPlant(true);
      } else {
        big += '<path d="M50 60c-2-8 1-12 6-14" stroke="#5f9b4a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
          violet(52, 44, 1.05) + violet(34, 60, .85) + violet(66, 62, .8);
      }
      big += '<circle cx="50" cy="34" r="17" fill="url(#gGlow)" opacity=".5"/>';
    }
    return '<svg viewBox="0 0 100 100">' + soil + base +
      (st === 1 ? big : '') +
      (st === 2 ? big : '') + '</svg>';
  }

  function artHouse(c) {
    var cap = ['url(#gCapRed)', 'url(#gCapPurple)', 'url(#gCapBlue)'][c % 3];
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="91" rx="33" ry="5.5" fill="#6d8f56" opacity=".18"/>' +
      '<rect x="67" y="20" width="9" height="15" rx="4" fill="#e8cbb0"/>' +
      '<circle cx="72" cy="16" r="3.4" fill="#fff" opacity=".5"/>' +
      '<path d="M50 15c20 0 33 12 33 24 0 7-5 11-13 11H30c-8 0-13-4-13-11 0-12 13-24 33-24z" fill="' + cap + '"/>' +
      '<g fill="#fffaf0" opacity=".92">' +
      '<circle cx="36" cy="29" r="5"/><circle cx="56" cy="24" r="6"/><circle cx="70" cy="33" r="4.2"/><circle cx="27" cy="37" r="3.2"/></g>' +
      '<path d="M50 15c7 0 13 3 18 7-6-3-12-4-18-4s-12 1-18 4c5-4 11-7 18-7z" fill="#fff" opacity=".18"/>' +
      '<rect x="31" y="41" width="38" height="47" rx="9" fill="url(#gStem)"/>' +
      '<path d="M43 88V72a7 7 0 0 1 14 0v16z" fill="#8a5a38"/>' +
      '<circle cx="54" cy="80" r="1.7" fill="#f4dcae"/>' +
      '<circle cx="38" cy="57" r="7.4" fill="#c8ecf7" stroke="#fffdf5" stroke-width="2.4"/>' +
      '<path d="M38 50v2.6M38 61.4v2.6" stroke="#fffdf5" stroke-width="1.6"/>' +
      '</svg>';
  }

  function artBakery() {
    var awn = '';
    for (var k = 0; k < 6; k++) {
      var x = 18 + k * 10.7;
      awn += '<path d="M' + x + ' 30h10.7v9.4a5.35 5.35 0 0 1-10.7 0z" fill="' + (k % 2 ? '#fff6e2' : '#e2605c') + '"/>';
    }
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="91" rx="34" ry="5.5" fill="#6d8f56" opacity=".18"/>' +
      '<rect x="66" y="12" width="8" height="14" rx="3.4" fill="#e3c3a0"/>' +
      '<circle cx="70" cy="9" r="3.2" fill="#fff" opacity=".55"/>' +
      '<rect x="20" y="34" width="60" height="54" rx="11" fill="url(#gCream)"/>' +
      awn +
      '<rect x="17" y="42" width="66" height="3.4" rx="1.7" fill="#c98f5c"/>' +
      '<circle cx="49" cy="64" r="11" fill="#ffe6b8" stroke="#d8a15f" stroke-width="2.4"/>' +
      '<path d="M40 64c0-4.4 4-7 9-7s9 2.6 9 7z" fill="#e8a95f"/>' +
      '<circle cx="49" cy="57" r="2.6" fill="#fffdf5" opacity=".8"/>' +
      '<path d="M29 88V79a6 6 0 0 1 12 0v9z" fill="#a9743f"/>' +
      '<circle cx="39" cy="84" r="1.3" fill="#f4dcae"/>' +
      '<path d="M64 74c1.4-4.4 6.4-5 8.4-2s0 7.4-4.2 7.4S62.6 77 64 74z" fill="#f0b46a"/>' +
      '</svg>';
  }

  function artLab() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="91" rx="32" ry="5.5" fill="#6d8f56" opacity=".18"/>' +
      '<rect x="25" y="52" width="50" height="37" rx="11" fill="url(#gCream)"/>' +
      '<rect x="44" y="44" width="12" height="12" rx="4" fill="#bfe6ee"/>' +
      '<path d="M50 8c11.6 0 20 9.4 20 20.4 0 11-8.4 19.6-20 19.6S30 39.4 30 28.4C30 17.4 38.4 8 50 8z" fill="#d6f0f5" opacity=".92" stroke="#a5d8e2" stroke-width="2"/>' +
      '<path d="M32 27c1 7 8 11 18 11s17-4 18-11v9c0 8-8 12-18 12s-18-4-18-12z" fill="#4fbe8c"/>' +
      '<path d="M33 31c2 5 9 8 17 8s15-3 17-8c-1 8-8 12-17 12s-16-4-17-12z" fill="#7ad4a5" opacity=".75"/>' +
      '<circle cx="43" cy="33" r="2.6" fill="#b8f0cf" opacity=".9"/>' +
      '<circle cx="55" cy="28" r="1.8" fill="#e6fff5" opacity=".9"/>' +
      '<circle cx="59" cy="37" r="2" fill="#b8f0cf" opacity=".8"/>' +
      '<path d="M50 12c-4 0-7 3-8 7 3-2 6-3 8-3s5 1 8 3c-1-4-4-7-8-7z" fill="#fff" opacity=".6"/>' +
      '<path d="M43 88V77a7 7 0 0 1 14 0v11z" fill="#8a5a38"/>' +
      '<circle cx="34" cy="62" r="6.4" fill="#c8ecf7" stroke="#fffdf5" stroke-width="2.2"/>' +
      '</svg>';
  }

  function flowerShape(x, y, s, color) {
    var p = '';
    for (var i = 0; i < 5; i++) {
      var a = i * 72;
      p += '<circle cx="0" cy="-4.4" r="3.4" fill="' + color + '" transform="rotate(' + a + ')"/>';
    }
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + p +
      '<circle cx="0" cy="0" r="2.2" fill="#ffe07a"/></g>';
  }

  function artFlower() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="89" rx="30" ry="5" fill="#6d8f56" opacity=".16"/>' +
      '<g stroke="#5aa844" stroke-width="2.4" stroke-linecap="round" fill="none">' +
      '<path d="M30 74V56"/><path d="M50 76V50"/><path d="M70 74V58"/></g>' +
      '<g fill="#7dc25f"><ellipse cx="26" cy="66" rx="4.6" ry="2.6" transform="rotate(-20 26 66)"/>' +
      '<ellipse cx="54" cy="62" rx="4.6" ry="2.6" transform="rotate(18 54 62)"/>' +
      '<ellipse cx="74" cy="66" rx="4.4" ry="2.4" transform="rotate(-16 74 66)"/></g>' +
      flowerShape(30, 54, 1, '#f2809b') + flowerShape(50, 47, 1.16, '#f6b93b') + flowerShape(70, 56, .95, '#c7a2ee') +
      '<g><ellipse cx="38" cy="72" rx="3.6" ry="2.4" fill="#8ed46a"/><ellipse cx="62" cy="74" rx="3.4" ry="2.2" fill="#8ed46a"/></g>' +
      '<circle cx="16" cy="82" r="2" fill="#ffe07a" opacity=".9"/><circle cx="86" cy="84" r="1.8" fill="#fff2b0" opacity=".9"/>' +
      '</svg>';
  }

  function artBench() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="89" rx="31" ry="5" fill="#6d8f56" opacity=".16"/>' +
      '<rect x="18" y="26" width="8" height="30" rx="3.4" fill="#a9743f"/>' +
      '<circle cx="22" cy="24" r="15" fill="url(#gCanopy)"/>' +
      '<circle cx="34" cy="32" r="10" fill="url(#gCanopy)" opacity=".92"/>' +
      '<g fill="#c98f5c"><rect x="40" y="60" width="46" height="6" rx="3"/>' +
      '<rect x="40" y="50" width="46" height="5" rx="2.5"/></g>' +
      '<g fill="#a9743f"><rect x="44" y="54" width="4" height="9" rx="1.6"/><rect x="76" y="54" width="4" height="9" rx="1.6"/>' +
      '<rect x="46" y="66" width="4" height="14" rx="1.8"/><rect x="76" y="66" width="4" height="14" rx="1.8"/></g>' +
      '<g fill="#8ed46a"><ellipse cx="60" cy="86" rx="5" ry="2.4"/></g>' +
      '</svg>';
  }

  function artDeco() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="88" rx="28" ry="5" fill="#6d8f56" opacity=".16"/>' +
      '<g><path d="M34 60c9 0 15 5 15 10 0 3-2 5-5 5H24c-3 0-5-2-5-5 0-5 6-10 15-10z" fill="url(#gCapPurple)"/>' +
      '<g fill="#fffaf0" opacity=".9"><circle cx="28" cy="66" r="2.4"/><circle cx="38" cy="64" r="2.8"/><circle cx="44" cy="69" r="2"/></g>' +
      '<path d="M29 75h10v8a4 4 0 0 1-8 0z" fill="url(#gStem)"/></g>' +
      '<g><path d="M64 72c6 0 11 3.6 11 7.4 0 2.4-1.6 3.6-3.6 3.6H57c-2 0-3.6-1.2-3.6-3.6 0-3.8 5-7.4 10.6-7.4z" fill="url(#gCapRed)"/>' +
      '<g fill="#fffaf0" opacity=".9"><circle cx="60" cy="77" r="1.8"/><circle cx="67" cy="76" r="2.1"/></g>' +
      '<path d="M61.6 83h5v5.6a2.5 2.5 0 0 1-5 0z" fill="url(#gStem)"/></g>' +
      '<g fill="#cbd8b0"><ellipse cx="22" cy="85" rx="4.4" ry="2.4"/><ellipse cx="80" cy="84" rx="3.6" ry="2"/></g>' +
      '<g fill="#8cc96c" opacity=".85"><path d="M80 74c.8-5 1.8-6 2.8-6s2 1 2.8 6z"/></g>' +
      '</svg>';
  }

  function artTree() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="90" rx="30" ry="5.5" fill="#6d8f56" opacity=".18"/>' +
      '<path d="M46 88V58h8v30c0 2-2 3-4 3s-4-1-4-3z" fill="#a9743f"/>' +
      '<path d="M50 74l-7-8M50 66l7-7" stroke="#a9743f" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="50" cy="38" r="24" fill="url(#gCanopy)"/>' +
      '<circle cx="31" cy="50" r="14" fill="url(#gCanopy)" opacity=".95"/>' +
      '<circle cx="70" cy="49" r="15" fill="url(#gCanopy)" opacity=".95"/>' +
      '<circle cx="50" cy="56" r="13" fill="url(#gCanopy)" opacity=".95"/>' +
      '<g fill="#b9e79c" opacity=".55"><circle cx="42" cy="30" r="7"/><circle cx="62" cy="42" r="5"/></g>' +
      '<g fill="#f2918f"><circle cx="34" cy="44" r="2.2"/><circle cx="66" cy="52" r="2"/><circle cx="56" cy="34" r="1.8"/></g>' +
      '</svg>';
  }

  function artWater() {
    return '<svg viewBox="0 0 100 100">' +
      '<rect x="0" y="0" width="100" height="100" fill="none"/>' +
      '<g stroke="#c9f0fb" stroke-width="2.6" stroke-linecap="round" opacity=".75" fill="none">' +
      '<path d="M14 30c7-5 14 5 21 0s14 5 21 0"/><path d="M8 56c7-5 14 5 21 0s14 5 21 0"/>' +
      '<path d="M40 80c7-5 14 5 21 0s14 5 21 0"/></g>' +
      '<path d="M30 65.2c6.8 0 12.2 3.2 12.2 6.8s-5.4 6.6-12.2 6.6-12.2-3-12.2-6.6c0-3.6 5.4-6.8 12.2-6.8z" fill="#7ec97e"/>' +
      '<path d="M30 72l-4.6-3.4 1.4 4.6z" fill="#7ccbe6"/>' +
      '<circle cx="33.4" cy="70.4" r="1.7" fill="#f7a8bd"/>' +
      '<g fill="#fff" opacity=".85"><circle cx="70" cy="24" r="2.2"/><circle cx="80" cy="44" r="1.6"/></g>' +
      '<g stroke="#a8e2f4" stroke-width="2" stroke-linecap="round"><path d="M62 66v6"/><path d="M74 62v8"/></g>' +
      '</svg>';
  }

  function artBridge() {
    return '<svg viewBox="0 0 100 100">' +
      '<g stroke="#c9f0fb" stroke-width="2.2" stroke-linecap="round" opacity=".6" fill="none">' +
      '<path d="M6 20c6-4 12 4 18 0"/><path d="M70 84c6-4 12 4 18 0"/></g>' +
      '<rect x="14" y="6" width="10" height="88" rx="4" fill="#a9743f" opacity=".25"/>' +
      '<rect x="18" y="0" width="64" height="100" fill="#d9a969"/>' +
      '<g stroke="#b98150" stroke-width="2"><path d="M18 14h64M18 28h64M18 42h64M18 56h64M18 70h64M18 84h64"/></g>' +
      '<g stroke="#9a6b3f" stroke-width="2" opacity=".7"><path d="M18 0v100M82 0v100"/></g>' +
      '<g stroke="#8a5a38" stroke-width="4.5" stroke-linecap="round"><path d="M22 -2v104"/><path d="M78 -2v104"/></g>' +
      '<g fill="#a9743f"><rect x="17" y="6" width="10" height="7" rx="3"/><rect x="73" y="6" width="10" height="7" rx="3"/>' +
      '<rect x="17" y="87" width="10" height="7" rx="3"/><rect x="73" y="87" width="10" height="7" rx="3"/></g>' +
      '</svg>';
  }

  function artFor(t) {
    switch (t.t) {
      case 'grass': return artGrass();
      case 'plot': return artPlot();
      case 'crop': return artCrop(t.c, stageOf(t));
      case 'house': return artHouse(t.col || 0);
      case 'bakery': return artBakery();
      case 'lab': return artLab();
      case 'flower': return artFlower();
      case 'bench': return artBench();
      case 'deco': return artDeco();
      case 'tree': return artTree();
      case 'water': return artWater();
      case 'bridge': return artBridge();
      default: return artGrass();
    }
  }

  function residentSVG(hat) {
    var cap = hat[0], dress = hat[1];
    return '<svg viewBox="0 0 40 46" class="rv">' +
      '<ellipse cx="20" cy="43" rx="8" ry="2.2" fill="#5b7a4a" opacity=".18"/>' +
      '<path d="M20 2c8 0 14 5.6 14 11.8 0 3.4-2.6 5.2-6 5.2H12c-3.4 0-6-1.8-6-5.2C6 7.6 12 2 20 2z" fill="' + cap + '"/>' +
      '<g fill="#fff8ea" opacity=".92"><circle cx="14" cy="8.4" r="2.2"/><circle cx="24" cy="6.6" r="2.6"/><circle cx="30" cy="12" r="1.7"/><circle cx="9" cy="13" r="1.5"/></g>' +
      '<circle cx="20" cy="24" r="7.4" fill="#fbe6cb"/>' +
      '<circle cx="17.2" cy="23" r="1.05" fill="#4a3b2a"/><circle cx="22.8" cy="23" r="1.05" fill="#4a3b2a"/>' +
      '<circle cx="15.4" cy="25.8" r="1.3" fill="#f2a3a3" opacity=".65"/><circle cx="24.6" cy="25.8" r="1.3" fill="#f2a3a3" opacity=".65"/>' +
      '<path d="M20 30.6c4.6 0 7.4 3 7.4 6.6 0 2.6-1.6 4.4-3.4 4.4H16c-1.8 0-3.4-1.8-3.4-4.4 0-3.6 2.8-6.6 7.4-6.6z" fill="' + dress + '"/>' +
      '<path d="M14 34.4 9.8 38" stroke="' + dress + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M26 34.4 30.2 38" stroke="' + dress + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<ellipse cx="16.4" cy="42.4" rx="2.6" ry="1.5" fill="#8b5e3c"/><ellipse cx="23.6" cy="42.4" rx="2.6" ry="1.5" fill="#8b5e3c"/>' +
      '</svg>';
  }

  /* ─────────── 소리 ─────────── */
  var actx = null;
  function tone(freq, dur, type, vol, delay) {
    if (S.muted) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      var t0 = actx.currentTime + (delay || 0);
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.055, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.16));
      o.connect(g); g.connect(actx.destination);
      o.start(t0); o.stop(t0 + (dur || 0.16) + 0.03);
    } catch (e) { /* 소리를 낼 수 없으면 조용히 */ }
  }
  function sfx(name) {
    if (name === 'plant') { tone(523, 0.1, 'sine', 0.05); tone(700, 0.12, 'sine', 0.045, 0.07); }
    else if (name === 'harvest') { tone(659, 0.1, 'triangle', 0.06); tone(880, 0.14, 'triangle', 0.05, 0.08); tone(1047, 0.16, 'sine', 0.04, 0.16); }
    else if (name === 'build') { tone(392, 0.12, 'sine', 0.06); tone(523, 0.12, 'sine', 0.055, 0.09); tone(659, 0.18, 'sine', 0.05, 0.18); }
    else if (name === 'collect') { tone(784, 0.09, 'sine', 0.05); tone(988, 0.12, 'sine', 0.045, 0.07); }
    else if (name === 'level') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.2, 'triangle', 0.055, i * 0.09); }); }
    else if (name === 'no') { tone(196, 0.14, 'square', 0.035); }
    else if (name === 'pop') { tone(880, 0.07, 'sine', 0.04); }
  }

  /* ─────────── UI 도우미 ─────────── */
  var toastTimer = null;
  function toast(msg, cls) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast' + (cls ? ' ' + cls : '');
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2300);
  }
  function showHint(msg) {
    var h = $('hintTip');
    h.textContent = msg;
    h.hidden = false;
  }
  function hideHint() { $('hintTip').hidden = true; }

  function fx(text, x, y, cls) {
    var layer = $('fxLayer');
    var d = document.createElement('span');
    d.className = 'fx' + (cls ? ' ' + cls : '');
    d.textContent = text;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    layer.appendChild(d);
    setTimeout(function () { d.remove(); }, 1100);
  }
  function fxAtTile(i, text, cls) {
    var t = els[i];
    if (!t) return;
    var v = $('village').getBoundingClientRect();
    var r = t.getBoundingClientRect();
    fx(text, r.left - v.left + r.width / 2, r.top - v.top + r.height / 2, cls);
  }

  /* ─────────── 렌더 ─────────── */
  function renderTile(i) {
    var t = S.tiles[i], el = els[i];
    if (!el) return;
    var sig = t.t;
    if (t.t === 'crop') sig += '|' + t.c + '|' + stageOf(t);
    if (t.t === 'house') sig += '|' + (t.col || 0);
    el.className = 'tile t-' + t.t;
    if (el.dataset.sig !== sig) {
      el.querySelector('.art').innerHTML = artFor(t);
      el.dataset.sig = sig;
    }
    if (['crop', 'bakery', 'lab'].indexOf(t.t) < 0) {
      var bd = el.querySelector('.badge');
      if (bd) { bd.className = 'badge'; bd.textContent = ''; }
      var sp = el.querySelector('.spark');
      if (sp) sp.remove();
    }
    el.setAttribute('aria-label', labelFor(t));
  }

  function labelFor(t) {
    switch (t.t) {
      case 'plot': return '빈 밭';
      case 'crop': return CROPS[t.c].name + ' 밭';
      case 'house': return '버섯 집';
      case 'bakery': return '숲속 빵집';
      case 'lab': return '물약 공방';
      case 'flower': return '꽃밭';
      case 'bench': return '나무벤치';
      case 'deco': return '꾸미기 버섯';
      case 'tree': return '나무';
      case 'water': return '시냇물';
      case 'bridge': return '나무 다리';
      default: return '빈 터';
    }
  }

  function renderGrid() {
    var grid = $('grid');
    if (grid.children.length !== S.tiles.length) {
      var html = '';
      for (var i = 0; i < S.tiles.length; i++) {
        html += '<button type="button" class="tile" data-i="' + i + '"><span class="art"></span><span class="badge"></span></button>';
      }
      grid.innerHTML = html;
      els = [].slice.call(grid.children);
    }
    for (var j = 0; j < S.tiles.length; j++) renderTile(j);
    refreshMarks();
  }

  function removable(t) {
    return ['house', 'bakery', 'lab', 'flower', 'bench', 'deco', 'tree', 'plot', 'crop'].indexOf(t.t) >= 0;
  }
  function movable(t) {
    return removable(t);
  }

  /* 정리 모드: 옮길 수 있는 타일에 빨간 ✕ 배지를 붙이고,
     고른 타일은 파란 테두리, 옮겨 놓을 빈 터는 초록 테두리와 ＋로 표시해요. */
  function refreshMarks() {
    var v = $('village');
    if (v) v.classList.toggle('tidy', !!clearing);
    for (var i = 0; i < S.tiles.length; i++) {
      var el = els[i], t = S.tiles[i];
      if (!el || !t) continue;
      var can = !!clearing && removable(t);
      var isSel = !!clearing && selected === i;
      var isTarget = !!clearing && selected != null && t.t === 'grass';

      el.classList.toggle('tidy-can', can);
      el.classList.toggle('tidy-dim', !!clearing && !can && !isTarget);
      el.classList.toggle('tidy-sel', isSel);
      el.classList.toggle('tidy-target', isTarget);

      var x = el.querySelector('.xmark');
      if (can) {
        if (!x) {
          x = document.createElement('span');
          x.className = 'xmark';
          x.setAttribute('aria-hidden', 'true');
          x.textContent = '✕';
          el.appendChild(x);
        }
      } else if (x) {
        x.parentNode.removeChild(x);
      }

      var plus = el.querySelector('.tmark');
      if (isTarget) {
        if (!plus) {
          plus = document.createElement('span');
          plus.className = 'tmark';
          plus.setAttribute('aria-hidden', 'true');
          plus.textContent = '＋';
          el.appendChild(plus);
        }
      } else if (plus) {
        plus.parentNode.removeChild(plus);
      }

      el.setAttribute('aria-label', labelFor(t) + (can ? ' · 비우기' : (isTarget ? ' · 여기로 옮기기' : '')));
      el.classList.toggle('glow', !!placing && t.t === 'grass');
      el.classList.toggle('placing', !!placing && t.t === 'grass');
    }
    updateTidyBar();
  }

  /* 정리 모드 안내 막대: 모드가 켜져 있으면 늘 떠 있고, 무엇을 누르면 되는지 알려 줘요. */
  function updateTidyBar() {
    var bar = $('tidyBar');
    if (!bar) return;
    bar.hidden = !clearing;
    if (!clearing) return;
    var txt;
    if (selected != null && S.tiles[selected]) {
      txt = '<b>' + labelFor(S.tiles[selected]) + '</b> 선택 · 옮길 빈 터를 누르거나 ✕로 비우세요';
    } else {
      txt = '옮길 건물·밭을 누르고 빈 터를 누르면 옮겨져요 · ✕는 비우기(절반 환불)';
    }
    $('tidyText').innerHTML = txt;
  }

  function setTidy(on) {
    clearing = !!on;
    placing = null;
    movingFrom = null;
    selected = null;
    hideHint();
    renderHUD();
    refreshMarks();
    fitGrid();
    if (clearing) {
      try { localStorage.setItem(STORE.tidytip, 'done'); } catch (e) { /* ignore */ }
      var tb = $('clearBtn');
      if (tb) tb.classList.remove('tip');
      toast('🚜 정리 모드 · 옮길 건물이나 밭을 눌러 보세요');
      sfx('pop');
    } else {
      toast('정리 모드를 끝냈어요');
    }
  }

  function renderHUD() {
    $('goldVal').textContent = S.gold;
    $('berryVal').textContent = S.berry;
    $('folkVal').textContent = residents();
    $('lvVal').textContent = 'Lv.' + S.lv;
    $('xpFill').style.width = Math.min(100, (S.xp / needXp(S.lv)) * 100) + '%';
    $('potionVal').textContent = S.potions;
    $('happyVal').textContent = happiness() + (bonus() > 0 ? ' · +' + Math.round(bonus() * 100) + '%' : '');
    $('soundBtn').textContent = S.muted ? '🔇' : '🔊';
    $('soundBtn').classList.toggle('off', S.muted);
    var cb = $('clearBtn');
    cb.classList.toggle('on', clearing);
    // 라벨만 바꿔요(노드를 새로 만들지 않아 두 번 누르거나 누르는 중에도 안 끊겨요)
    var ci = cb.querySelector('.di'), cl = cb.querySelector('i');
    var label = clearing ? '정리 끝내기' : '정리 모드';
    if (cl && cl.textContent !== label) cl.textContent = label;
    var icon = clearing ? '✅' : '🚜';
    if (ci && ci.textContent !== icon) ci.textContent = icon;
    $('buildBtn').classList.toggle('on', !!placing);
  }

  function renderQuest() {
    var q = questDef(S.quest.idx);
    var m = metricValue(q.metric);
    var prog = Math.max(0, Math.min(q.goal, m - S.quest.base));
    $('questIco').textContent = q.ico;
    $('questText').textContent = q.text;
    document.querySelector('.quest-title').textContent = '오늘의 미션 · ' + prog + '/' + q.goal;
    $('questBar').style.width = Math.max(4, (prog / q.goal) * 100) + '%';
    var done = prog >= q.goal;
    $('questClaim').hidden = !done;
    $('questReady').hidden = true;
  }

  function renderAll() {
    renderGrid();
    renderHUD();
    renderQuest();
    tick();
  }

  /* ─────────── 틱 ─────────── */
  function tick() {
    var now = Date.now();
    for (var i = 0; i < S.tiles.length; i++) {
      var t = S.tiles[i], el = els[i];
      if (!el) continue;
      var b = el.querySelector('.badge');
      if (t.t === 'crop') {
        var st = stageOf(t);
        var left = Math.max(0, CROPS[t.c].ms - (now - (t.at || now)));
        if (st >= 2) {
          el.classList.add('ripe');
          if (b) { b.className = 'badge on gold'; b.textContent = '수확!'; }
          if (!el.querySelector('.spark')) {
            var sp = document.createElement('span');
            sp.className = 'spark';
            sp.textContent = '✨';
            el.appendChild(sp);
          }
        } else {
          el.classList.remove('ripe');
          var sp2 = el.querySelector('.spark');
          if (sp2) sp2.remove();
          if (b) { b.className = 'badge on'; b.textContent = Math.ceil(left / 1000) + '초'; }
        }
        if (el.dataset.sig !== 'crop|' + t.c + '|' + st) renderTile(i);
      } else if (t.t === 'bakery') {
        var n = bakeReady(t);
        if (b) {
          if (n > 0) { b.className = 'badge on gold'; b.textContent = '빵 ' + n; }
          else {
            var w = Math.ceil((BAKE_MS - (now - (t.at || now))) / 1000);
            b.className = 'badge on';
            b.textContent = w + '초';
          }
        }
        el.classList.toggle('ripe', n > 0);
      } else if (t.t === 'lab') {
        var p = potionReady(t);
        if (b) {
          if (p > 0) { b.className = 'badge on mint'; b.textContent = '물약 ' + p; }
          else {
            var w2 = Math.ceil((POTION_MS - (now - (t.at || now))) / 1000);
            b.className = 'badge on';
            b.textContent = w2 + '초';
          }
        }
        el.classList.toggle('ripe', p > 0);
      } else if (t.t === 'plot') {
        if (b) {
          if (S.stats.planted === 0) { b.className = 'badge on mint'; b.textContent = '심기'; }
          else if (b.textContent === '심기') { b.className = 'badge'; b.textContent = ''; }
        }
      }
    }
  }

  /* ─────────── 주민 ─────────── */
  var resList = [];
  /* 주민이 걸어 다니는 범위: 7×7 마을 땅(격자) 안쪽의 % 좌표.
     fitGrid()가 격자 위치에 맞춰 이 범위를 다시 계산해요. */
  var walk = { x0: 4, x1: 92, y0: 40, y1: 94 };
  function freeSpot(self) {
    for (var k = 0; k < 12; k++) {
      var nx = walk.x0 + Math.random() * (walk.x1 - walk.x0);
      var ny = walk.y0 + Math.random() * (walk.y1 - walk.y0);
      var ok = true;
      for (var j = 0; j < resList.length; j++) {
        var o = resList[j];
        if (o === self || !o) continue;
        if (Math.abs(o.x - nx) < 11 && Math.abs(o.y - ny) < 9) { ok = false; break; }
      }
      if (ok) return { x: nx, y: ny };
    }
    return null;
  }
  function syncResidents() {
    var want = Math.min(10, residents());
    var layer = $('resLayer');
    while (resList.length < want) {
      var i = resList.length;
      var d = document.createElement('div');
      d.className = 'res';
      d.innerHTML = '<div class="inner">' + residentSVG(HAT[i % HAT.length]) + '</div>';
      layer.appendChild(d);
      var r = {
        el: d,
        x: walk.x0 + Math.random() * (walk.x1 - walk.x0),
        y: walk.y0 + Math.random() * (walk.y1 - walk.y0) * 0.8
      };
      var spot = freeSpot(r);
      if (spot) { r.x = spot.x; r.y = spot.y; }
      place(r);
      resList.push(r);
    }
    while (resList.length > want) {
      var gone = resList.pop();
      if (gone && gone.el) gone.el.remove();
    }
  }
  function place(r) {
    r.el.style.left = r.x + '%';
    r.el.style.top = r.y + '%';
  }
  function bubble(r, text) {
    var old = r.el.querySelector('.bubble');
    if (old) old.remove();
    var b = document.createElement('div');
    b.className = 'bubble';
    b.textContent = text;
    r.el.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.remove(); }, 3200);
  }

  var walkTimer = null, talkTimer = null;
  function startLoops() {
    clearInterval(walkTimer); clearInterval(talkTimer);
    walkTimer = setInterval(function () {
      for (var i = 0; i < resList.length; i++) {
        var r = resList[i];
        if (Math.random() < 0.62) {
          var spot = freeSpot(r);
          if (!spot) continue;
          if (spot.x < r.x - 1) r.el.classList.add('flip');
          else if (spot.x > r.x + 1) r.el.classList.remove('flip');
          r.x = spot.x; r.y = spot.y;
          place(r);
        }
      }
    }, 2600);
    talkTimer = setInterval(function () {
      if (!resList.length) return;
      if (Math.random() < 0.72) {
        var r = resList[Math.floor(Math.random() * resList.length)];
        if (!r.el.querySelector('.bubble')) {
          bubble(r, BUBBLES[Math.floor(Math.random() * BUBBLES.length)]);
        }
      }
    }, 4800);
  }

  /* ─────────── 화면 맞춤 ───────────
     작은 폰(360×640)에서도 하늘·울타리·7×7 격자·하단 독이 스크롤 없이 한 화면에 들어오도록,
     격자 한 칸 크기를 '가로'와 '세로' 양쪽에서 계산해 둘 중 작은 값으로 맞춥니다. */
  function fitGrid() {
    var v = $('village'), field = $('field'), w = $('gridWrap'), g = $('grid');
    if (!v || !field || !w || !g) return;
    var cs = getComputedStyle(field);
    var gc = getComputedStyle(g);
    var gap = parseFloat(gc.columnGap || gc.gap) || 4;
    var availW = field.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    var availH = field.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
    // 7칸 + 사이 간격 6개가 들어가는 한 칸 크기
    var size = Math.floor(Math.min((availW - 6 * gap) / GRID_SIZE, (availH - 6 * gap) / GRID_SIZE, 470));
    size = Math.max(12, size);
    var side = Math.round(size * GRID_SIZE + gap * (GRID_SIZE - 1));
    w.style.width = side + 'px';
    v.style.setProperty('--gridH', side + 'px');

    // 주민이 걷는 범위를 7×7 격자(마을 땅) 안쪽으로 맞춰요. 시냇물 줄에는 들어가지 않아요.
    var vr = v.getBoundingClientRect(), gr = w.getBoundingClientRect();
    if (vr.height > 0 && vr.width > 0) {
      var x0 = (gr.left - vr.left) / vr.width * 100;
      var x1 = (gr.right - vr.left) / vr.width * 100;
      var y0 = (gr.top - vr.top) / vr.height * 100;
      var y1 = (gr.bottom - vr.top) / vr.height * 100;
      var rowPct = (gr.height / GRID_SIZE) / vr.height * 100;
      walk.x0 = Math.max(2, x0 + 1.5);
      walk.x1 = Math.min(98, x1 - 1.5);
      walk.y0 = Math.max(2, y0 + 1.5);
      walk.y1 = Math.max(walk.y0 + 6, y1 - rowPct - 1.5);
    }
  }

  /* ─────────── 시트 ─────────── */
  function row(o) {
    return '<button type="button" class="row" data-act="' + (o.act || '') + '" data-i="' + (o.i == null ? '' : o.i) + '"' + (o.disabled ? ' disabled' : '') + '>' +
      '<span class="row-ico">' + o.ico + '</span>' +
      '<span class="row-main"><b>' + o.title + '</b><small>' + (o.desc || '') + '</small></span>' +
      '<span class="row-go' + (o.hot ? ' hot' : '') + (o.tired ? ' tired' : '') + '">' + (o.go || '') + '</span>' +
      '</button>';
  }
  function price(def) {
    return def.gold + '💰' + (def.berry ? ' ' + def.berry + '🫐' : '');
  }
  /* 2열 카드: 목록이 길어도 손가락으로 콕 누르기 편하게 */
  function card(o) {
    return '<button type="button" class="pick-card" data-act="' + (o.act || '') + '" data-i="' + (o.i == null ? '' : o.i) + '"' + (o.disabled ? ' disabled' : '') + '>' +
      '<span class="pick-ico">' + o.ico + '</span>' +
      '<span class="pick-name">' + o.title + '</span>' +
      '<span class="pick-meta">' + (o.desc || '') + '</span>' +
      '<span class="pick-go' + (o.hot ? ' hot' : '') + (o.tired ? ' tired' : '') + '">' + (o.go || '') + '</span>' +
      '</button>';
  }
  function affordable(def) {
    return S.gold >= def.gold && S.berry >= (def.berry || 0);
  }
  function lackOf(def) {
    if (S.gold < def.gold) return '골드 부족';
    if (S.berry < (def.berry || 0)) return '보라베리 부족';
    return '';
  }

  function openSheet(ico, title, sub, body) {
    $('sheetIco').textContent = ico;
    $('sheetTitle').textContent = title;
    $('sheetSub').textContent = sub || '';
    $('sheetBody').innerHTML = body;
    // 짓기·심기처럼 고르는 목록이 있는 시트만 더 낮게(380px) 잡아요
    $('sheet').classList.toggle('pick', body.indexOf('pick-wrap') >= 0);
    $('sheet').hidden = false;
    $('backdrop').hidden = false;
  }
  function closeSheet() {
    $('sheet').hidden = true;
    $('backdrop').hidden = true;
  }

  /* 목록이 더 있다는 걸 알려 주는 안내: 끝까지 내리면 사라져요.
     폰·웹뷰마다 다른 기본 스크롤바 대신, 늘 보이는 레일을 직접 그립니다. */
  function wirePickScroll() {
    var s = document.querySelector('.pick-scroll');
    var h = $('pickHint');
    var rail = $('pickRail');
    if (!s || !rail) return;
    var thumb = rail.querySelector('i');
    var sync = function () {
      var sh = s.scrollHeight, ch = s.clientHeight;
      if (sh <= ch + 2) { rail.hidden = true; }
      else {
        rail.hidden = false;
        var railH = rail.clientHeight;
        var th = Math.max(26, Math.round(ch / sh * railH));
        var maxTop = railH - th;
        var top = Math.round(s.scrollTop / (sh - ch) * maxTop);
        thumb.style.height = th + 'px';
        thumb.style.top = Math.max(0, Math.min(maxTop, top)) + 'px';
      }
      if (h) h.classList.toggle('done', s.scrollTop + ch >= sh - 6);
    };
    sync();
    s.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
  }

  function openBuildSheet(i) {
    var body = '<div class="pick-wrap"><div class="pick-scroll"><div class="pick-grid">';
    for (var k = 0; k < BUILD_ORDER.length; k++) {
      var key = BUILD_ORDER[k], def = BUILDS[key];
      var ok = affordable(def);
      body += card({
        ico: def.emoji, title: def.name,
        desc: def.note,
        go: ok ? price(def) : lackOf(def),
        act: 'build:' + key, i: i,
        disabled: !ok, hot: ok
      });
    }
    body += '</div></div><div class="pick-rail" id="pickRail" hidden><i></i></div></div>';
    body += '<div class="pick-hint" id="pickHint">↕ 스크롤하면 더 있어요</div>';
    openSheet('🏗️', '무엇을 지을까요?', i == null ? '빈 터를 눌러도 지을 수 있어요' : '마을을 조금씩 채워 보세요', body);
    wirePickScroll();
  }

  function openPlantSheet(i) {
    var body = '<div class="note slim">다 자라면 <b>반짝이며 톡!</b> 눌러 수확해요.</div>';
    body += '<div class="pick-wrap"><div class="pick-scroll"><div class="pick-grid">';
    var order = ['straw', 'basil', 'blue', 'corn', 'pumpkin', 'tomato', 'violet'];
    for (var k = 0; k < order.length; k++) {
      var key = order[k], c = CROPS[key];
      var ok = S.gold >= c.cost;
      body += card({
        ico: c.emoji, title: c.name,
        desc: (c.ms / 1000) + '초 · ' + c.cost + '→' + c.gold + '💰' + (c.berry ? ' ' + c.berry + '🫐' : ''),
        go: ok ? '심기' : '골드 부족',
        act: 'plant:' + key, i: i,
        disabled: !ok, hot: ok
      });
    }
    body += '</div></div><div class="pick-rail" id="pickRail" hidden><i></i></div></div>';
    body += '<div class="pick-hint" id="pickHint">↕ 스크롤하면 더 있어요</div>';
    openSheet('🌱', '밭에 무엇을 심을까요?', '작물마다 자라는 시간이 달라요', body);
    wirePickScroll();
  }

  function openGrowingSheet(i) {
    var t = S.tiles[i], c = CROPS[t.c];
    var left = Math.max(0, c.ms - (Date.now() - t.at));
    var pct = Math.min(100, (1 - left / c.ms) * 100);
    var body = '<div class="stat" style="margin-bottom:8px"><span>' + c.emoji + ' ' + c.name + ' 자라는 중</span>' +
      '<div class="pbar"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
      '<b style="font-size:12px">' + Math.ceil(left / 1000) + '초 남았어요</b></div>';
    if (S.potions > 0) {
      body += row({ ico: '🧪', title: '물약으로 즉시 완성', desc: '가진 물약 ' + S.potions + '개 · 바로 수확할 수 있어요', go: '사용', act: 'potionuse', i: i, hot: true });
    } else {
      body += '<div class="note">물약 공방을 지으면 <b>반짝 물약</b>으로 작물을 바로 키울 수 있어요.</div>';
    }
    body += row({ ico: '⏳', title: '그냥 기다릴게요', desc: '시간이 지나면 알아서 다 자라요', go: '닫기', act: 'close' });
    openSheet(c.emoji, c.name + ' 밭', '콕 눌러 수확할 수 있어요', body);
  }

  function openHouseSheet(i) {
    var body = '<div class="note">🍄 버섯 집 한 채마다 <b>주민 2명</b>이 살아요. 지금 마을 주민은 <b>' + residents() + '명</b>이에요.</div>';
    body += row({ ico: '👥', title: '주민 ' + residents() + '명', desc: '마을을 걸어 다니며 인사를 해요', go: '반가워요', act: 'close' });
    body += row({ ico: '🚜', title: '집을 옮기고 싶어요', desc: '정리 모드에서 옮길 수 있어요', go: '닫기', act: 'close' });
    openSheet('🍄', '버섯 집', '주민들이 사는 아늑한 집', body);
  }

  function openBakerySheet(i) {
    var t = S.tiles[i], n = bakeReady(t);
    var left = Math.ceil((BAKE_MS - ((Date.now() - t.at) % BAKE_MS)) / 1000);
    var body = '<div class="note">🥐 35초마다 빵이 구워져요. 최대 <b>3개</b>까지 쌓이고, 탭해서 꺼내면 골드가 돼요.' +
      (bonus() > 0 ? ' 지금은 행복도 보너스 <b>+' + Math.round(bonus() * 100) + '%</b>가 붙어요.' : '') + '</div>';
    body += row({
      ico: '🍞', title: n > 0 ? '빵 ' + n + '개 꺼내기' : '아직 구워지는 중',
      desc: n > 0 ? '골드 ' + Math.round(12 * n * (1 + bonus())) + '💰' : '다음 빵까지 ' + left + '초',
      go: n > 0 ? '꺼내기' : left + '초', act: n > 0 ? 'bake' : 'close', i: i,
      hot: n > 0, disabled: n <= 0
    });
    openSheet('🥐', '숲속 빵집', '따끈한 빵 냄새가 솔솔', body);
  }

  function openLabSheet(i) {
    var t = S.tiles[i], n = potionReady(t);
    var left = Math.ceil((POTION_MS - ((Date.now() - t.at) % POTION_MS)) / 1000);
    var body = '<div class="note">🧪 45초마다 반짝 물약이 만들어져요. 물약은 밭의 작물을 <b>바로 완성</b>시켜 줘요.</div>';
    body += row({
      ico: '🧪', title: n > 0 ? '물약 ' + n + '개 받기' : '아직 끓는 중',
      desc: n > 0 ? '가진 물약 ' + S.potions + '개 → ' + Math.min(POTION_BAG, S.potions + n) + '개' : '다음 물약까지 ' + left + '초',
      go: n > 0 ? '받기' : left + '초', act: n > 0 ? 'potion' : 'close', i: i,
      hot: n > 0, disabled: n <= 0
    });
    openSheet('🧪', '물약 공방', '보글보글 반짝이는 물약', body);
  }

  function openDecorSheet(i) {
    var t = S.tiles[i];
    var info = {
      flower: ['🌸', '꽃밭', '행복도 +4 · 수확 보너스가 올라가요'],
      bench: ['🪵', '나무벤치', '행복도 +5 · 주민들이 쉬어 가요'],
      deco: ['🍄', '꾸미기 버섯', '행복도 +2 · 마을이 아기자기해져요'],
      tree: ['🌳', '나무', '그늘을 만들어 주는 나무예요']
    }[t.t] || ['🌿', '마을', '아늑한 마을 풍경'];
    var body = '<div class="note">' + info[2] + ' · 지금 마을 행복도는 <b>' + happiness() + '</b>예요.</div>';
    body += row({ ico: info[0], title: info[1], desc: '정리 모드에서 옮기거나 비울 수 있어요', go: '확인', act: 'close' });
    openSheet(info[0], info[1], '마을을 예쁘게 꾸며요', body);
  }

  function openNatureSheet(i) {
    var t = S.tiles[i];
    var isBridge = t.t === 'bridge';
    var body = '<div class="note">' + (isBridge ? '🪵 나무 다리 너머로 시냇물이 졸졸 흐르고 있어요.' : '💧 맑은 시냇물이 졸졸~ 물고기가 노닐어요.')
      + ' 이 터는 지을 수 없어요.</div>';
    body += row({ ico: '😌', title: '잠깐 쉬어 가기', desc: '물소리를 들으며 한숨 돌려요', go: '좋아요', act: 'close' });
    openSheet(isBridge ? '🪵' : '💧', isBridge ? '나무 다리' : '시냇물', '쩡쩡빌리지의 작은 쉼터', body);
  }

  function openInfoSheet() {
    var body = '<div class="stat-grid">' +
      '<div class="stat"><span>골드</span><b>' + S.gold + '</b></div>' +
      '<div class="stat"><span>보라베리</span><b>' + S.berry + '</b></div>' +
      '<div class="stat"><span>주민</span><b>' + residents() + '<small>명</small></b></div>' +
      '<div class="stat"><span>버섯 집</span><b>' + countType('house') + '<small>채</small></b></div>' +
      '<div class="stat"><span>행복도</span><b>' + happiness() + '</b></div>' +
      '<div class="stat"><span>수확 보너스</span><b>+' + Math.round(bonus() * 100) + '<small>%</small></b></div>' +
      '<div class="stat"><span>총 수확</span><b>' + S.stats.harvest + '<small>번</small></b></div>' +
      '<div class="stat"><span>레벨</span><b>Lv.' + S.lv + '<small> ' + S.xp + '/' + needXp(S.lv) + '</small></b></div>' +
      '</div>';
    body += '<div class="note"><b>노는 법</b><br>· 밭을 눌러 작물을 심고, 다 자라면 콕 눌러 수확해요.<br>· 빈 터를 눌러 집·빵집·공방을 지어요.<br>· 🚜 정리 모드에서 옮기거나 비울 수 있어요.<br>· 껐다 켜도 마을은 그대로, 작물은 그동안 자라 있어요.</div>';
    body += row({ ico: '🧪', title: '가진 물약 ' + S.potions + '개', desc: '자라는 작물을 눌러 바로 완성할 수 있어요', go: '확인', act: 'close' });
    openSheet('📖', '쩡쩡빌리지', '레벨 ' + S.lv + ' · 주민 ' + residents() + '명의 마을', body);
  }

  /* ─────────── 행동 ─────────── */
  function canPlaceAt(i, type) {
    var t = S.tiles[i];
    if (t.t !== 'grass') return false;
    return true;
  }

  function placeAt(i, type) {
    var def = BUILDS[type];
    if (!def) return;
    if (i == null) { startPlacing(type); return; }
    if (!canPlaceAt(i, type)) { sfx('no'); toast('빈 풀밭에만 지을 수 있어요'); return; }
    if (!affordable(def)) { toast(lackOf(def) + '이에요'); sfx('no'); return; }
    S.gold -= def.gold;
    S.berry -= (def.berry || 0);
    var tile;
    if (type === 'plot') tile = { t: 'plot' };
    else if (type === 'house') tile = { t: 'house', col: Math.floor(Math.random() * 3) };
    else if (type === 'bakery') tile = { t: 'bakery', at: Date.now() };
    else if (type === 'lab') tile = { t: 'lab', at: Date.now() };
    else tile = { t: type };
    S.tiles[i] = tile;
    S.stats.built++;
    gainXp(6);
    save();
    renderAll();
    syncResidents();
    fxAtTile(i, '짓는다!', 'big');
    sfx('build');
    toast(def.name + ' 완성!');
    placing = null;
    hideHint();
    closeSheet();
    renderHUD();
    refreshMarks();
  }

  function plantAt(i, kind) {
    var c = CROPS[kind];
    if (!c) return;
    if (S.gold < c.cost) { toast('골드가 모자라요'); sfx('no'); return; }
    S.gold -= c.cost;
    S.tiles[i] = { t: 'crop', c: kind, at: Date.now() };
    S.stats.planted++;
    if (kind === 'blue') S.stats.bluePlanted++;
    gainXp(1);
    save();
    renderAll();
    fxAtTile(i, '+0', 'soft');
    sfx('plant');
    closeSheet();
    toast(c.emoji + ' ' + c.name + ' 심었어요!');
  }

  function harvest(i) {
    var t = S.tiles[i];
    if (!t || t.t !== 'crop' || stageOf(t) < 2) return;
    var c = CROPS[t.c];
    var gold = Math.round(c.gold * (1 + bonus()));
    S.gold += gold;
    S.berry += c.berry;
    S.stats.harvest++;
    S.tiles[i] = { t: 'plot' };
    gainXp(c.xp);
    save();
    renderAll();
    fxAtTile(i, '+' + gold + '💰' + (c.berry ? ' +' + c.berry + '🫐' : ''), 'big');
    sfx('harvest');
    toast(c.emoji + ' ' + c.name + ' 수확! +' + gold + '💰');
  }

  function collectBake(i) {
    var t = S.tiles[i];
    var n = bakeReady(t);
    if (n <= 0) { sfx('no'); return; }
    var gold = Math.round(12 * n * (1 + bonus()));
    t.at = (t.at || Date.now()) + n * BAKE_MS;
    S.gold += gold;
    S.stats.bread += n;
    gainXp(n * 2);
    save();
    renderAll();
    fxAtTile(i, '+' + gold + '💰', 'big');
    sfx('collect');
    closeSheet();
    toast('🥐 빵 ' + n + '개 꺼냈어요 +' + gold + '💰');
  }

  function collectPotion(i) {
    var t = S.tiles[i];
    var n = potionReady(t);
    if (n <= 0) { sfx('no'); return; }
    t.at = (t.at || Date.now()) + n * POTION_MS;
    S.potions = Math.min(POTION_BAG, S.potions + n);
    S.stats.potionsMade += n;
    gainXp(n * 3);
    save();
    renderAll();
    fxAtTile(i, '+' + n + '🧪', 'big');
    sfx('collect');
    closeSheet();
    toast('🧪 물약 ' + n + '개 받았어요');
  }

  function usePotion(i) {
    var t = S.tiles[i];
    if (!t || t.t !== 'crop') return;
    if (S.potions <= 0) { toast('가진 물약이 없어요'); sfx('no'); return; }
    S.potions--;
    t.at = Date.now() - CROPS[t.c].ms - 10;
    save();
    renderAll();
    closeSheet();
    fxAtTile(i, '물약! ✨', 'big');
    sfx('level');
    toast('반짝! ' + CROPS[t.c].name + '이(가) 다 자랐어요');
  }

  function refundOf(t) {
    if (t.t === 'tree') return 6;
    if (t.t === 'plot' || t.t === 'crop') return 0;
    var key = t.t;
    return BUILDS[key] ? Math.floor(BUILDS[key].gold / 2) : 0;
  }

  function clearTile(i) {
    var t = S.tiles[i];
    if (!removable(t)) return;
    var back = refundOf(t);
    S.gold += back;
    S.tiles[i] = { t: 'grass' };
    S.stats.cleared++;
    if (selected === i) { selected = null; movingFrom = null; }
    save();
    renderAll();
    syncResidents();
    fxAtTile(i, back ? '+' + back + '💰' : '비움', 'soft');
    sfx('pop');
    closeSheet();
    toast(back ? '터를 비웠어요 · ' + back + '💰 돌려받았어요' : '터를 비웠어요');
  }

  function beginMove(i) {
    selected = i;
    movingFrom = i;
    closeSheet();
    refreshMarks();
    fitGrid();
    toast(labelFor(S.tiles[i]) + ' 선택 · 옮길 빈 터를 누르세요');
  }

  /* ✕를 누를 때: 지은 값의 절반을 돌려받고 터를 비우는지 한 번 물어봐요. */
  function askClear(i) {
    var t = S.tiles[i];
    if (!removable(t)) return;
    var back = refundOf(t);
    askModal({
      ico: '🚜',
      title: labelFor(t) + ' 터를 비울까요?',
      text: back
        ? '지은 값의 절반인 ' + back + '💰를 돌려받고, 이 터는 빈 풀밭이 돼요.'
        : '이 터는 빈 풀밭이 되고, 돌려받는 골드는 없어요.',
      ok: '비우기', cancel: '그만두기', danger: true,
      onOk: function () { closeModal(); clearTile(i); }
    });
  }

  function startPlacing(type) {
    var def = BUILDS[type];
    if (!def) return;
    if (!affordable(def)) { toast(lackOf(def) + '이에요'); sfx('no'); return; }
    placing = type;
    clearing = false;
    movingFrom = null;
    selected = null;
    closeSheet();
    renderHUD();
    refreshMarks();
    fitGrid();
    showHint(def.name + '을(를) 지을 빈 터를 눌러 주세요');
    sfx('pop');
  }

  function finishMove(to) {
    if (movingFrom == null && selected == null) return;
    if (to === selected) { selected = null; movingFrom = null; refreshMarks(); toast('선택을 풀었어요'); return; }
    if (S.tiles[to].t !== 'grass') { toast('빈 풀밭을 골라 주세요'); sfx('no'); return; }
    var from = selected != null ? selected : movingFrom;
    var moved = S.tiles[from];
    S.tiles[to] = moved;
    S.tiles[from] = { t: 'grass' };
    S.tiles[to].movedAt = Date.now();
    movingFrom = null;
    selected = null;
    hideHint();
    save();
    renderAll();
    fitGrid();
    fxAtTile(to, '이사 완료!', 'big');
    sfx('build');
    toast('옮겼어요 · 계속 정리하려면 다른 터를 누르세요');
  }

  function gainXp(n) {
    S.xp += n;
    var up = false;
    while (S.xp >= needXp(S.lv)) {
      S.xp -= needXp(S.lv);
      S.lv++;
      S.gold += 8;
      S.berry += 1;
      up = true;
    }
    if (up) {
      toast('⭐ 레벨 업! Lv.' + S.lv + ' · +8💰 +1🫐', 'gold');
      sfx('level');
    }
  }

  function claimQuest() {
    var q = questDef(S.quest.idx);
    if (metricValue(q.metric) - S.quest.base < q.goal) return;
    S.gold += q.gold;
    S.berry += q.berry;
    gainXp(12);
    S.quest.idx++;
    var nq = questDef(S.quest.idx);
    S.quest.base = metricValue(nq.metric);
    save();
    renderAll();
    toast('🎁 미션 보상 +' + q.gold + '💰 +' + q.berry + '🫐', 'gold');
    sfx('level');
  }

  /* ─────────── 타일 탭 ─────────── */
  function onTile(i) {
    var t = S.tiles[i];
    if (!t) return;
    if (movingFrom != null && !clearing) { finishMove(i); return; }
    if (placing) {
      if (S.tiles[i].t === 'grass') placeAt(i, placing);
      else { toast('빈 풀밭에만 지을 수 있어요'); sfx('no'); }
      return;
    }
    if (clearing) {
      // 정리 모드: 건물·밭을 누르면 '옮길 대상'으로 잡히고, 빈 풀밭을 누르면 그 자리로 옮겨져요.
      if (t.t === 'grass') {
        if (selected != null) { finishMove(i); return; }
        toast('빈 풀밭이에요 · 옮길 건물을 먼저 눌러 주세요');
        sfx('no');
        return;
      }
      if (t.t === 'water' || t.t === 'bridge') {
        toast('이 터는 그대로 두는 곳이에요');
        sfx('no');
        return;
      }
      if (removable(t)) {
        if (selected === i) { selected = null; movingFrom = null; refreshMarks(); toast('선택을 풀었어요'); return; }
        selected = i;
        movingFrom = i;
        refreshMarks();
        fitGrid();
        sfx('pop');
        toast(labelFor(t) + ' 선택 · 옮길 빈 터를 누르세요');
        return;
      }
    }

    switch (t.t) {
      case 'grass': openBuildSheet(i); break;
      case 'plot': openPlantSheet(i); break;
      case 'crop':
        if (stageOf(t) >= 2) harvest(i);
        else openGrowingSheet(i);
        break;
      case 'house': openHouseSheet(i); break;
      case 'bakery': openBakerySheet(i); break;
      case 'lab': openLabSheet(i); break;
      case 'flower':
      case 'bench':
      case 'deco':
      case 'tree': openDecorSheet(i); break;
      case 'water':
      case 'bridge': openNatureSheet(i); break;
      default: openBuildSheet(i);
    }
  }

  function handleAct(act, i) {
    if (!act) return;
    var parts = act.split(':');
    var cmd = parts[0], arg = parts[1];
    if (cmd === 'close') { closeSheet(); return; }
    if (cmd === 'build') { placeAt(i, arg); return; }    if (cmd === 'plant') { plantAt(i, arg); return; }
    if (cmd === 'bake') { collectBake(i); return; }
    if (cmd === 'potion') { collectPotion(i); return; }
    if (cmd === 'potionuse') { usePotion(i); return; }
    if (cmd === 'clearit') { askClear(i); return; }
    if (cmd === 'move') { beginMove(i); return; }
  }

  /* ─────────── 초기화 확인 (2단계) ─────────── */
  var modalCb = null;
  function askModal(opt) {
    $('modalIco').textContent = opt.ico || '🍄';
    $('modalTitle').textContent = opt.title;
    $('modalText').textContent = opt.text;
    $('modalOk').textContent = opt.ok || '계속';
    $('modalCancel').textContent = opt.cancel || '그만두기';
    $('modalOk').className = 'mbtn ' + (opt.danger ? 'danger' : 'solid');
    modalCb = opt.onOk;
    $('modalWrap').hidden = false;
  }
  function closeModal() {
    $('modalWrap').hidden = true;
    modalCb = null;
  }

  function resetStep1() {
    askModal({
      ico: '🍄', title: '마을을 처음부터?',
      text: '지금까지 지은 집과 자라던 작물이 모두 사라져요.',
      ok: '다음', cancel: '그만두기',
      onOk: resetStep2
    });
  }
  function resetStep2() {
    askModal({
      ico: '⚠️', title: '정말 지울까요?',
      text: '되돌릴 수 없어요. 저장된 마을이 완전히 사라집니다.',
      ok: '네, 초기화', cancel: '취소', danger: true,
      onOk: doReset
    });
  }
  function doReset() {
    closeModal();
    try {
      Object.keys(STORE).forEach(function (k) { localStorage.removeItem(STORE[k]); });
    } catch (e) { /* ignore */ }
    S = defaults();
    clearing = false; placing = null; movingFrom = null; selected = null;
    resList.forEach(function (r) { r.el.remove(); });
    resList = [];
    renderAll();
    syncResidents();
    hideHint();
    closeSheet();
    toast('마을을 새로 시작했어요 🌱');
  }

  /* ─────────── 이벤트 연결 ─────────── */
  function bind() {
    $('grid').addEventListener('click', function (e) {
      var b = e.target.closest('.tile');
      if (!b) return;
      var i = parseInt(b.dataset.i, 10);
      // 타일 오른쪽 위 ✕ 배지를 누르면 '비우기' 확인
      if (clearing && e.target.closest('.xmark')) { askClear(i); return; }
      onTile(i);
    });

    $('sheetBody').addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      var i = b.dataset.i === '' ? null : parseInt(b.dataset.i, 10);
      handleAct(b.dataset.act, i);
    });

    $('sheetClose').addEventListener('click', closeSheet);
    $('backdrop').addEventListener('click', closeSheet);

    $('questClaim').addEventListener('click', claimQuest);

    $('soundBtn').addEventListener('click', function () {
      S.muted = !S.muted;
      save();
      renderHUD();
      if (!S.muted) sfx('pop');
    });

    $('resetBtn').addEventListener('click', resetStep1);

    $('clearBtn').addEventListener('click', function () {
      setTidy(!clearing);
    });
    $('tidyDone').addEventListener('click', function () { setTidy(false); });

    $('buildBtn').addEventListener('click', function () {
      if (placing) { placing = null; hideHint(); renderHUD(); refreshMarks(); return; }
      if (clearing) { setTidy(false); }
      clearing = false;
      refreshMarks();
      openBuildSheet(null);
    });

    $('potionBtn').addEventListener('click', function () {
      var body = '<div class="note">🧪 물약은 <b>자라고 있는 밭</b>을 눌러 쓰면 작물이 바로 완성돼요. 물약 공방에서 45초마다 하나씩 만들어져요.</div>';
      body += '<div class="stat-grid"><div class="stat"><span>가진 물약</span><b>' + S.potions + '<small>개</small></b></div><div class="stat"><span>물약 공방</span><b>' + countType('lab') + '<small>곳</small></b></div></div>';
      body += row({ ico: '🌱', title: '자라는 밭 찾기', desc: '밭을 눌러 물약을 써 보세요', go: '알겠어요', act: 'close' });
      openSheet('🧪', '반짝 물약', '작물을 바로 키워요', body);
    });

    $('infoBtn').addEventListener('click', openInfoSheet);
    $('happyPill').addEventListener('click', openInfoSheet);

    $('modalCancel').addEventListener('click', closeModal);
    $('modalOk').addEventListener('click', function () {
      var cb = modalCb;
      if (cb) { modalCb = null; cb(); } else closeModal();
    });
    $('modalWrap').addEventListener('click', function (e) {
      if (e.target === $('modalWrap')) closeModal();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeSheet(); closeModal(); }
    });

    window.addEventListener('resize', function () { fitGrid(); });
    window.addEventListener('orientationchange', function () { setTimeout(fitGrid, 120); });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { renderAll(); syncResidents(); }
    });
  }

  /* ─────────── 시작 ─────────── */
  function addButterflies() {
    var v = $('village');
    var spots = [[16, 26, 0], [72, 34, 1.6], [48, 20, 3.1]];
    spots.forEach(function (s) {
      var b = document.createElement('span');
      b.className = 'butterfly';
      b.textContent = '🦋';
      b.style.left = s[0] + '%';
      b.style.top = s[1] + '%';
      b.style.animationDelay = s[2] + 's';
      v.appendChild(b);
    });
  }
  function boot() {
    S = load();

    // 4×4·5×5 저장값을 7×7로 넓힌 경우: 새 마을을 바로 저장해 둬요.
    var widened = migrated;
    if (widened) { save(); migrated = false; }

    var lastSeen = 0;
    try { lastSeen = parseInt(localStorage.getItem(STORE.seen) || '0', 10) || 0; } catch (e) { lastSeen = 0; }

    bind();
    try {
      if (localStorage.getItem(STORE.tidytip) !== 'done') $('clearBtn').classList.add('tip');
    } catch (e) { /* ignore */ }
    renderAll();
    fitGrid();
    syncResidents();
    startLoops();
    setTimeout(fitGrid, 60);
    addButterflies();

    try { localStorage.setItem(STORE.seen, String(Date.now())); } catch (e) { /* ignore */ }

    if (clearing) refreshMarks();

    // 다시 왔을 때: 그동안 익은 것 안내
    setTimeout(function () {
      if (widened) { toast('🌱 마을이 넓어졌어요! 7×7 49칸이 됐어요'); return; }
      if (!lastSeen) { toast('🍄 쩡쩡빌리지에 오신 걸 환영해요!'); return; }
      var gap = Date.now() - lastSeen;
      if (gap < 60000) return;
      var breads = 0, pots = 0;
      for (var i = 0; i < S.tiles.length; i++) {
        var t = S.tiles[i];
        if (t.t === 'bakery') breads += bakeReady(t);
        if (t.t === 'lab') pots += potionReady(t);
      }
      var msg = [];
      if (breads > 0) msg.push('빵 ' + breads + '개');
      if (pots > 0) msg.push('물약 ' + pots + '개');
      if (msg.length) toast('다녀오신 사이 ' + msg.join(' · ') + '가 준비됐어요');
    }, 500);

    setInterval(tick, 400);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
