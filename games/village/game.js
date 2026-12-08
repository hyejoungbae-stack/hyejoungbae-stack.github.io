/* 쩡쩡빌리지 ─ 숲속 힐링 마을 미니앱 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  /* ─────────── 상수 ─────────── */
  var GRID_SIZE = 13, TILE_N = GRID_SIZE * GRID_SIZE;
  var BRIDGE_COL = (GRID_SIZE - 1) / 2;   // 13칸의 정중앙 열 = 6
  var STORE = {
    tiles: 'jv.tiles',
    res: 'jv.res',
    quest: 'jv.quest',
    stats: 'jv.stats',
    pref: 'jv.pref',
    seen: 'jv.seen',
    tidytip: 'jv.tidytip',
    bridge: 'jv.bridge'
  };

  /* ─────────── 다리 건너편 & 광산 ─────────── */
  var AREA_UNLOCK_LV = 25;      // 다리 건너편이 열리는 레벨
  var MINE_MS = 40000;          // 광산에 광석 하나가 쌓이는 시간
  var ORE_MAX = 4;              // 가만히 둬도 쌓이는 최대 광석
  var SWING_MAX = 6;            // 곡괭이 6번 = 광석 1개
  var GEM_MS = 70000, GEM_MAX = 2;
  var MINE_LV_MAX = 8;
  var VIEW_KEY = 'jv.view';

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

  /* 다리 건너편에서만 지을 수 있는 시설 */
  var BRIDGE_BUILDS = {
    plot:    { name: '새 밭',       emoji: '🌱', gold: 8,   berry: 0, note: '작물을 심을 수 있어요' },
    shelter: { name: '광부 쉼터',   emoji: '🏚️', gold: 70,  berry: 1, note: '광부 +2명 · 채굴 보상 +12%' },
    gem:     { name: '보석 세공소', emoji: '💎', gold: 110, berry: 2, note: '70초마다 세공 보석이 나와요' },
    forge:   { name: '대장간',      emoji: '🔥', gold: 130, berry: 2, note: '채굴 보상 +20% · 업그레이드 할인' },
    lantern: { name: '랜턴',        emoji: '🏮', gold: 26,  berry: 0, note: '행복도 +5 · 광산이 밝아져요' },
    rock:    { name: '바위 정원',   emoji: '🪨', gold: 16,  berry: 0, note: '행복도 +1 · 광부들의 쉼터' },
    pine:    { name: '바위 소나무', emoji: '🌲', gold: 34,  berry: 0, note: '행복도 +3 · 언덕의 그늘' }
  };
  var BRIDGE_BUILD_ORDER = ['plot', 'shelter', 'gem', 'forge', 'lantern', 'rock', 'pine'];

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

  /* 다리 건너편: 바위·언덕·반짝 광맥의 새 구역.
     13×13 한가운데(row 6, col 6)에 반짝 광산, 맨 윗줄 정중앙(col 6)에 본마을로 돌아가는 다리 입구. */
  function bridgeDefaults() {
    var tiles = [], i;
    for (i = 0; i < TILE_N; i++) tiles.push({ t: 'stone' });
    var put = function (r, c, tile) { tiles[r * GRID_SIZE + c] = tile; };
    // 위쪽 가운데: 본마을 나무 다리와 이어지는 입구
    put(0, BRIDGE_COL, { t: 'bridge' });
    // 가장자리를 두르는 바위 언덕
    [[0, 0], [0, 1], [0, 11], [0, 12], [1, 1], [1, 11],
     [11, 1], [11, 11], [12, 0], [12, 1], [12, 11], [12, 12]]
      .forEach(function (p) { put(p[0], p[1], { t: 'rock' }); });
    // 광산 위쪽의 반짝 광맥 바위
    put(4, 5, { t: 'vein' });
    put(4, 7, { t: 'vein' });
    // 광산을 감싸는 바위 소나무
    put(8, 4, { t: 'pine' });
    put(8, 8, { t: 'pine' });
    // 한가운데 반짝 광산 (철거 불가 랜드마크)
    put(6, 6, { t: 'mine' });
    return tiles;
  }

  function defaults() {
    var tiles = [], i;
    for (i = 0; i < TILE_N; i++) tiles.push({ t: 'grass' });
    var put = function (r, c, tile) { tiles[r * GRID_SIZE + c] = tile; };

    // 위쪽 중앙에 버섯 집 한 채, 양옆에 빈 밭 두 칸
    put(1, BRIDGE_COL - 1, { t: 'plot' });
    put(1, BRIDGE_COL, { t: 'house', col: 0 });
    put(1, BRIDGE_COL + 1, { t: 'plot' });
    // 집 뒤 꽃 한 송이와 마을을 감싸는 나무들
    put(0, BRIDGE_COL, { t: 'flower' });
    put(0, 3, { t: 'tree' });
    put(0, 9, { t: 'tree' });
    put(2, 3, { t: 'flower' });
    put(2, 9, { t: 'flower' });
    // 가운데 들판을 채우는 나무들
    put(4, 2, { t: 'tree' });
    put(4, 10, { t: 'tree' });
    put(6, 3, { t: 'tree' });
    // 아래쪽 연못과 연못가 나무
    put(9, 3, { t: 'water' });
    put(9, 4, { t: 'water' });
    put(10, 3, { t: 'water' });
    put(10, 4, { t: 'water' });
    put(8, 2, { t: 'tree' });
    put(10, 2, { t: 'tree' });
    put(8, 10, { t: 'tree' });
    put(10, 9, { t: 'tree' });
    // 맨 아랫줄은 시냇물, 가운데는 나무 다리
    for (i = 0; i < GRID_SIZE; i++) {
      put(GRID_SIZE - 1, i, { t: i === BRIDGE_COL ? 'bridge' : 'water' });
    }

    return {
      tiles: tiles,
      bridge: {
        tiles: bridgeDefaults(),
        mine: { at: Date.now(), swings: 0, pile: 0, lv: 1, ore: 0, mined: 0, goldGot: 0 }
      },
      gold: 60, berry: 3, xp: 0, lv: 1, potions: 0,
      quest: { idx: 0, base: 0 },
      stats: { harvest: 0, bread: 0, planted: 0, bluePlanted: 0, built: 0, potionsMade: 0, cleared: 0 },
      muted: false
    };
  }

  /* 예전에 저장된 작은 마을(4×4 16칸 · 5×5 25칸 · 7×7 49칸 …)을 13×13(169칸)로 넓혀요.
     저장된 건물·밭·작물·나무는 하나도 잃지 않고 13×13 안쪽 가운데로 그대로 옮기고,
     새로 생긴 둘레는 빈 풀밭으로 둬요.
     맨 아랫줄은 새 시냇물(행 12)이 되고, 나무 다리는 정중앙 열(col 6)에 놓여요. */
  function migrateTiles(old, oldSize) {
    var out = [], i, r, c, t;
    for (i = 0; i < TILE_N; i++) out.push({ t: 'grass' });

    // 예전 마을의 맨 아랫줄이 시냇물이면 그 줄은 새 시냇물로 대신해요.
    var rows = oldSize, cols = oldSize, wet = 0;
    for (c = 0; c < oldSize; c++) {
      var b = old[(oldSize - 1) * oldSize + c];
      if (!b || b.t === 'water' || b.t === 'bridge') wet++;
    }
    if (rows > 1 && wet >= oldSize - 1) rows -= 1;
    if (rows > GRID_SIZE - 1) rows = GRID_SIZE - 1;
    if (cols > GRID_SIZE) cols = GRID_SIZE;

    // 시냇물 줄을 뺀 12줄 안에서 가운데로 맞춰요.
    var rowOff = Math.max(0, Math.floor((GRID_SIZE - 1 - rows) / 2));
    var colOff = Math.max(0, Math.floor((GRID_SIZE - cols) / 2));

    for (r = 0; r < rows; r++) {
      for (c = 0; c < cols; c++) {
        t = old[r * oldSize + c];
        if (!t || typeof t.t !== 'string') t = { t: 'grass' };
        if (t.t === 'water' || t.t === 'bridge') t = { t: 'grass' };
        out[(r + rowOff) * GRID_SIZE + (c + colOff)] = t;
      }
    }
    for (c = 0; c < GRID_SIZE; c++) {
      out[(GRID_SIZE - 1) * GRID_SIZE + c] = { t: c === BRIDGE_COL ? 'bridge' : 'water' };
    }
    return out;
  }

  /* 예전 다리 건너편(7×7 49칸 등) 저장값을 13×13으로 넓혀요.
     지은 시설은 가운데로 그대로 옮기고, 다리 입구는 맨 윗줄 정중앙(0,6),
     반짝 광산은 한가운데(6,6)로 다시 놓아요. */
  function migrateBridge(old) {
    var oldSize = Math.round(Math.sqrt(old.length)) || 0;
    var out = [], i, r, c;
    for (i = 0; i < TILE_N; i++) out.push({ t: 'stone' });
    if (oldSize >= 2) {
      var rows = Math.min(oldSize, GRID_SIZE), cols = Math.min(oldSize, GRID_SIZE);
      var rowOff = Math.max(0, Math.floor((GRID_SIZE - rows) / 2));
      var colOff = Math.max(0, Math.floor((GRID_SIZE - cols) / 2));
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          var t = old[r * oldSize + c];
          if (!t || typeof t.t !== 'string') t = { t: 'stone' };
          if (t.t === 'mine' || t.t === 'bridge') t = { t: 'stone' };
          out[(r + rowOff) * GRID_SIZE + (c + colOff)] = t;
        }
      }
    }
    out[(0) * GRID_SIZE + BRIDGE_COL] = { t: 'bridge' };
    out[6 * GRID_SIZE + 6] = { t: 'mine' };
    return out;
  }

  function load() {
    var d = defaults();
    try {
      var t = JSON.parse(localStorage.getItem(STORE.tiles) || 'null');
      if (Array.isArray(t)) {
        var s = Math.round(Math.sqrt(t.length));
        if (t.length === TILE_N) d.tiles = t;
        else if (s >= 2 && s * s === t.length) {
          d.tiles = migrateTiles(t, s);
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
      /* 다리 건너편 저장값은 따로 둬요. 없는(처음 여는) 저장이면 기본 광산 구역이 그대로 생깁니다. */
      var br = JSON.parse(localStorage.getItem(STORE.bridge) || 'null');
      if (br && typeof br === 'object') {
        if (Array.isArray(br.tiles)) {
          if (br.tiles.length === TILE_N) d.bridge.tiles = br.tiles;
          else if (br.tiles.length > 0) {
            d.bridge.tiles = migrateBridge(br.tiles);
            migrated = true;
          }
        }
        if (br.mine && typeof br.mine === 'object') {
          var m = d.bridge.mine, src = br.mine;
          if (typeof src.at === 'number') m.at = src.at;
          if (typeof src.swings === 'number') m.swings = src.swings;
          if (typeof src.pile === 'number') m.pile = src.pile;
          if (typeof src.lv === 'number') m.lv = Math.max(1, Math.min(MINE_LV_MAX, src.lv));
          if (typeof src.ore === 'number') m.ore = src.ore;
          if (typeof src.mined === 'number') m.mined = src.mined;
          if (typeof src.goldGot === 'number') m.goldGot = src.goldGot;
        }
      }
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
      localStorage.setItem(STORE.bridge, JSON.stringify(S.bridge));
    } catch (e) { /* 저장 공간이 없으면 조용히 넘어감 */ }
  }

  /* ─────────── 계산 ─────────── */
  var view = 'main';   // 'main' 본마을 · 'bridge' 다리 건너편

  function tilesOf(area) { return area === 'bridge' ? S.bridge.tiles : S.tiles; }
  function T() { return tilesOf(view); }
  function inBridge() { return view === 'bridge'; }
  function unlocked() { return S.lv >= AREA_UNLOCK_LV; }
  /* 빈 터: 본마을은 풀밭, 다리 건너편은 돌땅 */
  function isEmpty(t) { return !!t && (t.t === 'grass' || t.t === 'stone'); }

  function countType(type) {
    var n = 0, lists = [S.tiles, S.bridge.tiles];
    for (var k = 0; k < lists.length; k++) {
      for (var i = 0; i < lists[k].length; i++) if (lists[k][i].t === type) n++;
    }
    return n;
  }
  function residents() { return 1 + 2 * countType('house') + 2 * countType('shelter'); }
  function happiness() {
    return countType('flower') * 4 + countType('bench') * 5 + countType('deco') * 2 +
      countType('lantern') * 5 + countType('pine') * 3 + countType('rock') * 1 + countType('vein') * 2;
  }
  function bonus() { return Math.min(0.5, happiness() / 100); }
  /* Lv.25부터도 계속 자랄 수 있게, 25 이후는 한 단계가 완만하게 늘어나요. */
  function needXp(lv) {
    if (lv < AREA_UNLOCK_LV) return 30 + (lv - 1) * 20;
    return 500 + (lv - AREA_UNLOCK_LV) * 16;
  }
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

  /* ── 광산 ── */
  function mine() { return S.bridge.mine; }
  function forgeCount() { return countType('forge'); }
  function shelterCount() { return countType('shelter'); }
  function mineMul() {
    return (1 + 0.25 * (mine().lv - 1)) * (1 + 0.2 * forgeCount()) * (1 + 0.12 * Math.min(3, shelterCount()));
  }
  function mineInterval() {
    return Math.max(12000, Math.round(MINE_MS / (1 + 0.07 * (mine().lv - 1) + 0.1 * forgeCount())));
  }
  function mineTimed() {
    return Math.max(0, Math.min(ORE_MAX, Math.floor((Date.now() - (mine().at || Date.now())) / mineInterval())));
  }
  function mineReady() { return Math.min(ORE_MAX + 1, mineTimed() + (mine().pile || 0)); }
  function oreGold() { return Math.round((7 + S.lv * 0.9) * (1 + bonus()) * mineMul()); }
  function gemReady(t) {
    return Math.max(0, Math.min(GEM_MAX, Math.floor((Date.now() - (t.at || Date.now())) / GEM_MS)));
  }
  function gemGold() { return Math.round(26 * (1 + bonus()) * (1 + 0.15 * (mine().lv - 1))); }
  function mineUpCost() {
    var lv = mine().lv, disc = forgeCount() > 0 ? 0.8 : 1;
    return { gold: Math.round(120 * lv * disc), ore: lv * 2 };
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
      case 'ore': return mine().mined || 0;
      case 'mine': return mine().lv;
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

  /* ─────────── 다리 건너편 그림 ─────────── */
  function artStone() {
    return '<svg viewBox="0 0 100 100">' +
      '<g fill="#8a806a" opacity=".5"><ellipse cx="24" cy="74" rx="9" ry="3.8"/><ellipse cx="66" cy="87" rx="7" ry="3"/></g>' +
      '<g fill="#776d58" opacity=".55"><circle cx="38" cy="60" r="2.6"/><circle cx="73" cy="52" r="1.9"/><circle cx="53" cy="79" r="1.7"/><circle cx="28" cy="40" r="1.4"/></g>' +
      '<path d="M16 88c7-4 12 1 18-1s11-4 17-1" stroke="#776d58" stroke-width="2.4" fill="none" opacity=".38" stroke-linecap="round"/>' +
      '<path d="M60 24c6-2 11 1 15 5" stroke="#776d58" stroke-width="2" fill="none" opacity=".3" stroke-linecap="round"/>' +
      '<g fill="#7fae62" opacity=".75"><path d="M79 78c.8-4.8 1.9-5.8 2.8-5.8s2 1 2.8 5.8z"/></g>' +
      '</svg>';
  }

  function artRock() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="87" rx="31" ry="5.2" fill="#3d382c" opacity=".26"/>' +
      '<path d="M22 86l7-20 13-5 13 6 8 19z" fill="#857c69"/>' +
      '<path d="M30 85l6-16 9-4 10 4 6 16z" fill="#aaa08a"/>' +
      '<path d="M39 69l9-4 9 4-5 3-8-2z" fill="#c8bea6"/>' +
      '<path d="M66 86l3-9 6-2 6 3 3 8z" fill="#918873"/>' +
      '<g fill="#7fae62" opacity=".95"><path d="M18 87c.8-4.4 1.7-5.4 2.6-5.4s1.7 1 2.6 5.4z"/><path d="M77 87c.8-4.4 1.7-5.4 2.6-5.4s1.7 1 2.6 5.4z"/></g>' +
      '</svg>';
  }

  function artVein() {
    return '<svg viewBox="0 0 100 100">' +
      '<circle cx="50" cy="66" r="24" fill="url(#gGlow)" opacity=".55"/>' +
      '<ellipse cx="50" cy="87" rx="31" ry="5.2" fill="#3d382c" opacity=".26"/>' +
      '<path d="M21 86l8-23 14-5 14 7 8 21z" fill="#7d7462"/>' +
      '<path d="M29 85l6-18 10-4 11 5 7 17z" fill="#9a917c"/>' +
      '<g fill="#3fbfe8" stroke="#f0feff" stroke-width="1.1"><path d="M40 66l6.4-10 6.4 10-6.4 10z"/><path d="M59 76l5-8 5 8-5 8z"/><path d="M57 55l4.4-7 4.4 7-4.4 7z"/></g>' +
      '<g fill="#ffffff"><circle cx="46" cy="64" r="1.8"/><circle cx="63" cy="74" r="1.4"/></g>' +
      '</svg>';
  }

  function artMine() {
    return '<svg viewBox="0 0 100 100">' +
      '<circle cx="50" cy="52" r="30" fill="url(#gGlow)" opacity=".45"/>' +
      '<ellipse cx="50" cy="93" rx="42" ry="5.6" fill="#373328" opacity=".32"/>' +
      '<path d="M6 92 32 42 40 54 50 10 60 54 68 42 94 92z" fill="#4b4638"/>' +
      '<path d="M50 10 60 54 68 42 94 92 50 92z" fill="#38342a"/>' +
      '<path d="M6 92 32 42 40 54 50 10 50 92z" fill="#6b6250"/>' +
      '<path d="M20 92 33 62 40 70 46 56 46 92z" fill="#82775f"/>' +
      '<g fill="#3fbfe8" stroke="#eafdff" stroke-width="1"><path d="M24 66l4.6-7.4 4.6 7.4-4.6 7.4z"/><path d="M66 52l3.8-6 3.8 6-3.8 6z"/><path d="M46 32l3.4-5.4 3.4 5.4-3.4 5.4z"/></g>' +
      '<circle cx="50" cy="82" r="19" fill="url(#gGlow)" opacity=".55"/>' +
      '<path d="M39 92V79a11 11 0 0 1 22 0v13z" fill="#241f19"/>' +
      '<path d="M40 92V79a10 10 0 0 1 20 0" fill="none" stroke="#8f8266" stroke-width="2.8"/>' +
      '<g fill="#6d4527"><rect x="34" y="75" width="4.4" height="17" rx="1.6"/><rect x="61.6" y="75" width="4.4" height="17" rx="1.6"/><rect x="32" y="71" width="36" height="5" rx="2"/></g>' +
      '<g fill="#c2965a"><rect x="35.2" y="74" width="2.4" height="18" rx="1"/><rect x="62.8" y="74" width="2.4" height="18" rx="1"/></g>' +
      '<g fill="#ffe9a0"><circle cx="14" cy="40" r="1.8"/><circle cx="86" cy="34" r="1.5"/><circle cx="18" cy="74" r="1.2"/></g>' +
      '</svg>';
  }

  function artPine() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="90" rx="26" ry="5" fill="#5e6b52" opacity=".18"/>' +
      '<path d="M47 90V62h6v28z" fill="#8a643f"/>' +
      '<path d="M50 7 34 40h10L29 62h14L25 80h50L61 62h14L57 40h10z" fill="#5f9a66"/>' +
      '<path d="M50 7 34 40h10L29 62h14L25 80h25z" fill="#71ac74"/>' +
      '<g fill="#cfeab6" opacity=".8"><circle cx="41" cy="45" r="2"/><circle cx="58" cy="70" r="1.8"/><circle cx="46" cy="74" r="1.4"/></g>' +
      '</svg>';
  }

  function artLantern() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="90" rx="24" ry="4.6" fill="#5e584a" opacity=".16"/>' +
      '<circle cx="50" cy="38" r="17" fill="url(#gGlow)" opacity=".8"/>' +
      '<rect x="47" y="50" width="6" height="40" rx="3" fill="#8a6b46"/>' +
      '<rect x="38" y="24" width="24" height="26" rx="8" fill="#ffd98a" stroke="#b4793f" stroke-width="2.2"/>' +
      '<path d="M42 24v26M58 24v26" stroke="#d69a4c" stroke-width="1.5" opacity=".8"/>' +
      '<path d="M44 17h12l-2 7H46z" fill="#b4793f"/>' +
      '<circle cx="50" cy="37" r="3.6" fill="#fff6c9"/>' +
      '<g fill="#8cc96c" opacity=".9"><path d="M28 88c1-5 2-6 3-6s2 1 3 6z"/><path d="M68 88c1-5 2-6 3-6s2 1 3 6z"/></g>' +
      '</svg>';
  }

  function artShelter() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="90" rx="32" ry="5.2" fill="#5e584a" opacity=".18"/>' +
      '<path d="M18 88V52l32-16 32 16v36z" fill="#b6ac95"/>' +
      '<path d="M14 54 50 32l36 22-4 6-32-19-32 19z" fill="#8d6544"/>' +
      '<path d="M42 88V70a8 8 0 0 1 16 0v18z" fill="#6d5334"/>' +
      '<rect x="25" y="60" width="12" height="12" rx="3" fill="#ffe6a8" stroke="#a98a55" stroke-width="1.6"/>' +
      '<g stroke="#5f4a30" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M71 88V62"/><path d="M65 69l6-8 6 6"/></g>' +
      '<circle cx="71" cy="60" r="2.4" fill="#8ce0ff"/>' +
      '</svg>';
  }

  function artGem() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="90" rx="32" ry="5.2" fill="#5e584a" opacity=".18"/>' +
      '<rect x="20" y="46" width="60" height="42" rx="10" fill="url(#gCream)"/>' +
      '<path d="M13 48h74l-9-14H22z" fill="#7f6fb8"/>' +
      '<path d="M29 62l10-14 10 14-10 14z" fill="#8ce0ff"/>' +
      '<path d="M29 62l10-14 10 14z" fill="#c9f3ff"/>' +
      '<path d="M57 71l6-9 6 9-6 9z" fill="#f0a6d8"/>' +
      '<rect x="40" y="80" width="20" height="8" rx="3" fill="#a9743f"/>' +
      '<g fill="#ffe98a"><circle cx="23" cy="40" r="1.6"/><circle cx="78" cy="38" r="1.4"/></g>' +
      '</svg>';
  }

  function artForge() {
    return '<svg viewBox="0 0 100 100">' +
      '<ellipse cx="50" cy="90" rx="32" ry="5.2" fill="#5e584a" opacity=".18"/>' +
      '<path d="M22 88V54l28-12 28 12v34z" fill="#a89c86"/>' +
      '<path d="M18 56 50 40l32 16-3 5-29-13-29 13z" fill="#6f5a44"/>' +
      '<rect x="33" y="64" width="19" height="17" rx="4" fill="#4d4336"/>' +
      '<path d="M35 79c3-8 9-11 16-11v11z" fill="#f08a3c"/>' +
      '<path d="M39 79c2-5 6-6 10-6v6z" fill="#ffd15c"/>' +
      '<g fill="#5c5142"><path d="M59 74h17v4H59z"/><path d="M64 78h8v5h-8z"/><path d="M61 83h14v4H61z"/></g>' +
      '<path d="M72 62l6 9" stroke="#7d7261" stroke-width="2.6" stroke-linecap="round"/>' +
      '</svg>';
  }

  function artFor(t) {
    switch (t.t) {
      case 'grass': return artGrass();
      case 'stone': return artStone();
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
      case 'rock': return artRock();
      case 'vein': return artVein();
      case 'pine': return artPine();
      case 'lantern': return artLantern();
      case 'shelter': return artShelter();
      case 'gem': return artGem();
      case 'forge': return artForge();
      case 'mine': return artMine();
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
    else if (name === 'dig') { tone(160, 0.06, 'square', 0.04); tone(110, 0.1, 'triangle', 0.03, 0.03); }
    else if (name === 'gem') { tone(1047, 0.09, 'triangle', 0.045); tone(1319, 0.14, 'sine', 0.04, 0.08); }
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
    var t = T()[i], el = els[i];
    if (!el) return;
    var sig = t.t;
    if (t.t === 'crop') sig += '|' + t.c + '|' + stageOf(t);
    if (t.t === 'house') sig += '|' + (t.col || 0);
    el.className = 'tile t-' + t.t;
    if (el.dataset.sig !== sig) {
      el.querySelector('.art').innerHTML = artFor(t);
      el.dataset.sig = sig;
    }
    if (['crop', 'bakery', 'lab', 'gem', 'mine'].indexOf(t.t) < 0) {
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
      case 'stone': return '돌땅 · 지을 수 있어요';
      case 'rock': return '바위';
      case 'vein': return '반짝 광맥';
      case 'pine': return '바위 소나무';
      case 'lantern': return '랜턴';
      case 'shelter': return '광부 쉼터';
      case 'gem': return '보석 세공소';
      case 'forge': return '대장간';
      case 'mine': return '반짝 광산';
      default: return '빈 터';
    }
  }

  function renderGrid() {
    var grid = $('grid');
    var list = T();
    if (grid.children.length !== list.length) {
      var html = '';
      for (var i = 0; i < list.length; i++) {
        html += '<button type="button" class="tile" data-i="' + i + '"><span class="art"></span><span class="badge"></span></button>';
      }
      grid.innerHTML = html;
      els = [].slice.call(grid.children);
    }
    for (var j = 0; j < list.length; j++) renderTile(j);
    refreshMarks();
  }

  function removable(t) {
    return ['house', 'bakery', 'lab', 'flower', 'bench', 'deco', 'tree', 'plot', 'crop',
      'rock', 'vein', 'pine', 'lantern', 'shelter', 'gem', 'forge'].indexOf(t.t) >= 0;
  }
  function movable(t) {
    return removable(t);
  }

  /* 정리 모드: 옮길 수 있는 타일에 빨간 ✕ 배지를 붙이고,
     고른 타일은 파란 테두리, 옮겨 놓을 빈 터는 초록 테두리와 ＋로 표시해요. */
  function refreshMarks() {
    var v = $('village');
    if (v) v.classList.toggle('tidy', !!clearing);
    var list = T();
    for (var i = 0; i < list.length; i++) {
      var el = els[i], t = list[i];
      if (!el || !t) continue;
      var can = !!clearing && removable(t);
      var isSel = !!clearing && selected === i;
      var isTarget = !!clearing && selected != null && isEmpty(t);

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
      el.classList.toggle('glow', !!placing && isEmpty(t));
      el.classList.toggle('placing', !!placing && isEmpty(t));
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
    if (selected != null && T()[selected]) {
      txt = '<b>' + labelFor(T()[selected]) + '</b> 선택 · 옮길 빈 터를 누르거나 비우기로 치우세요';
    } else {
      txt = '옮길 건물·밭을 누르고 빈 터를 누르면 옮겨져요 · ✕는 비우기(절반 환불)';
    }
    $('tidyText').innerHTML = txt;
    // 고른 건물을 작은 ✕ 대신 손가락으로 편하게 비울 수 있는 버튼
    var tc = $('tidyClear');
    if (tc) tc.hidden = !(selected != null && T()[selected] && removable(T()[selected]));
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
    $('oreChip').hidden = !unlocked();
    $('oreVal').textContent = mine().ore || 0;
    $('happyVal').textContent = happiness() + (bonus() > 0 ? ' · +' + Math.round(bonus() * 100) + '%' : '');
    $('soundBtn').textContent = S.muted ? '🔇' : '🔊';
    $('soundBtn').classList.toggle('off', S.muted);
    renderAreaSwitch();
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

  /* 🏡 본마을 ↔ 🌉 다리 건너편 전환 알약 */
  function renderAreaSwitch() {
    var sw = $('areaSwitch');
    if (!sw) return;
    var ok = unlocked();
    $('asMain').classList.toggle('on', !inBridge());
    $('asBridge').classList.toggle('on', inBridge());
    $('asLock').hidden = ok;
    $('asBridge').classList.toggle('locked', !ok);
    sw.classList.toggle('open', ok);
    $('asBridge').setAttribute('aria-label', ok ? '다리 건너편으로' : '다리 건너편 · Lv.25에 열려요');
  }

  function lockNotice() {
    sfx('no');
    toast('🔒 Lv.' + AREA_UNLOCK_LV + '가 되면 다리 건너편 새 영역과 광산이 열려요! (현재 Lv.' + S.lv + ')');
  }

  function setView(v, quiet) {
    if (v === 'bridge' && !unlocked()) { lockNotice(); return; }
    var changed = v !== view;
    view = v;
    placing = null;
    clearing = false;
    selected = null;
    movingFrom = null;
    hideHint();
    closeSheet();
    try { sessionStorage.setItem(VIEW_KEY, v); } catch (e) { /* ignore */ }
    $('village').classList.toggle('at-bridge', v === 'bridge');
    $('grid').classList.toggle('at-bridge', v === 'bridge');
    renderGrid();
    renderHUD();
    fitGrid();
    if (changed && !quiet) {
      if (v === 'bridge') toast('🌉 다리 건너편 · ⛏️ 반짝 광산에 들러 보세요');
      else toast('🏡 본마을로 돌아왔어요');
      sfx('pop');
    }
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
    var list = T();
    for (var i = 0; i < list.length; i++) {
      var t = list[i], el = els[i];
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
          if (n > 0) { b.className = 'badge on gold'; b.textContent = '빵' + n; }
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
          if (p > 0) { b.className = 'badge on mint'; b.textContent = '물약' + p; }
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
      } else if (t.t === 'mine') {
        var ore = mineReady();
        if (b) {
          if (ore > 0) { b.className = 'badge on gold'; b.textContent = '광석' + ore; }
          else {
            var mw = Math.ceil((mineInterval() - (now - (mine().at || now))) / 1000);
            b.className = 'badge on';
            b.textContent = mw + '초';
          }
        }
        el.classList.toggle('ripe', ore > 0);
        if (!el.querySelector('.spark')) {
          var msp = document.createElement('span');
          msp.className = 'spark';
          msp.textContent = '✨';
          el.appendChild(msp);
        }
      } else if (t.t === 'gem') {
        var gn = gemReady(t);
        if (b) {
          if (gn > 0) { b.className = 'badge on mint'; b.textContent = '세공' + gn; }
          else {
            var gw = Math.ceil((GEM_MS - (now - (t.at || now))) / 1000);
            b.className = 'badge on';
            b.textContent = gw + '초';
          }
        }
        el.classList.toggle('ripe', gn > 0);
      } else if (t.t === 'bridge') {
        if (b) {
          if (!unlocked()) { b.className = 'badge on'; b.textContent = '🔒25'; }
          else { b.className = 'badge on gold'; b.textContent = inBridge() ? '🏡' : '🌉'; }
        }
      }
    }
  }

  /* ─────────── 주민 ─────────── */
  var resList = [];
  /* 주민이 걸어 다니는 범위: 13×13 마을 땅(격자) 안쪽의 % 좌표.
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
     작은 폰(360×640)에서도 하늘·울타리·13×13 격자·하단 독이 스크롤 없이 한 화면에 들어오도록,
     격자 한 칸 크기를 '가로'와 '세로' 양쪽에서 계산해 둘 중 작은 값으로 맞춥니다.
     13×13(169칸)에서는 한 칸이 24~27px로 작아지므로, 타일 안의 글자·배지·✕·＋ 크기도
     --tile 값을 따라 함께 줄어들게 CSS가 맞춰 두었어요. */
  function fitGrid() {
    var v = $('village'), field = $('field'), w = $('gridWrap'), g = $('grid');
    if (!v || !field || !w || !g) return;
    var cs = getComputedStyle(field);
    var gc = getComputedStyle(g);
    var gap = parseFloat(gc.columnGap || gc.gap) || 2;
    var lines = GRID_SIZE - 1;
    var availW = field.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    var availH = field.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
    // 13칸 + 사이 간격 12개가 들어가는 한 칸 크기
    var size = Math.floor(Math.min((availW - lines * gap) / GRID_SIZE, (availH - lines * gap) / GRID_SIZE, 46));
    size = Math.max(10, size);
    var side = Math.round(size * GRID_SIZE + gap * lines);
    w.style.width = side + 'px';
    v.style.setProperty('--gridH', side + 'px');
    // 타일 안쪽 배지·✕·＋·주민 크기가 이 값을 따라 줄어들어요.
    v.style.setProperty('--tile', size + 'px');

    // 주민이 걷는 범위를 13×13 격자(마을 땅) 안쪽으로 맞춰요. 시냇물 줄에는 들어가지 않아요.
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

  function buildDef(type) {
    return BRIDGE_BUILDS[type] || BUILDS[type] || null;
  }
  function buildOrder() { return inBridge() ? BRIDGE_BUILD_ORDER : BUILD_ORDER; }

  function openBuildSheet(i) {
    var body = '<div class="pick-wrap"><div class="pick-scroll"><div class="pick-grid">';
    var order = buildOrder();
    for (var k = 0; k < order.length; k++) {
      var key = order[k], def = buildDef(key);
      if (!def) continue;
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
    openSheet('🏗️', '무엇을 지을까요?', inBridge() ? '광산 구역에 어울리는 시설' : (i == null ? '빈 터를 눌러도 지을 수 있어요' : '마을을 조금씩 채워 보세요'), body);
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
    var t = T()[i], c = CROPS[t.c];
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
    var t = T()[i], n = bakeReady(t);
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
    var t = T()[i], n = potionReady(t);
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
    var t = T()[i];
    var info = {
      flower: ['🌸', '꽃밭', '행복도 +4 · 수확 보너스가 올라가요'],
      bench: ['🪵', '나무벤치', '행복도 +5 · 주민들이 쉬어 가요'],
      deco: ['🍄', '꾸미기 버섯', '행복도 +2 · 마을이 아기자기해져요'],
      tree: ['🌳', '나무', '그늘을 만들어 주는 나무예요'],
      rock: ['🪨', '바위 정원', '행복도 +1 · 광부들이 앉아 쉬어 가요'],
      vein: ['💎', '반짝 광맥', '광산으로 이어지는 반짝이는 광맥이에요'],
      pine: ['🌲', '바위 소나무', '행복도 +3 · 언덕을 지켜 주는 소나무예요'],
      lantern: ['🏮', '랜턴', '행복도 +5 · 밤이면 광산 길을 밝혀요']
    }[t.t] || ['🌿', '마을', '아늑한 마을 풍경'];
    var body = '<div class="note">' + info[2] + ' · 지금 마을 행복도는 <b>' + happiness() + '</b>예요.</div>';
    body += row({ ico: info[0], title: info[1], desc: '정리 모드에서 옮기거나 비울 수 있어요', go: '확인', act: 'close' });
    openSheet(info[0], info[1], '마을을 예쁘게 꾸며요', body);
  }

  function openNatureSheet(i) {
    var t = T()[i];
    if (t.t === 'bridge') { openBridgeSheet(); return; }
    var body = '<div class="note">💧 맑은 시냇물이 졸졸~ 물고기가 노닐어요. 이 터는 지을 수 없어요.</div>';
    body += row({ ico: '😌', title: '잠깐 쉬어 가기', desc: '물소리를 들으며 한숨 돌려요', go: '좋아요', act: 'close' });
    openSheet('💧', '시냇물', '쩡쩡빌리지의 작은 쉼터', body);
  }

  /* ─────────── 나무 다리 · 구역 전환 ─────────── */
  function openBridgeSheet() {
    if (!unlocked()) { lockNotice(); return; }
    var toBridge = !inBridge();
    var body = '<div class="note">' + (toBridge
      ? '🪵 물 위의 나무 다리를 건너면 <b>다리 건너편</b>에 반짝 광산이 있어요.'
      : '🪵 이 다리를 건너면 버섯 집과 밭이 있는 <b>본마을</b>로 돌아가요.') + '</div>';
    body += row({
      ico: toBridge ? '🌉' : '🏡',
      title: toBridge ? '다리 건너편으로 건너가기' : '본마을로 돌아가기',
      desc: toBridge ? '바위 언덕과 ⛏️ 반짝 광산이 기다려요' : '주민들이 걷고 작물이 자라는 마을',
      go: '건너가기', act: 'cross', hot: true
    });
    body += row({ ico: '⛏️', title: '광산 Lv.' + mine().lv, desc: '가진 광석 ' + (mine().ore || 0) + '개 · 지금 캘 광석 ' + mineReady() + '개', go: '확인', act: 'close' });
    openSheet('🌉', '나무 다리', '본마을 ↔ 다리 건너편', body);
  }

  /* ─────────── ⛏️ 반짝 광산 ─────────── */
  function openMineSheet(i) {
    var m = mine();
    var ready = mineReady();
    var iv = mineInterval();
    var left = Math.ceil(Math.max(0, iv - ((Date.now() - (m.at || Date.now())) % iv)) / 1000);
    var up = mineUpCost();
    var maxed = m.lv >= MINE_LV_MAX;
    var canUp = !maxed && S.gold >= up.gold && (m.ore || 0) >= up.ore;
    var keep = $('sheet').hidden ? 0 : $('sheet').scrollTop;
    var body = '<div class="note slim">⛏️ <b>톡톡 ' + SWING_MAX + '번 = 광석 1개</b> · ' +
      Math.round(iv / 1000) + '초마다 최대 ' + ORE_MAX + '개 · 가끔 <b>반짝 물약</b>도!</div>';
    body += row({
      ico: '💎', title: ready > 0 ? '광석 ' + ready + '개 캐기' : '아직 캘 광석이 없어요',
      desc: ready > 0 ? '골드 ' + (oreGold() * ready) + '💰 + 광석 ' + ready + '개' : '다음 광석까지 ' + left + '초 · 곡괭이로 더 빨리',
      go: ready > 0 ? '캐기' : left + '초', act: ready > 0 ? 'minecollect' : 'close', i: i,
      hot: ready > 0, disabled: ready <= 0
    });
    body += row({
      ico: '⛏️', title: '곡괭이 두드리기',
      desc: '두드린 횟수 ' + (m.swings || 0) + '/' + SWING_MAX + ' · ' + (SWING_MAX - (m.swings || 0)) + '번 더 두드리면 광석 1개',
      go: '톡!', act: 'mineswing', i: i, hot: true
    });
    body += row({
      ico: '🔧', title: maxed ? '광산 최고 등급' : '광산 업그레이드 Lv.' + m.lv + ' → Lv.' + (m.lv + 1),
      desc: maxed ? '더 이상 올릴 수 없어요' : (canUp ? '보상 +25% · 광석이 더 빨리 쌓여요' : '모자라요 · 광석 ' + (m.ore || 0) + '/' + up.ore + '개'),
      go: maxed ? '완료' : up.gold + '💰 ' + up.ore + '💎',
      act: maxed ? 'close' : 'mineup', i: i, disabled: !canUp, hot: canUp
    });
    body += '<div class="stat-grid">' +
      '<div class="stat"><span>가진 광석</span><b>' + (m.ore || 0) + '<small>개</small></b></div>' +
      '<div class="stat"><span>광산 등급</span><b>Lv.' + m.lv + '<small> / ' + MINE_LV_MAX + '</small></b></div>' +
      '<div class="stat"><span>광석 한 개</span><b>' + oreGold() + '<small>💰</small></b></div>' +
      '<div class="stat"><span>캔 광석</span><b>' + (m.mined || 0) + '<small>개</small></b></div>' +
      '</div>';
    openSheet('⛏️', '반짝 광산', '톡톡 두드려 광석을 캐요', body);
    $('sheet').scrollTop = keep;
  }

  function openGemSheet(i) {
    var t = T()[i], n = gemReady(t);
    var left = Math.ceil(Math.max(0, GEM_MS - ((Date.now() - (t.at || Date.now())) % GEM_MS)) / 1000);
    var body = '<div class="note">💎 ' + Math.round(GEM_MS / 1000) + '초마다 반짝 광석을 갈아 <b>세공 보석</b>을 만들어요. 최대 ' + GEM_MAX + '개까지 쌓여요.</div>';
    body += row({
      ico: '💎', title: n > 0 ? '세공 보석 ' + n + '개 받기' : '아직 가는 중',
      desc: n > 0 ? '골드 ' + (gemGold() * n) + '💰' : '다음 세공까지 ' + left + '초',
      go: n > 0 ? '받기' : left + '초', act: n > 0 ? 'gem' : 'close', i: i,
      hot: n > 0, disabled: n <= 0
    });
    openSheet('💎', '보석 세공소', '광석이 반짝이는 보석으로', body);
  }

  function openShelterSheet(i) {
    var body = '<div class="note">🏚️ 광부 쉼터 하나마다 <b>광부 2명</b>이 지내요. 광부가 많을수록 광산 채굴 보상이 올라가요(최대 3곳까지).</div>';
    body += '<div class="stat-grid"><div class="stat"><span>광부 쉼터</span><b>' + shelterCount() + '<small>곳</small></b></div>' +
      '<div class="stat"><span>채굴 보상</span><b>×' + (mineMul()).toFixed(2) + '</b></div></div>';
    body += row({ ico: '⛏️', title: '광산 가 보기', desc: '쉼터에서 쉬다가 광산으로 일하러 가요', go: '알겠어요', act: 'close' });
    openSheet('🏚️', '광부 쉼터', '광부들이 쉬어 가는 집', body);
  }

  function openForgeSheet(i) {
    var body = '<div class="note">🔥 대장간이 있으면 광석에서 나오는 <b>골드가 20% 늘고</b>, 광산 업그레이드 값이 20% 싸져요.</div>';
    body += '<div class="stat-grid"><div class="stat"><span>채굴 보상</span><b>×' + mineMul().toFixed(2) + '</b></div>' +
      '<div class="stat"><span>업그레이드</span><b>' + (forgeCount() > 0 ? '20% 할인' : '정가') + '</b></div></div>';
    body += row({ ico: '⛏️', title: '광산으로 가기', desc: '곡괭이를 새로 벼려 왔어요', go: '알겠어요', act: 'close' });
    openSheet('🔥', '대장간', '쇠를 두드려 곡괭이를 벼려요', body);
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
    if (unlocked()) {
      body += '<div class="stat-grid"><div class="stat"><span>광산 등급</span><b>Lv.' + mine().lv + '</b></div>' +
        '<div class="stat"><span>가진 광석</span><b>' + (mine().ore || 0) + '<small>개</small></b></div></div>';
    }
    body += '<div class="note"><b>노는 법</b><br>· 밭을 눌러 작물을 심고, 다 자라면 콕 눌러 수확해요.<br>· 빈 터를 눌러 집·빵집·공방을 지어요.<br>· 🚜 정리 모드에서 옮기거나 비울 수 있어요.<br>· 껐다 켜도 마을은 그대로, 작물은 그동안 자라 있어요.</div>';
    if (!unlocked()) {
      body += '<div class="note">🌉 <b>Lv.' + AREA_UNLOCK_LV + '</b>가 되면 물 건너 <b>다리 건너편</b>과 ⛏️ 반짝 광산이 열려요. (현재 Lv.' + S.lv + ')</div>';
    } else {
      body += '<div class="note">🌉 나무 다리를 누르거나 위의 알약으로 <b>다리 건너편</b>에 가면 ⛏️ 반짝 광산에서 광석·골드·물약을 캘 수 있어요.</div>';
    }
    body += row({ ico: '🧪', title: '가진 물약 ' + S.potions + '개', desc: '자라는 작물을 눌러 바로 완성할 수 있어요', go: '확인', act: 'close' });
    openSheet('📖', '쩡쩡빌리지', '레벨 ' + S.lv + ' · 주민 ' + residents() + '명의 마을', body);
  }

  /* ─────────── 행동 ─────────── */
  function canPlaceAt(i, type) {
    return isEmpty(T()[i]);
  }

  function placeAt(i, type) {
    var def = buildDef(type);
    if (!def) return;
    if (i == null) { startPlacing(type); return; }
    if (!canPlaceAt(i, type)) { sfx('no'); toast(inBridge() ? '빈 돌땅에만 지을 수 있어요' : '빈 풀밭에만 지을 수 있어요'); return; }
    if (!affordable(def)) { toast(lackOf(def) + '이에요'); sfx('no'); return; }
    S.gold -= def.gold;
    S.berry -= (def.berry || 0);
    var tile;
    if (type === 'plot') tile = { t: 'plot' };
    else if (type === 'house') tile = { t: 'house', col: Math.floor(Math.random() * 3) };
    else if (type === 'bakery' || type === 'lab' || type === 'gem') tile = { t: type, at: Date.now() };
    else tile = { t: type };
    T()[i] = tile;
    S.stats.built++;
    gainXp(inBridge() ? 9 : 6);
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
    T()[i] = { t: 'crop', c: kind, at: Date.now() };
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
    var t = T()[i];
    if (!t || t.t !== 'crop' || stageOf(t) < 2) return;
    var c = CROPS[t.c];
    var gold = Math.round(c.gold * (1 + bonus()));
    S.gold += gold;
    S.berry += c.berry;
    S.stats.harvest++;
    T()[i] = { t: 'plot' };
    gainXp(c.xp);
    save();
    renderAll();
    fxAtTile(i, '+' + gold + '💰' + (c.berry ? ' +' + c.berry + '🫐' : ''), 'big');
    sfx('harvest');
    toast(c.emoji + ' ' + c.name + ' 수확! +' + gold + '💰');
  }

  function collectBake(i) {
    var t = T()[i];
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
    var t = T()[i];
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
    var t = T()[i];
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

  /* ─────────── 광산 채굴 ─────────── */
  function collectMine(i) {
    var m = mine();
    var timed = mineTimed(), pile = m.pile || 0;
    var n = Math.min(ORE_MAX + 1, timed + pile);
    if (n <= 0) { sfx('no'); return; }
    if (timed > 0) m.at = (m.at || Date.now()) + timed * mineInterval();
    m.pile = 0;
    m.swings = 0;
    var gold = 0, pots = 0, k;
    for (k = 0; k < n; k++) {
      gold += oreGold();
      if (Math.random() < 0.16) pots++;
    }
    S.gold += gold;
    m.ore = (m.ore || 0) + n;
    m.mined = (m.mined || 0) + n;
    m.goldGot = (m.goldGot || 0) + gold;
    if (pots > 0) S.potions = Math.min(POTION_BAG, S.potions + pots);
    gainXp(n * 3);
    save();
    renderAll();
    fxAtTile(i, '+' + gold + '💰 +' + n + '💎' + (pots ? ' +' + pots + '🧪' : ''), 'big');
    sfx('harvest');
    toast('⛏️ 광석 ' + n + '개 캤어요! +' + gold + '💰' + (pots ? ' +' + pots + '🧪' : ''));
    openMineSheet(i);
  }

  function swingMine(i) {
    var m = mine();
    if (mineReady() >= ORE_MAX + 1) { toast('광석이 가득 찼어요 · 먼저 캐 주세요'); sfx('no'); openMineSheet(i); return; }
    m.swings = (m.swings || 0) + 1;
    var got = 0;
    if (m.swings >= SWING_MAX) {
      m.swings = 0;
      m.pile = Math.min(ORE_MAX, (m.pile || 0) + 1);
      got = 1;
    }
    sfx('dig');
    save();
    renderAll();
    if (got) {
      fxAtTile(i, '반짝! 광석 +1', 'big');
      toast('✨ 광석 1개가 나왔어요! 캐서 받아 보세요');
    }
    openMineSheet(i);
  }

  function upgradeMine(i) {
    var m = mine();
    if (m.lv >= MINE_LV_MAX) { toast('광산이 최고 등급이에요'); sfx('no'); return; }
    var up = mineUpCost();
    if (S.gold < up.gold || (m.ore || 0) < up.ore) {
      toast('골드 ' + up.gold + '💰 · 광석 ' + up.ore + '💎가 필요해요');
      sfx('no');
      return;
    }
    S.gold -= up.gold;
    m.ore -= up.ore;
    m.lv++;
    gainXp(20);
    save();
    renderAll();
    fxAtTile(i, '광산 Lv.' + m.lv + '!', 'big');
    sfx('level');
    toast('🔧 광산 Lv.' + m.lv + ' · 보상이 커졌어요');
    openMineSheet(i);
  }

  function collectGem(i) {
    var t = T()[i];
    var n = gemReady(t);
    if (n <= 0) { sfx('no'); return; }
    var gold = gemGold() * n;
    t.at = (t.at || Date.now()) + n * GEM_MS;
    S.gold += gold;
    gainXp(n * 4);
    save();
    renderAll();
    fxAtTile(i, '+' + gold + '💰', 'big');
    sfx('gem');
    closeSheet();
    toast('💎 세공 보석 ' + n + '개 · +' + gold + '💰');
  }

  function refundOf(t) {
    if (t.t === 'tree') return 6;
    if (t.t === 'rock' || t.t === 'vein' || t.t === 'pine') return 0;
    if (t.t === 'plot' || t.t === 'crop') return 0;
    var def = buildDef(t.t);
    return def ? Math.floor(def.gold / 2) : 0;
  }

  function clearTile(i) {
    var t = T()[i];
    if (!removable(t)) return;
    var back = refundOf(t);
    S.gold += back;
    T()[i] = { t: inBridge() ? 'stone' : 'grass' };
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
    toast(labelFor(T()[i]) + ' 선택 · 옮길 빈 터를 누르세요');
  }

  /* ✕를 누를 때: 지은 값의 절반을 돌려받고 터를 비우는지 한 번 물어봐요. */
  function askClear(i) {
    var t = T()[i];
    if (!removable(t)) return;
    var back = refundOf(t);
    askModal({
      ico: '🚜',
      title: labelFor(t) + ' 터를 비울까요?',
      text: back
        ? '지은 값의 절반인 ' + back + '💰를 돌려받고, 이 터는 빈 ' + (inBridge() ? '돌땅' : '풀밭') + '이 돼요.'
        : '이 터는 빈 ' + (inBridge() ? '돌땅' : '풀밭') + '이 되고, 돌려받는 골드는 없어요.',
      ok: '비우기', cancel: '그만두기', danger: true,
      onOk: function () { closeModal(); clearTile(i); }
    });
  }

  function startPlacing(type) {
    var def = buildDef(type);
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
    var list = T();
    if (to === selected) { selected = null; movingFrom = null; refreshMarks(); toast('선택을 풀었어요'); return; }
    if (!isEmpty(list[to])) { toast(inBridge() ? '빈 돌땅을 골라 주세요' : '빈 풀밭을 골라 주세요'); sfx('no'); return; }
    var from = selected != null ? selected : movingFrom;
    var moved = list[from];
    list[to] = moved;
    list[from] = { t: inBridge() ? 'stone' : 'grass' };
    list[to].movedAt = Date.now();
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
    var up = false, crossed = false;
    while (S.lv < 99 && S.xp >= needXp(S.lv)) {
      S.xp -= needXp(S.lv);
      S.lv++;
      S.gold += 8;
      S.berry += 1;
      up = true;
      if (S.lv === AREA_UNLOCK_LV) crossed = true;
    }
    if (up) {
      toast('⭐ 레벨 업! Lv.' + S.lv + ' · +8💰 +1🫐', 'gold');
      sfx('level');
      renderHUD();
      renderQuest();
    }
    if (crossed) {
      save();
      setTimeout(showUnlock, 900);
    }
  }

  /* Lv.25 달성 축하 배너 */
  function showUnlock() {
    if (!unlocked()) return;
    $('unlock').hidden = false;
    sfx('level');
    save();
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
    var list = T(), t = list[i];
    if (!t) return;
    if (movingFrom != null && !clearing) { finishMove(i); return; }
    if (placing) {
      if (isEmpty(list[i])) placeAt(i, placing);
      else { toast(inBridge() ? '빈 돌땅에만 지을 수 있어요' : '빈 풀밭에만 지을 수 있어요'); sfx('no'); }
      return;
    }
    if (clearing) {
      // 정리 모드: 건물·밭을 누르면 '옮길 대상'으로 잡히고, 빈 터를 누르면 그 자리로 옮겨져요.
      if (isEmpty(t)) {
        if (selected != null) { finishMove(i); return; }
        toast('빈 터예요 · 옮길 건물을 먼저 눌러 주세요');
        sfx('no');
        return;
      }
      if (t.t === 'water' || t.t === 'bridge' || t.t === 'mine') {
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
      case 'grass':
      case 'stone': openBuildSheet(i); break;
      case 'plot': openPlantSheet(i); break;
      case 'crop':
        if (stageOf(t) >= 2) harvest(i);
        else openGrowingSheet(i);
        break;
      case 'house': openHouseSheet(i); break;
      case 'bakery': openBakerySheet(i); break;
      case 'lab': openLabSheet(i); break;
      case 'mine':
        if (!unlocked()) { lockNotice(); break; }
        openMineSheet(i);
        break;
      case 'gem': openGemSheet(i); break;
      case 'shelter': openShelterSheet(i); break;
      case 'forge': openForgeSheet(i); break;
      case 'flower':
      case 'bench':
      case 'deco':
      case 'tree':
      case 'rock':
      case 'vein':
      case 'pine':
      case 'lantern': openDecorSheet(i); break;
      case 'water': openNatureSheet(i); break;
      case 'bridge': openBridgeSheet(); break;
      default: openBuildSheet(i);
    }
  }

  function handleAct(act, i) {
    if (!act) return;
    var parts = act.split(':');
    var cmd = parts[0], arg = parts[1];
    if (cmd === 'close') { closeSheet(); return; }
    if (cmd === 'build') { placeAt(i, arg); return; }
    if (cmd === 'plant') { plantAt(i, arg); return; }
    if (cmd === 'bake') { collectBake(i); return; }
    if (cmd === 'potion') { collectPotion(i); return; }
    if (cmd === 'potionuse') { usePotion(i); return; }
    if (cmd === 'clearit') { askClear(i); return; }
    if (cmd === 'move') { beginMove(i); return; }
    if (cmd === 'cross') { closeSheet(); setView(inBridge() ? 'main' : 'bridge'); return; }
    if (cmd === 'minecollect') { collectMine(i); return; }
    if (cmd === 'mineswing') { swingMine(i); return; }
    if (cmd === 'mineup') { upgradeMine(i); return; }
    if (cmd === 'gem') { collectGem(i); return; }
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
    $('unlock').hidden = true;
    setView('main', true);
    renderAll();
    save();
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

    /* 구역 전환 알약과 Lv.25 축하 배너 */
    $('asMain').addEventListener('click', function () { setView('main'); });
    $('asBridge').addEventListener('click', function () {
      if (!unlocked()) { lockNotice(); return; }
      setView('bridge');
    });
    $('unlockGo').addEventListener('click', function () {
      $('unlock').hidden = true;
      setView('bridge');
    });
    $('unlockLater').addEventListener('click', function () { $('unlock').hidden = true; });
    $('unlock').addEventListener('click', function (e) {
      if (e.target === $('unlock')) $('unlock').hidden = true;
    });

    $('clearBtn').addEventListener('click', function () {
      setTidy(!clearing);
    });
    $('tidyDone').addEventListener('click', function () { setTidy(false); });
    $('tidyClear').addEventListener('click', function () {
      if (selected != null) askClear(selected);
    });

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

    // 4×4·5×5·7×7 저장값을 13×13으로 넓힌 경우: 새 마을을 바로 저장해 둬요.
    var widened = migrated;
    if (widened) { save(); migrated = false; }

    var lastSeen = 0;
    try { lastSeen = parseInt(localStorage.getItem(STORE.seen) || '0', 10) || 0; } catch (e) { lastSeen = 0; }

    bind();
    try {
      if (localStorage.getItem(STORE.tidytip) !== 'done') $('clearBtn').classList.add('tip');
    } catch (e) { /* ignore */ }

    // 마지막으로 보던 구역: 다리 건너편을 보다 꺼도 열려 있으면 거기서 시작해요.
    var lastView = 'main';
    try { lastView = sessionStorage.getItem(VIEW_KEY) || 'main'; } catch (e) { lastView = 'main'; }
    if (lastView === 'bridge' && unlocked()) setView('bridge', true);
    else {
      $('village').classList.remove('at-bridge');
      $('grid').classList.remove('at-bridge');
    }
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
      if (widened) { toast('🌱 마을이 넓어졌어요! 13×13 169칸이 됐어요'); return; }
      if (!lastSeen) { toast('🍄 쩡쩡빌리지에 오신 걸 환영해요!'); return; }
      var gap = Date.now() - lastSeen;
      if (gap < 60000) return;
      var breads = 0, pots = 0, gems = 0;
      for (var i = 0; i < S.tiles.length; i++) {
        var t = S.tiles[i];
        if (t.t === 'bakery') breads += bakeReady(t);
        if (t.t === 'lab') pots += potionReady(t);
      }
      for (var j = 0; j < S.bridge.tiles.length; j++) {
        var bt = S.bridge.tiles[j];
        if (bt.t === 'gem') gems += gemReady(bt);
      }
      var ore = mineReady();
      var msg = [];
      if (breads > 0) msg.push('빵 ' + breads + '개');
      if (pots > 0) msg.push('물약 ' + pots + '개');
      if (ore > 0 && unlocked()) msg.push('광석 ' + ore + '개');
      if (gems > 0) msg.push('세공 보석 ' + gems + '개');
      if (msg.length) toast('다녀오신 사이 ' + msg.join(' · ') + '가 준비됐어요');
    }, 500);

    setInterval(tick, 400);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
