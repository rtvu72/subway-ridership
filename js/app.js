(function () {
  'use strict';

  // 서울 도시철도 노선 안내에 쓰이는 호선 색
  const LINE_COLOR = {
    1: '#0052a4', 2: '#00a84d', 3: '#ef7c1c', 4: '#00a5de', 5: '#996cac', 6: '#cd7c2f', 7: '#747f00', 8: '#e6186c', 9: '#bdb092',
    GJ: '#77c4a3', SB: '#f5a200', GC: '#0c8e72', GG: '#003da5', AR: '#0090d2', UI: '#b0ce18', SL: '#6789ca', WS: '#8fc31f', I1: '#7ca8d5', I2: '#ed8b00', SD: '#d4003b', EV: '#56ad2d', UJ: '#fd8100', GP: '#a17800',
    // 부산 도시철도 노선 안내 색
    B1: '#f06a00', B2: '#81bf48', B3: '#bb8c00', B4: '#217dcb', DH: '#0054a6', BG: '#8652a1'
  };
  // 숫자 호선 다음에 광역·경전철 노선을 이 순서로 둔다
  const LINE_ORDER = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'GJ', 'SB', 'GC', 'GG', 'AR', 'UI', 'SL', 'WS', 'I1', 'I2', 'SD', 'EV', 'UJ', 'GP', 'B1', 'B2', 'B3', 'B4', 'DH', 'BG'];
  const LINE_NAME = {
    GJ: '경의중앙선', SB: '수인분당선', GC: '경춘선', GG: '경강선', AR: '공항철도', UI: '우이신설선', SL: '신림선', WS: '서해선', I1: '인천 1호선', I2: '인천 2호선', SD: '신분당선', EV: '용인 에버라인', UJ: '의정부경전철', GP: '김포골드라인',
    B1: '부산 1호선', B2: '부산 2호선', B3: '부산 3호선', B4: '부산 4호선', DH: '동해선', BG: '부산김해경전철'
  };
  // 수도권과 부산은 이어지는 노선이 없어 따로 보여 준다. 순위와 역 수도 지역 안에서 센다.
  const regionOf = (l) => (/^(B\d|DH|BG)$/.test(l) ? 'busan' : 'capital');
  const REGION_NAME = { capital: '수도권', busan: '부산' };
  // 숫자 호선(수도권 1~9호선, 부산 1~4호선)은 동그라미 안에 숫자만 쓴다
  const isNum = (l) => /^B?\d$/.test(l);
  const lineName = (l) => LINE_NAME[l] || l + '호선';
  // 화면 글자에는 지역 안에서 부르는 이름을 쓴다 (부산 1호선 → 1호선). 지역은 맨 위 전환 버튼이 알려 준다.
  // 화면 낭독기용 이름(aria-label)은 지역을 붙인 lineName을 그대로 쓴다.
  const lineLocal = (l) => (/^B\d$/.test(l) ? l[1] + '호선' : lineName(l));
  // 이 사이트에는 없지만 갈아타기 표시에 나오는 노선: [이름, 짧은 이름, 색]
  const OTHER_LINE = {
    GOLD: ['김포골드라인', '김포골드', '#a17800'],
    GTXA: ['GTX-A', 'GTX-A', '#9a6292'], BGL: ['부산김해경전철', '김해', '#8652a1'],
    // 일반·고속열차: 그 역에 서는 열차가 있다는 표시
    KTX: ['KTX(KTX-이음 포함) 정차', 'KTX', '#1b4f9c'], ITX: ['ITX(새마을·마음·청춘) 정차', 'ITX', '#6b7780']
  };
  // 호선 버튼과 역명판 동그라미에 쓰는 짧은 이름
  const SHORT = { SD: '신분당', EV: '에버라인', UJ: '의정부', GP: '김포골드', BG: '김해' };
  const lineShort = (l) => (SHORT[l] ? SHORT[l] : /^I\d$/.test(l) ? '인천' + l[1] : /^B\d$/.test(l) ? l[1] : LINE_NAME[l] ? LINE_NAME[l].replace(/선$/, '') : l);
  // 호선 색 위 글자는 흰색과 짙은 색 중 대비가 더 큰 쪽을 쓴다 (WCAG 상대 휘도 기준)
  const INK = '#1e2a30';
  function luminance(hex) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const pickFg = (bg) => (contrast(bg, '#ffffff') >= contrast(bg, INK) ? '#ffffff' : INK);

  // 글자가 올라가는 바탕(역명판 띠, 호선 표시, 호선 버튼)은 대비 4.5:1이 될 때까지만 호선 색을 살짝 어둡게 한다.
  // 그래프 선과 점은 원래 호선 색을 그대로 쓴다.
  function surfaceOf(hex) {
    if (contrast(hex, pickFg(hex)) >= 4.5) return hex;
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    for (let k = 0.99; k > 0; k -= 0.01) {
      const c = '#' + rgb.map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join('');
      if (contrast(c, '#ffffff') >= 4.5) return c;
    }
    return hex;
  }
  const LINE_SURFACE = Object.fromEntries(Object.entries(LINE_COLOR).map(([l, c]) => [l, surfaceOf(c)]));
  // 밝은 화면의 그래프 선과 점은 그래프가 놓이는 연회색 바탕(--wall)에서 3:1이 될 때까지만 호선 색을 어둡게 한다
  // (우이신설선·경의중앙선·부산 1~3호선처럼 옅은 색)
  const WALL_LIGHT = '#e8eceb';
  function strokeOf(hex) {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    for (let k = 1; k > 0; k -= 0.01) {
      const c = '#' + rgb.map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join('');
      if (contrast(c, WALL_LIGHT) >= 3) return c;
    }
    return hex;
  }
  const LINE_STROKE = Object.fromEntries(Object.entries(LINE_COLOR).map(([l, c]) => [l, strokeOf(c)]));
  const fgOf = (l) => pickFg(LINE_SURFACE[l]);

  const raw = d3.csvParse(window.STATIONS_CSV.trim(), (d) => ({
    line: String(d.line), code: String(d.code), name: d.station,
    year: +d.month.slice(0, 4), m: +d.month.slice(5, 7), v: +d.riders
  }));

  // 원자료 오류로 숫자를 뺀 달(역 코드 → 달 목록). 값이 비어 있어도 ‘자료 없음’과 구별해 알려 준다.
  const EXCLUDED = window.EXCLUDED_MONTHS || {};
  // 가운뎃점 앞뒤에서 줄이 나뉘지 않게 낱말 이음표(U+2060)를 넣는다: 3월·11월
  const monthList = (ms) => ms.map((m) => m + '월').join('\u2060·\u2060');
  const cutText = (s) => (EXCLUDED[s.code] ? monthList(EXCLUDED[s.code]) + ' 제외' : '');
  const nf = new Intl.NumberFormat('ko-KR');
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // 42,260,000 -> "4,226만", 271,105,529 -> "2억 7,111만"
  // 10만 명 미만은 반올림하면 2.2만과 3만의 차이가 부풀려 보이니 소수 한 자리까지, 1만 명 미만은 그대로 적는다
  function ko(n) {
    if (n < 1e4) return nf.format(n);
    if (n < 99950) return (n / 1e4).toFixed(1) + '만';
    let man = Math.round(n / 1e4);
    const eok = Math.floor(man / 1e4);
    man %= 1e4;
    if (!eok) return nf.format(man) + '만';
    return eok + '억' + (man ? '\u00a0' + nf.format(man) + '만' : '');
  }

  // 5,738만 명 / 183명: 만 단위로 줄였을 때만 띄어 쓴다
  const koN = (n) => ko(n) + (n < 1e4 ? '' : '\u00a0') + '명';

  /* ---------- theme ---------- */
  const themeBtn = $('#theme-btn');
  const root = document.documentElement;
  const HOME_TITLE = document.title;
  // 검색 결과에서 같은 지역의 같은 이름 역(서울역 1호선·4호선 등)은 처음 나온 자리 바로 뒤에 모은다
  function groupSame(list) {
    const key = (s) => s.region + '|' + s.label.replace(/\s*\(.*\)$/, '');
    const groups = new Map();
    list.forEach((s) => { const k = key(s); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); });
    return [...groups.values()].flat();
  }
  function syncThemeBtn() {
    const dark = root.dataset.theme === 'dark';
    themeBtn.querySelector('.label').textContent = dark ? '밝게 보기' : '어둡게 보기';
    // 휴대폰에서는 글자를 숨기니 이름은 따로 두되, 보이는 글자와 똑같이 적는다(음성으로 누를 때 필요)
    themeBtn.setAttribute('aria-label', dark ? '밝게 보기' : '어둡게 보기');
  }
  function setTheme(t, save) {
    root.classList.add('theme-fade');
    root.dataset.theme = t;
    if (save) { try { localStorage.setItem('theme', t); } catch (e) { /* 저장 못 해도 이번 화면에는 적용 */ } }
    syncThemeBtn();
    clearTimeout(setTheme.t);
    setTheme.t = setTimeout(() => root.classList.remove('theme-fade'), 400);
  }
  themeBtn.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (err) { /* 무시 */ }
    if (!saved) setTheme(e.matches ? 'dark' : 'light', false);
  });
  syncThemeBtn();
  // 인쇄는 어두운 화면에서도 밝은 색으로 한다. 끝나면 보던 화면으로 되돌린다.
  let beforePrint = null;
  addEventListener('beforeprint', () => { if (beforePrint === null) beforePrint = root.dataset.theme; root.dataset.theme = 'light'; });
  addEventListener('afterprint', () => { if (beforePrint !== null) root.dataset.theme = beforePrint; beforePrint = null; });

  /* ---------- motion ---------- */
  const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.5, 0, .2, 1)';

  // 손가락·마우스로 눌렀을 때는 초점 테두리(파란 네모)를 숨기고, 키보드를 쓰면 다시 보여 준다
  const docEl = document.documentElement;
  ['pointerdown', 'touchstart', 'mousedown'].forEach((t) => addEventListener(t, () => docEl.classList.add('by-pointer'), { capture: true, passive: true }));
  // 누르는 순간 짧게 반응해서, 눌렸는지 바로 알 수 있게 한다(움직임 줄이기 설정이면 건너뜀)
  if (!REDUCE) {
    addEventListener('pointerdown', (ev) => {
      const el = ev.target.closest && ev.target.closest('button, summary, .tr');
      if (!el || el.disabled) return;
      el.classList.remove('tap'); void el.offsetWidth; el.classList.add('tap');
      el.addEventListener('animationend', (e) => { if (e.target === el && /^tap/.test(e.animationName)) el.classList.remove('tap'); }, { once: true });
    }, { capture: true, passive: true });
  }
  addEventListener('keydown', (ev) => { if (ev.key === 'Tab' || ev.key.startsWith('Arrow') || ev.key === 'Enter' || ev.key === ' ') docEl.classList.remove('by-pointer'); }, true);
  // 차트는 화면에 처음 들어올 때 선을 그려 나가고, 이후 사용자가 고른 선만 다시 그린다.
  const io = REDUCE ? null : new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target._seen = true;
      play(e.target, 'all');
    });
  }, { threshold: 0.3 });

  function reveal(box, mode) {
    if (REDUCE) return;
    if (!box._seen) {
      box.querySelectorAll('.series').forEach((p) => {
        const L = p.getTotalLength();
        p.style.strokeDasharray = L;
        p.style.strokeDashoffset = L;
      });
      box.querySelectorAll('.fx').forEach((n) => { n.style.opacity = 0; });
      if (!box._watch) { box._watch = true; io.observe(box); }
      return;
    }
    if (mode) play(box, mode);
  }

  function play(box, mode) {
    const all = mode === 'all';
    const paths = [...box.querySelectorAll(all ? '.series' : '.series.on')];
    const stagger = all ? Math.min(30, 300 / Math.max(1, paths.length)) : 0;
    paths.forEach((p, i) => {
      const L = p.getTotalLength();
      p.style.strokeDasharray = L;
      p.style.strokeDashoffset = '';
      const a = p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }],
        { duration: all ? 550 : 420, delay: i * stagger, easing: EASE, fill: 'backwards' });
      a.onfinish = () => { p.style.strokeDasharray = ''; };
    });
    const after = all ? paths.length * stagger + 420 : 300;
    box.querySelectorAll(all ? '.fx' : '.fx.on').forEach((n, i) => {
      n.style.opacity = '';
      n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: after + i * 15, easing: 'ease-out', fill: 'backwards' });
    });
  }

  const fill = (k, v) => document.querySelectorAll('[data-k="' + k + '"]').forEach((n) => { n.textContent = v; });

  // 자료를 읽었으니 불러오는 중 안내를 걷는다. 그래프가 실제 폭을 재서 그리므로, 그리기 전에 내용을 보이게 해야 한다.
  delete root.dataset.load;

  /* ---------- stations ---------- */
  const byCode = new Map();
  raw.forEach((r) => {
    let s = byCode.get(r.code);
    if (!s) { s = { code: r.code, line: r.line, region: regionOf(r.line), name: r.name, year: r.year, months: new Array(12).fill(null), sum: 0 }; byCode.set(r.code, s); }
    s.months[r.m - 1] = r.v;
    s.sum += r.v;
  });
  const stations = [...byCode.values()].sort((a, b) => b.sum - a.sum);
  const inRegion = (r) => stations.filter((s) => s.region === r);
  ['capital', 'busan'].forEach((r) => inRegion(r).forEach((s, i) => { s.rank = i + 1; }));
  stations.forEach((s) => { s.label = s.name.replace(/\(\d\)$/, ''); });
  // 여러 노선이 함께 쓰는 역인데 원자료가 숫자를 한 노선 쪽에만 잡아 둔 역(예: 수인분당선 한대앞 → 4호선 한대앞).
  // 다른 노선의 목록·검색·앞뒤 역에도 보이게 하되, 숫자는 그 역의 것을 그대로 쓰고 순위와 역 수에서는 뺀다.
  const sharedWith = new Map();
  const shared = (window.SHARED_STATIONS || []).filter(([, , c]) => byCode.has(c)).map(([line, name, c]) => {
    const t = byCode.get(c);
    const s = { code: c + '-' + line, line, region: t.region, name, label: name, year: t.year, months: t.months, sum: t.sum, shared: t };
    byCode.set(s.code, s);
    if (window.STATION_EN && window.STATION_EN[c]) window.STATION_EN[s.code] = window.STATION_EN[c];
    sharedWith.set(c, (sharedWith.get(c) || []).concat(line));
    return s;
  });
  const listed = stations.concat(shared).sort((a, b) => b.sum - a.sum);
  const lineNos = [...new Set(stations.map((s) => s.line))].sort((a, b) => LINE_ORDER.indexOf(a) - LINE_ORDER.indexOf(b));
  // 앞뒤 역 목록에서 코드 없이 이름만 있는 역을 같은 호선의 역으로 찾아 잇는다 ("서울역(1)" → "서울역")
  const baseName = (n) => n.replace(/\s*\(.*\)$/, '');
  const byLineName = new Map(listed.map((s) => [s.line + '|' + baseName(s.label), s.code]));
  // 같은 호선에 없으면 같은 지역에서 이름이 같은 다른 호선 역으로 잇는다 (예: 경의중앙선 청량리 → 1호선 청량리). 많이 이용한 역이 먼저 잡힌다.
  const byName = new Map();
  stations.forEach((s) => { const k = s.region + '|' + baseName(s.label); if (!byName.has(k)) byName.set(k, s.code); });

  // 주소 끝의 #역코드(예: #0216)로 들어오면 그 역부터 보여 준다. 역을 바꾸면 주소도 따라 바뀌어 공유·북마크할 수 있다.
  // 주소는 #역코드, 두 역을 견줄 때는 #역코드+견줄역코드. 링크를 받은 사람도 같은 화면을 본다.
  const hashParts = () => decodeURIComponent(location.hash.slice(1)).split('+');
  const codeFromHash = () => { const c = hashParts()[0]; return byCode.has(c) ? c : null; };
  const cmpFromHash = () => { const c = hashParts()[1]; return c && byCode.has(c) && c !== codeFromHash() ? c : null; };
  const stState = { line: null, q: '', code: codeFromHash() || stations[0].code, cmp: cmpFromHash() };
  const hashFor = (s) => s.code + (stState.cmp && stState.cmp !== s.code ? '+' + stState.cmp : '');
  // 사람이 다른 역을 고르면(push) 기록을 쌓아, 뒤로 가면 앞에 본 역으로 돌아간다. 견줄 역만 바뀌면 지금 기록을 고친다.
  const syncHash = (s, push) => {
    const h = hashFor(s);
    if (location.hash.slice(1) !== h) history[push ? 'pushState' : 'replaceState'](null, '', '#' + h);
  };
  let routing = false; // 주소를 따라 화면을 바꾸는 동안에는 기록을 새로 쌓지 않는다
  stState.region = byCode.get(stState.code).region;
  const cur = () => byCode.get(stState.code);
  const withYeok = (n) => (n.endsWith('역') ? n : n + '역');
  // 끝 글자에 받침이 있으면 a(과·이), 없으면 b(와·가)
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? a : b; };

  // 찾는 말 뒤의 은/는. 영어·숫자로 끝나면 어떻게 읽는지 알 수 없어 둘 다 적는다
  const eunNeun = (w) => '‘' + w + '’' + (/[가-힣]$/.test(w) ? josa(w, '은', '는') : '은(는)');

  const picker = $('#line-picker');
  // 맨 위의 지역 전환. 지역을 바꾸면 그 지역에서 가장 많이 이용한 역으로 간다.
  const regionBox = $('#region-switch');
  const regionBtns = ['capital', 'busan'].map((r) => {
    const b = el('button', 'region-btn', REGION_NAME[r]);
    b.type = 'button';
    b.dataset.region = r;
    b.addEventListener('click', () => {
      if (stState.region === r) return;
      stState.line = null;
      stState.code = inRegion(r)[0].code;
      renderStations(true);
    });
    regionBox.append(b);
    return b;
  });
  const allBtn = el('button', 'line-btn all', '전체');
  allBtn.type = 'button';
  allBtn.dataset.line = '';
  // 지하철과 광역철도·경전철을 따로 묶어, 노선이 많아도 찾기 쉽게 한다
  const groups = [
    ['capital', '지하철 1~9호선', lineNos.filter((l) => /^\d$/.test(l))],
    ['capital', '광역철도·경전철', lineNos.filter((l) => regionOf(l) === 'capital' && !/^\d$/.test(l))],
    ['busan', '지하철 1~4호선', lineNos.filter((l) => /^B\d$/.test(l))],
    ['busan', '광역철도·경전철', lineNos.filter((l) => l === 'DH' || l === 'BG')]
  ];
  const rows = groups.map(([region, title, list], gi) => {
    const g = el('div', 'line-group');
    g.dataset.region = region;
    g.setAttribute('role', 'group');
    const id = 'line-group-' + gi;
    const head = el('span', 'line-group-label', title);
    head.id = id;
    g.setAttribute('aria-labelledby', id);
    const row = el('div', 'line-row');
    g.append(head, row);
    picker.append(g);
    return [list, row, g];
  });
  const rowOf = (l) => rows.find(([list]) => list.includes(l))[1];
  lineNos.forEach((l) => {
    const b = el('button', 'line-btn', lineShort(l));
    b.type = 'button';
    b.dataset.line = l;
    b.style.setProperty('--c', LINE_SURFACE[l]);
    b.style.setProperty('--fg', fgOf(l));
    b.setAttribute('aria-label', lineName(l));
    rowOf(l).append(b);
  });
  // 지역이 바뀌면 그 지역의 노선 버튼만 보이고, ‘전체’ 버튼은 그 지역 첫 줄 앞으로 옮긴다
  // 검색 칸과 ‘맞는 역이 없습니다’ 안내에 쓰는 지역별 예시
  const EXAMPLE = { capital: '예: 강남, 잠실', busan: '예: 서면, 해운대' };
  function syncRegion() {
    const r = stState.region;
    regionBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.region === r ? 'true' : 'false'));
    rows.forEach(([, , g]) => { g.hidden = g.dataset.region !== r; });
    const first = rows.find(([, , g]) => g.dataset.region === r)[1];
    if (allBtn.parentNode !== first) { first.prepend(allBtn); first.scrollLeft = 0; }
    fill('region', REGION_NAME[r]);
    fill('stCount', String(inRegion(r).length));
    q.placeholder = EXAMPLE[r];
  }
  picker.addEventListener('click', (ev) => {
    const b = ev.target.closest('.line-btn');
    if (!b) return;
    stState.line = b.dataset.line || null;
    if (stState.line && cur().line !== stState.line) stState.code = stations.find((s) => s.line === stState.line).code;
    renderStations(true);
  });

  // 찾는 말을 낱말로 나눈다. ‘강남 역’, ‘Jamsil station’처럼 떨어져 붙은 말은 빼고 찾는다
  const split = (text) => {
    const all = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const main = all.filter((t) => t !== '역' && t !== 'station');
    return main.length ? main : all;
  };
  // 한글로 바꾸지 않고 두벌식 자판으로 친 말을 한글로 옮긴다 (rkdska → 강남)
  const KEY = { r: 'ㄱ', R: 'ㄲ', s: 'ㄴ', e: 'ㄷ', E: 'ㄸ', f: 'ㄹ', a: 'ㅁ', q: 'ㅂ', Q: 'ㅃ', t: 'ㅅ', T: 'ㅆ', d: 'ㅇ', w: 'ㅈ', W: 'ㅉ', c: 'ㅊ', z: 'ㅋ', x: 'ㅌ', v: 'ㅍ', g: 'ㅎ',
    k: 'ㅏ', o: 'ㅐ', i: 'ㅑ', O: 'ㅒ', j: 'ㅓ', p: 'ㅔ', u: 'ㅕ', P: 'ㅖ', h: 'ㅗ', y: 'ㅛ', n: 'ㅜ', b: 'ㅠ', m: 'ㅡ', l: 'ㅣ' };
  const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'],
    JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  const JOIN = { ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ', ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ',
    ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ' };
  const fromKeys = (text) => {
    const j = [...text].map((c) => KEY[c] || KEY[c.toLowerCase()] || c);
    const vowel = (c) => JUNG.includes(c);
    let out = '';
    for (let i = 0; i < j.length;) {
      if (!CHO.includes(j[i]) || !vowel(j[i + 1])) { out += j[i++]; continue; }
      const cho = j[i++];
      let v = j[i++], end = '';
      if (JOIN[v + j[i]]) v = JOIN[v + j[i++]];
      // 다음 글자가 모음으로 이어지면 그 자음은 다음 글자의 첫소리다
      if (JONG.includes(j[i]) && !vowel(j[i + 1])) {
        end = j[i++];
        if (JOIN[end + j[i]] && !vowel(j[i + 1])) end = JOIN[end + j[i++]];
      }
      out += String.fromCharCode(0xac00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(end));
    }
    return out;
  };
  const tokens = (text) => {
    const toks = split(text);
    if (!/[a-z]/i.test(text) || listed.some((s) => hits(s, toks))) return toks;
    // 대문자로 쳤을 때(Caps Lock)는 소문자로 바꿔 한 번 더 본다
    return [text, text.toLowerCase()].map((t) => split(fromKeys(t))).find((ko) => listed.some((s) => hits(s, ko))) || toks;
  };
  // 이름이 바뀐 역: [찾는 이름, 이 사이트의 이름, 안내]
  const RENAMED = [
    ['당고개', '불암산', '당고개역은 지금 불암산역입니다.'],
    ['능길', '신길온천', '능길역은 이 자료에 옛 이름인 신길온천역으로 있습니다.'],
    ['동부산대학', '윗반송', '동부산대학역은 지금 윗반송역입니다.']
  ];
  const otherName = (s) => RENAMED.filter((r) => r[1] === s.label).map((r) => r[0]).join(' ');
  const bare = (t) => (t.length > 2 ? t.replace(/역$/, '') : t);
  const renamedNote = (text) => {
    const r = RENAMED.find((x) => tokens(text).some((t) => bare(t).length > 1 && x[0].startsWith(bare(t))));
    return r ? r[2] : '';
  };
  // 자료가 없어 넣지 못한 역 (아래 ‘자료 출처’에 적은 것과 같다)
  const NO_DATA = ['전대·에버랜드', '탑석', 'GTX-A', '가야대', '장신대', '연지공원', '박물관', '수로왕릉', '봉황', '부원'];
  const notFound = (text, example) => {
    const w = tokens(text).map(bare);
    const n = NO_DATA.find((x) => w.some((t) => t.length > 1 && x.toLowerCase().split('·').some((y) => y.startsWith(t))));
    if (n) return (n === 'GTX-A' ? n + '는' : withYeok(n) + '은') + ' 자료가 없어 이 사이트에 없습니다. 자세한 내용은 아래 ‘자료\u00a0출처’\u2060에\u00a0있습니다.';
    return '‘' + text + '’에 맞는 역이 없습니다. 이름을 다시 확인해 보세요. ' + example;
  };
  const enName = (s) => ((window.STATION_EN || {})[s.code] || '').toLowerCase();
  // 역 이름·노선·영어 이름으로 찾는다. ‘강남역’처럼 끝에 ‘역’을 붙이면 이름이 그 말로 끝나는 역을 찾는다
  const hits = (s, toks) => {
    const text = (s.name + ' ' + lineName(s.line)).toLowerCase() + ' ' + enName(s) + ' ' + otherName(s);
    return toks.every((t) => text.includes(t)
      || (t.endsWith('역') && s.label.toLowerCase().split(/[()·]/).some((n) => n && (n + '역').endsWith(t)) || (otherName(s) && otherName(s) + '역' === t)));
  };
  // 이름이 똑같으면 0, 그 말로 시작하면 1, 나머지 2. "미아(서울사이버대학)"처럼 붙은 부제는 빼고 비교한다
  const nameRank = (s, words) => {
    const names = [baseName(s.label).toLowerCase(), baseName(enName(s))];
    if (words.some((w) => names.includes(w) || names[0] + '역' === w)) return 0;
    if (words.some((w) => names.some((n) => n.startsWith(w)))) return 1;
    return 2;
  };

  const q = $('#st-q');
  // anyLine: 고른 호선과 상관없이 지역 안의 모든 호선에서 찾는다. region: 다른 지역에서 찾을 때
  const matches = (anyLine, region) => {
    const toks = tokens(stState.q);
    const found = listed.filter((s) => s.region === (region || stState.region) && (anyLine || !stState.line || s.line === stState.line) && hits(s, toks));
    // "미아"를 찾으면 미아사거리보다 미아가 먼저 오게: 이름이 똑같은 역, 이름이 그 말로 시작하는 역, 나머지 순
    const words = toks.filter((t) => !/^\d+(호선)?$/.test(t));
    return groupSame(found.map((s, i) => ({ s, i, r: nameRank(s, words) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.s));
  };
  let timer = null;
  q.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { stState.q = q.value.trim(); renderResults(); }, 120);
  });
  q.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter') return;
    clearTimeout(timer);
    stState.q = q.value.trim();
    // 빈 칸에서 Enter를 누르면 보고 있던 역을 그대로 둔다 (목록 첫 역으로 튀지 않게)
    if (!stState.q) { renderResults(); return; }
    // 고른 호선에 없으면 다른 호선에서라도 찾아 간다 (그때는 호선 필터를 푼다)
    const first = matches()[0] || (stState.q && matches(true)[0]);
    if (first) {
      if (stState.line && first.line !== stState.line) stState.line = null;
      stState.code = first.code;
    }
    renderStations(true);
  });

  // 자료를 불러오는 동안 미리 친 말도 찾는다
  stState.q = q.value.trim();

  function choose(code) { stState.code = code; renderStations(true); }

  // 끝에 붙은 부제 괄호만 떼어 낸다. "Jongno 3(sam)ga"의 발음 표기 괄호는 이름의 일부라 그대로 둔다.
  function splitSub(name) {
    const m = name.match(/^(.*?)\s*\(([^()]+)\)$/);
    return m && /^[A-Z]/.test(m[2]) ? [m[1], m[2]] : [name, ''];
  }

  // 역명판 띠의 앞뒤 역. 이 자료에 있는 역은 눌러서 바로 옮겨 갈 수 있다.
  // 앞뒤 역을 눌러 옮길 때의 방향: 다음 역 1, 앞 역 -1. 역명판이 그 방향으로 흘러가게 쓴다.
  let travel = 0, travelKeys = false;
  function renderSide(box, list, word, line) {
    box.replaceChildren();
    list.forEach(([name, given]) => {
      const code = given || byLineName.get(line + '|' + baseName(name)) || byName.get(regionOf(line) + '|' + baseName(name)) || null;
      const en = (code ? (window.STATION_EN || {})[code] : (window.STATION_EN_EXTRA || {})[name]) || '';
      const node = el(code ? 'button' : 'span', 'nb');
      if (code) {
        node.type = 'button';
        node.setAttribute('aria-label', word + ' 역 ' + withYeok(name) + '으로 옮기기');
        // 마우스로 가리킬 때만 호버 효과를 준다 (터치는 손가락을 뗀 뒤에도 :hover가 남는다)
        node.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') node.classList.add('hov'); });
        node.addEventListener('pointerleave', () => node.classList.remove('hov'));
        node.addEventListener('click', (ev) => {
          if (stState.line && stState.line !== byCode.get(code).line) stState.line = null;
          travel = word === '다음' ? 1 : -1;
          travelKeys = ev.detail === 0;
          choose(code);
        });
      } else {
        node.title = '교통카드 승하차 자료에 없는 역입니다.';
      }
      node.append(el('span', 'nb-ko', name), el('span', 'nb-en', splitSub(en)[0]));
      if (!code) node.append(el('span', 'visually-hidden', ' (이 사이트에 자료 없음)'));
      box.append(node);
    });
  }

  // 역명판 위쪽 줄의 갈아타기 노선. 이 사이트에 그 노선 쪽 숫자가 있으면 눌러서 옮겨 간다.
  function renderTransfer(s) {
    const box = $('#sign-transfer');
    const list = (window.STATION_TRANSFER || {})[s.code] || [];
    box.replaceChildren();
    box.hidden = !list.length;
    if (!list.length) return;
    box.append(el('span', 'tr-label', '갈아타기'));
    list.forEach(([l, code]) => {
      const other = OTHER_LINE[l];
      const name = other ? other[0] : lineName(l);
      const bg = other ? surfaceOf(other[2]) : LINE_SURFACE[l];
      const chip = el(code ? 'button' : 'span', isNum(l) ? 'tr' : 'tr word', other ? other[1] : lineShort(l));
      chip.style.setProperty('--c', bg);
      chip.style.setProperty('--fg', pickFg(bg));
      if (code) {
        chip.type = 'button';
        chip.title = lineLocal(l) + ' ' + withYeok(byCode.get(code).label) + '으로';
        chip.setAttribute('aria-label', '갈아타기: ' + name + ' ' + withYeok(byCode.get(code).label) + '으로 옮기기');
        chip.addEventListener('click', () => {
          if (stState.line && stState.line !== l) stState.line = null;
          choose(code);
        });
      } else {
        chip.title = /^(KTX|ITX)$/.test(l) ? name : name + ' (이 사이트에 그 노선 쪽 자료 없음)';
        if (other || !isNum(l)) chip.setAttribute('aria-label', name); else chip.append(el('span', 'visually-hidden', '호선'));
      }
      box.append(chip);
    });
  }

  // 한 줄로 쌓이는 좁은 화면에서는 역을 고른 뒤 역명판이 화면 밖에 있으면 그쪽으로 옮겨 준다
  function bringSign() {
    if (window.innerWidth >= 900) return;
    const r = $('#sign').getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.6) {
      window.scrollTo({ top: window.scrollY + r.top - 12, behavior: REDUCE ? 'auto' : 'smooth' });
    }
  }

  function renderResults() {
    const ul = $('#st-results');
    let list = matches();
    // ‘전체’에서 찾는 말 없이 볼 때는, 여러 노선이 함께 쓰는 역을 한 번만 세어 위에 적은 역 수와 맞춘다
    if (!stState.line && !stState.q) list = list.filter((s) => !s.shared);
    ul.replaceChildren();
    if (!list.length && stState.q && stState.line) {
      // 고른 호선에는 없지만 다른 호선에 있으면, 안내와 함께 그 역들을 바로 보여 준다
      list = matches(true);
      if (list.length) ul.append(el('li', 'more wide msg', eunNeun(stState.q) + ' ' + lineLocal(stState.line) + '에 없습니다. 다른 호선의 역:'));
    }
    const away = stState.region === 'busan' ? 'capital' : 'busan';
    if (!list.length && stState.q && matches(true, away).length) {
      // 이 지역에는 없지만 다른 지역에 있으면, 그 지역의 역을 보여 주고 누르면 지역을 바꾼다
      list = matches(true, away);
      ul.append(el('li', 'more wide msg', eunNeun(stState.q) + ' ' + REGION_NAME[stState.region] + '에 없습니다. ' + REGION_NAME[away] + '의 역:'));
    }
    if (!list.length) {
      ul.append(el('li', 'more wide msg', stState.q ? notFound(stState.q, EXAMPLE[stState.region]) : '이 호선에는 역 자료가 없습니다.'));
      return;
    }
    const note = stState.q && renamedNote(stState.q);
    if (note) ul.append(el('li', 'more wide msg', note));
    const LIMIT = window.innerWidth < 680 ? 8 : 16;
    const showing = list.slice(0, LIMIT);
    // 같은 이름이 둘 이상 보이면(서면·서면) 점 색만으로는 구분이 안 되니 호선을 작게 붙인다
    const twice = new Set(showing.map((s) => s.label).filter((n, i, a) => a.indexOf(n) !== i));
    showing.forEach((s) => {
      const li = el('li');
      const b = el('button');
      b.type = 'button';
      const dot = el('i');
      dot.style.setProperty('--c', LINE_COLOR[s.line]);
      b.append(dot, document.createTextNode(s.label));
      if (twice.has(s.label)) b.append(el('small', '', lineLocal(s.line)));
      b.setAttribute('aria-label', lineName(s.line) + ' ' + s.label);
      b.setAttribute('aria-pressed', s.code === stState.code ? 'true' : 'false');
      b.addEventListener('click', () => {
        if (stState.line && s.line !== stState.line) stState.line = null;
        if (s.region !== stState.region) q.value = stState.q = '';
        choose(s.code); bringSign();
      });
      li.append(b);
      ul.append(li);
    });
    if (list.length > LIMIT) ul.append(el('li', 'more', '외 ' + (list.length - LIMIT) + '개 역'));
  }

  // 휴대폰에서는 노선 버튼이 옆으로 미는 한 줄이라, 고른 버튼이 가려져 있으면 보이는 곳까지 민다
  function showPressed() {
    const b = picker.querySelector('.line-btn[aria-pressed="true"]');
    const row = b && b.parentNode;
    if (!row || row.scrollWidth <= row.clientWidth) return;
    const r = row.getBoundingClientRect(), c = b.getBoundingClientRect();
    if (c.left < r.left + 16 || c.right > r.right - 16) row.scrollLeft += c.left - r.left - 20;
  }

  let shownCode = null;
  function renderStations(user) {
    const s = cur();
    const changed = shownCode !== s.code;
    const lineChanged = !shownCode || byCode.get(shownCode).line !== s.line;
    shownCode = s.code;
    stState.region = s.region;
    syncRegion();
    if (stState.cmp === s.code) stState.cmp = null;
    if (user && changed) syncHash(s, !routing);
    const sec = $('#stations');
    sec.style.setProperty('--line', LINE_COLOR[s.line]);
    sec.style.setProperty('--line-bg', LINE_SURFACE[s.line]);
    sec.style.setProperty('--line-stroke-light', LINE_STROKE[s.line]);
    sec.style.setProperty('--line-fg', fgOf(s.line));

    picker.querySelectorAll('.line-btn').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.line || null) === stState.line ? 'true' : 'false'));
    showPressed();
    renderResults();

    $('#sign-badge').textContent = lineShort(s.line);
    $('#sign-badge').classList.toggle('word', !isNum(s.line));
    $('#sign-line').textContent = lineLocal(s.line);
    // 탭과 방문 기록에서 어느 역인지 알 수 있게 탭 제목에도 역 이름을 적는다
    if (root.dataset.view === 'station') document.title = withYeok(s.label) + ' ' + lineLocal(s.line) + ' · ' + HOME_TITLE;
    renderTransfer(s);
    // "이수(총신대입구)"도 영어와 같은 방식으로 괄호 속 부제를 작게 내린다
    const kn = s.label.match(/^(.+?)\((.+)\)$/);
    $('#sign-name').replaceChildren(document.createTextNode(kn ? kn[1] : s.label));
    $('#sign-name').style.setProperty('--len', Math.max(4, (kn ? kn[1] : s.label).length));
    if (kn) $('#sign-name').append(el('small', '', '(' + kn[2] + ')'));
    // 화면 읽기 프로그램이 화면 제목에서 어느 역인지 알 수 있게 한다
    $('#st-title-name').textContent = ': ' + withYeok(s.label) + ' ' + lineLocal(s.line);
    // "Gwanghwamun(Sejong Center ...)"처럼 괄호 속 부제는 한 줄 아래 작게
    const en = (window.STATION_EN || {})[s.code] || '';
    const [enMain, enSub] = splitSub(en);
    const enBox = $('#sign-en');
    enBox.replaceChildren(document.createTextNode(enMain));
    if (enSub) enBox.append(el('small', '', '(' + enSub + ')'));
    const dir = travel;
    travel = 0;
    const nb = (window.STATION_NEIGHBORS || {})[s.code] || { p: [], n: [] };
    renderSide($('#sign-prev'), nb.p, '앞', s.line);
    renderSide($('#sign-next'), nb.n, '다음', s.line);
    // 앞뒤 역 자료가 없는 역(서울교통공사 밖의 역)은 띠에 그렇다고 적어, 비어 있는 게 고장이 아님을 알린다
    const noNb = !nb.p.length && !nb.n.length;
    $('.sign-band').classList.toggle('empty', noNb);
    if (noNb) $('#sign-prev').append(el('span', 'nb-none', '앞뒤 역 정보 없음'));
    // 키보드로 옮겼다면 같은 쪽의 다음 역 버튼에 초점을 이어 준다
    if (dir && travelKeys) {
      const next = $(dir > 0 ? '#sign-next button' : '#sign-prev button');
      if (next) next.focus({ preventScroll: true });
    }
    if (user && changed && !REDUCE && dir) {
      // 앞뒤 역으로 옮길 때는 역명판이 열차 진행 방향으로 흘러간다
      const from = (px) => ({ opacity: 0, transform: 'translateX(' + px * dir + 'px)' });
      $('#sign-name').animate([from(28), { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE });
      $('#sign-en').animate([from(20), { opacity: 1, transform: 'none' }], { duration: 240, delay: 30, easing: EASE, fill: 'backwards' });
      ['#sign-prev', '#sign-next'].forEach((q, i) => $(q).animate([from(14), { opacity: 1, transform: 'none' }], { duration: 200, delay: 60 + i * 30, easing: EASE, fill: 'backwards' }));
      const band = $('.sign-band');
      if (lineChanged) band.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 300, easing: EASE });
    } else if (user && changed && !REDUCE) {
      $('#sign-name').animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE });
      $('#sign-en').animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: 40, easing: EASE, fill: 'backwards' });
      if (lineChanged) $('.sign-band').animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 300, easing: EASE });
    }

    const same = stations.filter((t) => t.line === s.line);
    const rankLine = same.indexOf(s) + 1;
    const known = s.months.map((v, i) => ({ m: i + 1, v })).filter((p) => p.v != null);
    const hi = known.reduce((a, b) => (b.v > a.v ? b : a));
    const lo = known.reduce((a, b) => (b.v < a.v ? b : a));

    const p = $('#st-summary');
    p.replaceChildren();
    const t = (x) => p.append(document.createTextNode(x));
    const b = (x) => p.append(el('b', '', x));
    if (s.shared) {
      // 숫자가 다른 노선 쪽에 잡힌 역: 그 사실을 먼저 밝히고, 노선 안 순위는 말하지 않는다
      const T = s.shared, own = lineLocal(s.line), other = lineLocal(T.line), name = withYeok(T.label);
      t(withYeok(s.label) + '은 ' + own + josa(own, '과', '와') + ' ' + other + josa(other, '이', '가') + ' 함께 쓰는 역입니다. '
        + '원자료가 승하차 인원을 노선별로 나누지 않고 ' + other + ' 쪽에 잡아 두어, 아래 숫자는 ' + other + ' ' + name + josa(name, '과', '와') + ' 같습니다. '
        + s.year + '년 승하차 인원은 '); b(koN(s.sum));
      t('이고, 가장 많이 이용한 달은 '); b(hi.m + '월');
    } else {
      t(withYeok(s.label) + '은 ' + lineLocal(s.line) + ' ' + s.year + '년 승하차 인원이 '); b(koN(s.sum));
      t('으로, ' + lineLocal(s.line) + ' ' + same.length + '개 역 가운데 '); b(rankLine + '위');
      t(', ' + REGION_NAME[s.region] + ' ' + inRegion(s.region).length + '개 역 가운데 '); b(s.rank + '위');
      t('입니다. 가장 많이 이용한 달은 '); b(hi.m + '월');
    }
    t('(' + koN(hi.v) + '), 가장 적었던 달은 '); b(lo.m + '월');
    t('(' + koN(lo.v) + ')이었습니다.');
    if (known.length < 12) {
      const first = known[0].m;
      // 중간에 빈 달 없이 늦게부터 있으면 그해에 문을 연 역이다
      const out = EXCLUDED[s.code] || [];
      if (out.length) t(' ' + monthList(out) + '은 원자료에 잘못된 숫자가 들어 있어 뺐습니다. 그래서 위 승하차 인원과 순위에는 그 달이 들어 있지 않습니다.');
      else if (first > 1 && known.length === 13 - first) t(' ' + first + '월부터 숫자가 있습니다. 그 전에는 이 역이 문을 열지 않았습니다.');
      else t(' 비어 있는 달은 원자료에 값이 없는 달입니다.');
    }
    // 환승역 숫자를 읽는 법은 핵심 숫자를 가리지 않게 요약 아래 작은 줄에 따로 둔다
    const note = $('#st-note');
    note.replaceChildren();
    const nt = (x) => note.append(document.createTextNode(x));
    const also = sharedWith.get(s.code);
    if (also) nt('이 숫자에는 이 역을 함께 쓰는 ' + also.map(lineLocal).join('·') + '의 승하차 인원도 들어 있습니다. ');
    // 환승역인데 원자료가 노선마다 따로 센 경우(서면 1호선·2호선): 다른 노선 숫자와 역 전체 합계를 알려 준다.
    // 함께 쓰는 역(가상 코드)과, 함께 쓰는 역이라면 숫자를 잡아 둔 그 역은 숫자가 이 역과 같으니 뺀다
    // (예: 수인분당선 왕십리는 경의중앙선 왕십리와 숫자가 같고, 2·5호선 왕십리는 따로 센다).
    const sibs = ((window.STATION_TRANSFER || {})[s.code] || [])
      .map(([, c]) => c && !c.includes('-') && byCode.get(c)).filter((x) => x && !x.shared && x !== s.shared);
    if (sibs.length) {
      const total = sibs.reduce((a, x) => a + x.sum, s.sum);
      // 앞에 ‘함께 쓰는’ 문장이 있으면 ‘이 숫자에는’을 되풀이하지 않는다
      const again = note.childNodes.length > 0;
      nt((again ? '' : '이 숫자에는 ') + '원자료가 노선마다 따로 세는 ' + sibs.map((x) => lineLocal(x.line) + ' ' + withYeok(x.label) + '(' + koN(x.sum) + ')').join(', ')
        // 노선 수로 세면 함께 쓰는 노선 때문에 헷갈리니(왕십리: 노선 넷, 숫자 셋) 역 전체 합계로 말한다
        + (again ? '은' : '이') + ' 들어 있지 않습니다. 이 역 전체로는 ');
      note.append(el('b', '', koN(total)));
      nt('입니다.');
    }
    // 테두리만 있는 갈아타기 표시는 눌러도 반응이 없어, 왜 그런지 한 줄로 알려 준다
    const noData = ((window.STATION_TRANSFER || {})[s.code] || []).filter(([, c]) => !c)
      .map(([l]) => (OTHER_LINE[l] ? OTHER_LINE[l][1] : lineLocal(l)));
    if (noData.length) nt((note.childNodes.length ? ' ' : '') + '역명판에 테두리만 있는 갈아타기 노선(' + noData.join('·') + ')은 이 사이트에 승하차 자료가 없어 누를 수 없습니다.');
    note.hidden = !note.childNodes.length;

    renderCompare(s);
    drawMonths(s, hi, lo, user && changed ? 'all' : null);
    renderHourly(s);
    renderTop(s, same, user && changed ? (lineChanged ? 'all' : 'hl') : null);
  }

  // 1~12월 선 그래프. series: [{ key, label, months[12] }], sel: 강조할 key
  // 브라우저의 기본 글자 크기를 키우면 그래프 글자와 그 자리도 1.25배까지 함께 커진다(CSS의 .ax·.lbl과 같은 한도)
  const textScale = () => Math.min(1.25, Math.max(1, parseFloat(getComputedStyle(root).fontSize) / 16 || 1));
  function monthLines(box, series, sel, o) {
    const fs = textScale();
    const W = Math.max(300, box.clientWidth), H = o.height;
    const narrow = W < 520;
    // 선 끝 이름표 자리: 가장 긴 역 이름(디지털미디어시티 등)도 잘리지 않게 글자 수만큼 넓힌다 (13px 한글 ≈ 13.5px)
    const longest = d3.max(series, (s) => s.label.length) || 0;
    const endLbl = o.endLabel || !!o.pair;
    const m = { t: 26, r: endLbl && !narrow ? Math.max(96, Math.ceil(24 + longest * 13.5 * fs)) : 14, b: 28 * fs, l: 46 * fs };
    const MS = d3.range(1, 13);
    const x = d3.scalePoint().domain(MS).range([m.l + 8, W - m.r]);
    const all = series.flatMap((s) => s.months.filter((v) => v != null));
    const y = d3.scaleLinear().domain([0, d3.max(all)]).nice(4).range([H - m.b, m.t]);
    const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', o.aria);
    const ticks = y.ticks(4);
    svg.append('g').selectAll('line').data(ticks).join('line').attr('class', 'grid')
      .attr('x1', m.l).attr('x2', W - m.r + 6).attr('y1', (d) => y(d)).attr('y2', (d) => y(d));
    svg.append('g').selectAll('text').data(ticks).join('text').attr('class', 'ax')
      .attr('x', m.l - 8).attr('y', (d) => y(d)).attr('dy', '0.32em').attr('text-anchor', 'end')
      .text((d) => (d === 0 ? '0' : nf.format(d / 1e4) + '만'));
    svg.append('g').selectAll('text').data(MS).join('text').attr('class', 'ax')
      .attr('x', (d) => x(d)).attr('y', H - 8).attr('text-anchor', 'middle')
      .text((d) => (narrow ? d : d + '월'));

    // 원자료 오류로 뺀 달은 빈자리에 ‘제외’라고 적어, 고장이 아님을 알린다
    const cut = MS.filter((d) => series.every((s) => (EXCLUDED[s.key] || []).includes(d)));
    svg.append('g').selectAll('text').data(cut).join('text').attr('class', 'ax cut-month')
      .attr('x', (d) => x(d)).attr('y', H - m.b - 8).attr('text-anchor', 'middle').text('제외');

    const pts = (s) => s.months.map((v, i) => ({ m: i + 1, v }));
    const line = d3.line().defined((p) => p.v != null).x((p) => x(p.m)).y((p) => y(p.v));
    const ordered = series.slice().sort((a, b) => (a.key === sel) - (b.key === sel));
    const multi = series.length > 1;
    ordered.forEach((s) => {
      const on = s.key === sel;
      // 견주는 역은 자기 호선 색의 점선으로 그려, 같은 호선끼리여도 두 선이 구분된다
      const pair = !on && s.key === o.pair;
      const ink = on ? 'var(--line-stroke)' : 'var(--pair-stroke)';
      const end = pts(s).filter((p) => p.v != null).pop();
      svg.append('path').attr('class', on ? 'series on' : pair ? 'series pair' : 'series').attr('d', line(pts(s))).attr('fill', 'none')
        .attr('data-key', s.key).attr('data-label', s.label)
        .attr('data-end', end && !narrow && endLbl ? x(end.m) + ',' + y(end.v) : null)
        .style('stroke', on || pair ? ink : 'var(--muted-line)')
        .attr('stroke-width', on ? 3 : pair ? 2.5 : 1.5).attr('stroke-dasharray', pair ? '7 5' : null)
        .attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
      if (!on && !pair) {
        // 앞뒤 달이 비어 선으로 이어지지 않는 달은 점으로 그려, 값이 있다는 것이 보이게 한다
        const lone = pts(s).filter((p, i, a) => p.v != null && !(a[i - 1] && a[i - 1].v != null) && !(a[i + 1] && a[i + 1].v != null));
        if (lone.length) svg.append('g').attr('class', 'lone').attr('data-key', s.key).selectAll('circle').data(lone).join('circle')
          .attr('cx', (p) => x(p.m)).attr('cy', (p) => y(p.v)).attr('r', 3);
      }
      if (on || pair) {
        svg.append('g').attr('class', 'dots').attr('data-key', s.key).selectAll('circle').data(pts(s).filter((p) => p.v != null)).join('circle')
          .attr('class', 'fx on')
          .attr('cx', (p) => x(p.m)).attr('cy', (p) => y(p.v)).attr('r', pair ? 3 : 3.5)
          .style('fill', 'var(--paper)').style('stroke', ink).attr('stroke-width', 2);
      }
    });

    if (o.marks) {
      const own = series.find((t) => t.key === sel);
      const known = own ? own.months.filter((v) => v != null) : [];
      const vmin = Math.min(...known), vmax = Math.max(...known);
      o.marks.forEach((d) => {
        const edge = x(d.m) > W - m.r - 30 ? 'end' : x(d.m) < m.l + 40 ? 'start' : 'middle';
        // 가장 적은 달은 골짜기라 위에 쓰면 선과 겹친다. 아래에 쓰되, 가로축에 닿을 만큼 낮으면 위에 쓴다
        const below = d.v === vmin && vmin !== vmax && y(d.v) + 24 < y(0);
        svg.append('text').attr('class', 'lbl fx on').attr('x', x(d.m)).attr('y', below ? y(d.v) + 20 : y(d.v) - 10)
          .attr('text-anchor', edge).text(ko(d.v));
      });
    }
    if (endLbl && !narrow) {
      // 두 선의 끝이 가까우면 이름표가 겹치지 않게 아래쪽 것을 조금 내린다
      const ends = [sel, o.pair].filter(Boolean).map((k) => series.find((t) => t.key === k)).filter(Boolean)
        .map((s) => ({ s, p: pts(s).filter((q) => q.v != null).pop() })).filter((e) => e.p);
      ends.forEach((e) => { e.y = y(e.p.v); });
      if (ends.length === 2 && Math.abs(ends[0].y - ends[1].y) < 16) {
        const [lo, hi] = ends[0].y <= ends[1].y ? [ends[0], ends[1]] : [ends[1], ends[0]];
        lo.y -= 8; hi.y += 8;
      }
      ends.forEach((e) => svg.append('text').attr('class', 'lbl fx on').attr('data-key', e.s.key)
        .attr('x', x(e.p.m) + 10).attr('y', e.y).attr('dy', '0.32em').text(e.s.label));
    }

    // 점에 올라가면 그 점이 커지고, 위에 말풍선이 떠오르며 인원 수가 올라간다
    const focus = svg.append('g').attr('class', 'focus').style('display', 'none');
    const guide = focus.append('line').attr('class', 'focus-guide').attr('y2', H - m.b);
    const ring = focus.append('circle').attr('class', 'focus-dot').attr('r', 6);
    const bubble = el('div', 'pt-tip');
    bubble.hidden = true;
    const bTop = el('span', 'pt-when'), bVal = el('b', 'pt-val');
    bubble.append(bTop, bVal);
    // 화면 낭독기에는 숫자가 다 올라간 뒤 한 번만 읽어 준다
    const said = el('span', 'visually-hidden');
    said.setAttribute('aria-live', 'polite');
    let cur = null, shown = 0, raf = 0, tapReady = false, kb = null;

    function point(best, mo) {
      const id = best.s.key + '-' + mo;
      if (cur === id) return;
      const first = cur == null;
      cur = id;
      const on = best.s.key === sel;
      const cx = x(mo), cy = y(best.v);
      focus.style('display', null).style('--c', on ? 'var(--line-stroke)' : 'var(--ink)');
      if (multi) peekLine(box, best.s.key);
      guide.attr('x1', cx).attr('x2', cx).attr('y1', cy + 8);
      ring.attr('cx', cx).attr('cy', cy);
      replay(ring.node(), 'pop');

      bTop.textContent = (multi ? best.s.label + ' ' : '') + mo + '월';
      const sx = box.clientWidth / W;
      bubble.style.left = cx * sx + 'px';
      bubble.style.top = (cy - 12) * sx + 'px';
      bubble.hidden = false;
      box.classList.add('focusing');
      // 가장자리에서는 말풍선이 그래프 밖으로 나가지 않게 한쪽으로 붙인다
      bubble.dataset.edge = cx < 70 ? 'start' : cx > W - 70 ? 'end' : '';
      if (first) replay(bubble, 'in');
      // 말풍선 숫자는 세어 올라가지 않고 처음부터 실제 값을 보여 준다(중간 값을 실제 인원으로 읽지 않게)
      setTipValue(best.v);
      said.textContent = bTop.textContent + ' ' + nf.format(best.v) + '명';
      kb = { s: best.s, mo };
    }

    function setTipValue(v) {
      cancelAnimationFrame(raf);
      shown = v;
      bVal.textContent = nf.format(v) + '명';
    }

    function hide() {
      cur = null;
      kb = null;
      cancelAnimationFrame(raf);
      focus.style('display', 'none');
      bubble.hidden = true;
      box.classList.remove('focusing');
      if (multi) peekLine(box, null);
    }

    const step = x.step();
    svg.append('g').selectAll('rect').data(MS).join('rect')
      .attr('x', (d) => x(d) - step / 2).attr('width', step).attr('y', 0).attr('height', H)
      .style('fill', 'transparent').style('cursor', multi && o.pick ? 'pointer' : 'default')
      .on('pointermove pointerdown', (ev, mo) => {
        const best = nearest(ev, mo);
        // 터치는 첫 번째 탭에 인원 수만 보여 주고, 같은 점을 한 번 더 누르면 그 역으로 옮긴다
        if (ev.type === 'pointerdown') tapReady = !!best && cur === best.s.key + '-' + mo;
        if (best) point(best, mo); else hide();
      })
      .on('pointerleave', (ev) => { if (ev.pointerType !== 'touch') hide(); })
      .on('click', (ev, mo) => {
        const best = nearest(ev, mo);
        if (ev.pointerType === 'touch' && !tapReady) return;
        if (multi && best && o.pick && best.s.key !== sel) o.pick(best.s);
      });

    // 키보드: 그래프에 초점을 두고 ←→로 달을, ↑↓로 다른 역 선을 고른다. Enter는 그 역으로 옮긴다.
    const byValue = (mo) => series.filter((s) => s.months[mo - 1] != null).sort((a, b) => b.months[mo - 1] - a.months[mo - 1]);
    const showAt = (s, mo) => { if (s && s.months[mo - 1] != null) point({ s, v: s.months[mo - 1] }, mo); };
    svg.attr('tabindex', 0)
      .attr('aria-label', o.aria + ' 화살표 키로 달마다 인원 수를 볼 수 있습니다.')
      .on('focus', () => {
        if (kb) return;
        const s = series.find((t) => t.key === sel) || series[0];
        const last = s.months.map((v, i) => (v == null ? 0 : i + 1)).filter(Boolean).pop();
        showAt(s, last);
      })
      .on('blur', hide)
      .on('keydown', (ev) => {
        if (!kb) return;
        let { s, mo } = kb;
        if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
          const d = ev.key === 'ArrowLeft' ? -1 : 1;
          let n = mo + d;
          while (n >= 1 && n <= 12 && s.months[n - 1] == null) n += d;
          if (n < 1 || n > 12) return;
          mo = n;
        } else if (ev.key === 'Home' || ev.key === 'End') {
          const has = s.months.map((v, i) => (v == null ? 0 : i + 1)).filter(Boolean);
          mo = ev.key === 'Home' ? has[0] : has[has.length - 1];
        } else if (multi && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown')) {
          const list = byValue(mo);
          const i = list.indexOf(s) + (ev.key === 'ArrowUp' ? -1 : 1);
          if (i < 0 || i >= list.length) return;
          s = list[i];
        } else if (ev.key === 'Enter' && multi && o.pick && s.key !== sel) {
          ev.preventDefault();
          const key = s.key;
          o.pick(s);
          // 다시 그린 그래프에 초점을 돌려준다
          const again = box.querySelector('svg');
          if (again && key) again.focus({ preventScroll: true });
          return;
        } else if (ev.key === 'Escape') {
          hide();
          return;
        } else {
          return;
        }
        ev.preventDefault();
        showAt(s, mo);
      });

    function nearest(ev, mo) {
      const py = d3.pointer(ev, svg.node())[1];
      let best = null;
      series.forEach((s) => {
        const v = s.months[mo - 1];
        if (v == null) return;
        const dist = Math.abs(y(v) - py);
        if (!best || dist < best.dist) best = { s, v, dist };
      });
      return best;
    }

    box.classList.remove('focusing', 'peeking');
    delete box.dataset.peek;
    box.replaceChildren(svg.node(), bubble, said);
    reveal(box, o.anim);
  }

  // CSS 애니메이션을 처음부터 다시 돌린다
  function replay(node, cls) {
    node.classList.remove(cls);
    void node.getBoundingClientRect();
    node.classList.add(cls);
  }

  // 그래프를 보기 어려운 사람을 위해 같은 숫자를 표로도 둔다 (접어 두고, 펼치면 보인다)
  function fillMonthTable(s, p) {
    const body = $('#month-table tbody');
    const cell = (v, st, i) => (v != null ? nf.format(v) + '명' : (EXCLUDED[st.code] || []).includes(i + 1) ? '원자료 오류로 제외' : '자료 없음');
    body.replaceChildren(...s.months.map((v, i) => {
      const tr = el('tr');
      tr.append(el('th', '', (i + 1) + '월'), el('td', '', cell(v, s, i)));
      if (p) tr.append(el('td', '', cell(p.months[i], p, i)));
      tr.firstChild.scope = 'row';
      return tr;
    }));
    const head = $('#month-table thead tr');
    head.replaceChildren(...['달', pairTag(s, p)].concat(p ? [pairTag(p, s)] : []).map((x) => { const th = el('th', '', x); th.scope = 'col'; return th; }));
    if (!p) head.children[1].textContent = '승하차 인원';
    $('#month-table caption').textContent = (p ? pairTag(s, p) + '과 ' + pairTag(p, s) + '의 ' : s.label + ' ') + '월별 승하차 인원';
  }

  function drawMonths(s, hi, lo, anim) {
    const p = pairOf(s);
    fillMonthTable(s, p);
    monthLines($('#month-chart'), [{ key: s.code, label: pairTag(s, p), months: s.months }].concat(p ? [{ key: p.code, label: pairTag(p, s), months: p.months }] : []), s.code, {
      anim,
      height: 240,
      pair: p ? p.code : null,
      // 두 선을 견줄 때는 숫자 이름표를 빼서 선이 어수선해지지 않게 한다
      marks: p ? [] : [hi, lo].filter((d, i, a) => a.indexOf(d) === i),
      aria: p ? pairTag(s, p) + '과 ' + pairTag(p, s) + '의 월별 승하차 인원을 견주는 선 그래프. ' + pairTag(s, p) + '은 실선, ' + pairTag(p, s) + '은 점선.'
        : s.label + ' 월별 승하차 인원 선 그래프. 가장 많은 달은 ' + hi.m + '월, 가장 적은 달은 ' + lo.m + '월.' + (EXCLUDED[s.code] ? ' ' + monthList(EXCLUDED[s.code]) + '은 원자료 오류로 제외.' : '')
    });
  }

  // 순위 목록에서 가리킨 역의 선을 그래프에서 앞으로 꺼내 강조한다. key가 없으면 원래대로 돌린다.
  function peekTop(key) { peekLine($('#top-chart'), key); }
  function peekLine(box, key) {
    const svg = box.querySelector('svg');
    if (!svg) return;
    // 목록에서도 같은 역의 행을 함께 표시한다
    if (box.id === 'top-chart') {
      document.querySelectorAll('#top-list button.peek').forEach((n) => n.classList.remove('peek'));
      if (key) { const r = document.querySelector('#top-list button[data-key="' + key + '"]'); if (r) r.classList.add('peek'); }
    }
    if (box.dataset.peek === (key || '')) return;
    box.dataset.peek = key || '';
    svg.querySelectorAll('.peek').forEach((n) => n.classList.remove('peek'));
    svg.querySelectorAll('.peek-lbl').forEach((n) => n.remove());
    const anchor = () => svg.querySelector('text.lbl, .focus');
    const raise = (n) => { if (n) svg.insertBefore(n, anchor()); };
    box.classList.toggle('peeking', !!key);
    if (!key) {
      // 고른 역의 선과 점이 다시 맨 위에 오게 한다
      raise(svg.querySelector('path.series.on'));
      raise(svg.querySelector('g.dots'));
      return;
    }
    const path = svg.querySelector('path.series[data-key="' + key + '"]');
    if (!path) return;
    raise(path);
    svg.querySelectorAll('[data-key="' + key + '"]').forEach((n) => { n.classList.add('peek'); raise(n); });
    const endAt = path.getAttribute('data-end');
    if (endAt && !path.classList.contains('on') && !path.classList.contains('pair')) {
      const [ex, ey] = endAt.split(',').map(Number);
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('class', 'lbl peek-lbl');
      t.setAttribute('x', ex + 10); t.setAttribute('y', ey); t.setAttribute('dy', '0.32em');
      t.textContent = path.getAttribute('data-label');
      svg.insertBefore(t, svg.querySelector('.focus'));
    }
  }

  let topSeries = [];
  function drawTop(s, anim) {
    monthLines($('#top-chart'), topSeries, s.code, {
      anim,
      height: 300,
      endLabel: true,
      pick: (t) => choose(t.key),
      aria: lineName(s.line) + ' 상위 역들의 월별 승하차 인원 선 그래프. 강조한 선은 ' + s.label + '.'
    });
  }

  function renderTop(s, same, anim) {
    $('#top-title').textContent = lineLocal(s.line) + '에서 많이 이용한 역';
    const ol = $('#top-list');
    ol.replaceChildren();
    const top = same.slice(0, 10);
    const outside = !top.includes(s) && !s.shared;
    const shown = outside ? top.concat(s) : top;
    topSeries = shown.map((t) => ({ key: t.code, label: t.label, months: t.months }));
    drawTop(s, anim);
    const row = (t) => {
      const li = el('li');
      const b = el('button');
      b.type = 'button';
      b.dataset.key = t.code;
      if (t === s) b.setAttribute('aria-current', 'true');
      const sw = el('span', 'b');
      sw.append(el('span'));
      const name = el('span', 'n', t.label);
      if (cutText(t)) name.append(' ', el('small', 'cut', cutText(t)));
      b.append(el('span', 'r', String(same.indexOf(t) + 1)), sw, name, el('span', 'v', koN(t.sum)));
      b.addEventListener('click', () => choose(t.code));
      b.addEventListener('pointerenter', (ev) => { if (ev.pointerType !== 'touch') peekTop(t.code); });
      b.addEventListener('pointerleave', () => peekTop(null));
      b.addEventListener('focus', () => peekTop(t.code));
      b.addEventListener('blur', () => peekTop(null));
      li.append(b);
      ol.append(li);
    };
    top.forEach(row);
    if (outside) {
      ol.append(el('li', 'gap', '⋮'));
      row(s);
    }
  }

  /* ---------- 두 역 견주기 ---------- */
  // 월별 그래프에 다른 역의 선을 점선으로 겹쳐, 두 역이 달마다 어떻게 다른지 본다. 수도권과 부산 역도 견줄 수 있다.
  function pairOf(s) {
    const p = stState.cmp && byCode.get(stState.cmp);
    return p && p !== s ? p : null;
  }
  // 이름이 같은 두 역(2호선 강남, 신분당선 강남)을 견줄 때는 호선을 앞에 붙여야 어느 쪽인지 알 수 있다
  const pairTag = (x, y) => (y && x.label === y.label ? lineLocal(x.line) + ' ' + x.label : x.label);
  const cmpOpen = $('#compare-open'), cmpOff = $('#compare-off'), cmpNow = $('#compare-now'),
    cmpPick = $('#compare-pick'), cmpQ = $('#compare-q'), cmpRes = $('#compare-results');
  function closeComparePick() {
    cmpPick.hidden = true;
    cmpOpen.setAttribute('aria-expanded', 'false');
    cmpQ.value = '';
    cmpRes.replaceChildren();
  }
  function setCompare(code) {
    stState.cmp = code;
    const s = cur();
    syncHash(s);
    renderCompare(s);
    drawMonths(s, ...hiLo(s));
  }
  function renderCompare(s) {
    const p = pairOf(s);
    const host = $('#stations');
    // 노선이 같으면 두 선이 같은 색이 되니, 견주는 역을 회색으로 그린다
    host.toggleAttribute('data-same-line', !!p && p.line === s.line);
    host.style.setProperty('--pair-line', LINE_COLOR[(p || s).line]);
    host.style.setProperty('--pair-stroke-light', LINE_STROKE[(p || s).line]);
    cmpNow.replaceChildren();
    cmpNow.hidden = !p;
    cmpOff.hidden = !p;
    cmpOpen.textContent = p ? '견줄 역 바꾸기' : '다른 역과 견주기';
    if (!p) return;
    const [h1] = hiLo(s), [h2] = hiLo(p);
    const cross = s.region !== p.region;
    const nm = (x) => withYeok(x.label) + '(' + (cross ? REGION_NAME[x.region] + ' ' : '') + lineLocal(x.line) + ')';
    const dn = (x) => withYeok(pairTag(x, x === s ? p : s));
    // 한쪽이라도 빈 달이 있으면, 두 역 모두 숫자가 있는 달만 더해 견준다
    const both = d3.range(12).filter((i) => s.months[i] != null && p.months[i] != null);
    const sumOf = (x) => d3.sum(both, (i) => x.months[i]);
    const vs = sumOf(s), vp = sumOf(p);
    const big = vs >= vp ? s : p;
    const ratio = Math.max(vs, vp) / Math.min(vs, vp);
    let t = (both.length < 12 ? '두 역 모두 숫자가 있는 ' + both.length + '개 달(' + monthList(d3.range(1, 13).filter((m) => !both.includes(m - 1))) + ' 제외)의 승하차 인원은 ' : '한 해 승하차 인원은 ')
      + nm(s) + ' ' + koN(vs) + ', ' + nm(p) + ' ' + koN(vp) + '입니다. ';
    t += ratio < 1.05 ? '두 역의 인원은 거의 같습니다. '
      : dn(big) + josa(dn(big), '이', '가') + ' 약 ' + ratio.toFixed(1) + '배 많습니다. ';
    t += h1.m === h2.m ? '두 역 모두 ' + h1.m + '월이 가장 붐볐습니다.'
      : '가장 붐빈 달은 ' + dn(s) + josa(dn(s), '이', '가') + ' ' + h1.m + '월, ' + dn(p) + josa(dn(p), '이', '가') + ' ' + h2.m + '월입니다.';
    if (cross) t += ' 부산은 1회용 승차권으로 탄 사람도 센 값이라 수도권 숫자와 세는 방법이 조금 다릅니다.';
    // 좁은 화면에서는 그래프 끝에 이름이 안 붙어서, 어느 선이 어느 역인지 범례로 알려 준다
    const key = el('ul', 'compare-key');
    [[s, ''], [p, 'pair']].forEach(([x, c]) => { const li = el('li', c); li.append(el('span', 'sw'), document.createTextNode(dn(x) + ' ' + (c ? '점선' : '실선'))); key.append(li); });
    cmpNow.append(key, el('p', '', t));
  }
  function renderCompareResults() {
    cmpRes.replaceChildren();
    const q = cmpQ.value.trim();
    if (!q) return;
    const here = cur();
    const list = searchListed(q).filter((x) => x.code !== here.code);
    if (!list.length) { cmpRes.append(el('li', 'more wide msg', notFound(q, '예: 서면, 잠실'))); return; }
    if (renamedNote(q)) cmpRes.append(el('li', 'more wide msg', renamedNote(q)));
    const LIMIT = window.innerWidth < 680 ? 8 : 12;
    list.slice(0, LIMIT).forEach((x) => {
      const li = el('li');
      const b = el('button');
      b.type = 'button';
      const dot = el('i');
      dot.style.setProperty('--c', LINE_COLOR[x.line]);
      b.append(dot, document.createTextNode(x.label), el('small', 'where', REGION_NAME[x.region] + ' ' + lineLocal(x.line)));
      b.setAttribute('aria-label', REGION_NAME[x.region] + ' ' + lineName(x.line) + ' ' + x.label + '과 견주기');
      b.addEventListener('click', () => { setCompare(x.code); closeComparePick(); cmpOpen.focus(); });
      li.append(b);
      cmpRes.append(li);
    });
    if (list.length > LIMIT) cmpRes.append(el('li', 'more', '외 ' + (list.length - LIMIT) + '개 역. 이름을 더 적어 보세요.'));
  }
  cmpOpen.addEventListener('click', () => {
    const show = cmpPick.hidden;
    if (!show) { closeComparePick(); return; }
    cmpPick.hidden = false;
    cmpOpen.setAttribute('aria-expanded', 'true');
    cmpQ.focus();
  });
  cmpOff.addEventListener('click', () => { setCompare(null); closeComparePick(); cmpOpen.focus(); });
  let cmpTimer = null;
  cmpQ.addEventListener('input', () => { clearTimeout(cmpTimer); cmpTimer = setTimeout(renderCompareResults, 120); });
  cmpQ.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { closeComparePick(); cmpOpen.focus(); }
    if (ev.key === 'Enter') {
      const first = searchListed(cmpQ.value).find((x) => x.code !== cur().code);
      if (first) { setCompare(first.code); closeComparePick(); cmpOpen.focus(); }
    }
  });

  /* ---------- 시간대별 ---------- */
  // 칸 20개: 06시 이전, 6~7시 … 23~24시, 24시 이후
  const hourName = (i) => (i === 0 ? '06시 이전' : i === 19 ? '24시 이후' : (i + 5) + '~' + (i + 6) + '시');
  const hourData = (s) => { const H = window.HOURLY || {}; return H[s.code] || H[s.code.split('-')[0]] || null; };
  const argmax = (a) => a.reduce((b, v, i) => (v > a[b] ? i : b), 0);
  let hourSel = null;

  function renderHourly(s) {
    const d = hourData(s);
    $('#hour-body').hidden = !d;
    $('#to-hour').hidden = !d;
    const none = $('#hour-none');
    none.hidden = !!d;
    if (!d) {
      none.textContent = !window.HOURLY ? '시간대별 자료를 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요.' : withYeok(s.label) + '은 시간대별 자료가 없습니다. 어느 역에 있는지는 아래 ‘자료\u00a0출처’\u2060에\u00a0적었습니다.';
      return;
    }
    drawHourly(s);
  }

  function drawHourly(s) {
    const d = hourData(s);
    if (!d || $('#hour-body').hidden) return;
    const day = stState.day || 0;
    const on = d[day * 2], off = d[day * 2 + 1];
    const dayName = day ? '휴일' : '평일';
    document.querySelectorAll('#hour-day button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.day === day)));

    const box = $('#hour-chart');
    const W = Math.max(300, box.clientWidth), H = 230, narrow = W < 520;
    const fs = textScale();
    const m = { t: 14, r: 14, b: 28 * fs, l: 52 * fs };
    const x = d3.scaleLinear().domain([0, 19]).range([m.l + 8, W - m.r - 4]);
    const y = d3.scaleLinear().domain([0, d3.max(on.concat(off))]).nice(4).range([H - m.b, m.t]);
    const ticks = y.ticks(4);
    const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('tabindex', 0).attr('role', 'img');
    const pOn = argmax(on), pOff = argmax(off);
    svg.attr('aria-label', s.label + ' ' + dayName + ' 시간대별 승하차 인원 선 그래프. 가장 많이 타는 때는 ' + hourName(pOn) + ', 가장 많이 내리는 때는 ' + hourName(pOff) + '.');
    svg.append('g').selectAll('line').data(ticks).join('line').attr('class', 'grid')
      .attr('x1', m.l).attr('x2', W - m.r).attr('y1', (v) => y(v)).attr('y2', (v) => y(v));
    svg.append('g').selectAll('text').data(ticks).join('text').attr('class', 'ax')
      .attr('x', m.l - 8).attr('y', (v) => y(v)).attr('dy', '0.32em').attr('text-anchor', 'end').text((v) => nf.format(v));
    const xt = narrow ? [1, 7, 13, 19] : [1, 4, 7, 10, 13, 16, 19];
    svg.append('g').selectAll('text').data(xt).join('text').attr('class', 'ax')
      .attr('x', (i) => x(i)).attr('y', H - 8).attr('text-anchor', 'middle').text((i) => (i === 19 ? '24시~' : (i + 5) + '시'));
    const ln = d3.line().curve(d3.curveMonotoneX).x((v, i) => x(i)).y((v) => y(v));
    [[off, 'var(--ink)', 2.5], [on, 'var(--line-stroke)', 3]].forEach(([a, c, w]) => {
      svg.append('path').attr('d', ln(a)).attr('fill', 'none').style('stroke', c).attr('stroke-width', w)
        .attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
    });
    [[off, pOff, 'var(--ink)'], [on, pOn, 'var(--line-stroke)']].forEach(([a, p, c]) => {
      svg.append('circle').attr('cx', x(p)).attr('cy', y(a[p])).attr('r', 4.5).style('fill', 'var(--paper)').style('stroke', c).attr('stroke-width', 2);
    });
    const guide = svg.append('line').attr('class', 'hour-guide').attr('y1', m.t).attr('y2', H - m.b).style('display', 'none');
    const rings = [[off, 'var(--ink)'], [on, 'var(--line-stroke)']].map(([a, c]) => svg.append('circle').attr('r', 5.5)
      .style('fill', c).style('stroke', 'var(--paper)').attr('stroke-width', 2).style('display', 'none'));
    const read = $('#hour-read');
    const idle = '시간대를 가리키거나 누르면 인원이 나옵니다.';
    function show(i) {
      if (i == null) { hourSel = null; guide.style('display', 'none'); rings.forEach((r) => r.style('display', 'none')); read.textContent = idle; return; }
      hourSel = i;
      guide.style('display', null).attr('x1', x(i)).attr('x2', x(i));
      [off[i], on[i]].forEach((v, k) => rings[k].style('display', null).attr('cx', x(i)).attr('cy', y(v)));
      read.replaceChildren(el('b', '', hourName(i)), document.createTextNode(' 탄 사람 ' + nf.format(on[i]) + '명, 내린 사람 ' + nf.format(off[i]) + '명'));
    }
    const near = (ev) => { const r = svg.node().getBoundingClientRect(); const px = (ev.clientX - r.left) * (W / r.width); return Math.max(0, Math.min(19, Math.round(x.invert(px)))); };
    svg.on('pointermove pointerdown', (ev) => show(near(ev)))
      .on('pointerleave', (ev) => { if (ev.pointerType !== 'touch') show(null); })
      .on('keydown', (ev) => {
        const k = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
        if (k) { ev.preventDefault(); show(Math.max(0, Math.min(19, (hourSel == null ? (k > 0 ? -1 : 20) : hourSel) + k))); }
        else if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); show(ev.key === 'Home' ? 0 : 19); }
        else if (ev.key === 'Escape') show(null);
      })
      .on('blur', () => show(null));
    box.replaceChildren(svg.node());
    show(null);

    const sum = $('#hour-sum');
    sum.replaceChildren();
    const t = (x2) => sum.append(document.createTextNode(x2));
    t(dayName + '에는 ');
    if (pOn === pOff) { sum.append(el('b', '', hourName(pOn))); t('에 가장 많이 타고 내립니다. '); }
    else {
      sum.append(el('b', '', hourName(pOff))); t('에 가장 많이 내리고(' + nf.format(off[pOff]) + '명), ');
      sum.append(el('b', '', hourName(pOn))); t('에 가장 많이 탑니다(' + nf.format(on[pOn]) + '명). ');
    }
    t('‘06시 이전’은 첫차부터 6시까지, ‘24시 이후’는 자정 뒤 막차까지입니다.');

    $('#hour-table caption').textContent = s.label + ' ' + dayName + ' 시간대별 하루 평균 승하차 인원';
    $('#hour-table tbody').replaceChildren(...on.map((v, i) => {
      const tr = el('tr'); const th = el('th', '', hourName(i)); th.scope = 'row';
      tr.append(th, el('td', '', nf.format(v) + '명'), el('td', '', nf.format(off[i]) + '명'));
      return tr;
    }));
  }

  $('#to-hour').addEventListener('click', () => { const h = $('#hour-title'); h.setAttribute('tabindex', '-1'); h.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' }); h.focus({ preventScroll: true }); });
  document.querySelectorAll('#hour-day button').forEach((b) => b.addEventListener('click', () => { stState.day = +b.dataset.day; drawHourly(cur()); }));

  /* ---------- home ---------- */
  // 메인 화면: 두 지역의 가장 붐빈 역, 노선별 합계, 많이 이용한 역 10곳. 고르면 주소가 #역코드로 바뀌며 역 화면으로 간다.
  fill('capCount', String(inRegion('capital').length));
  fill('busCount', String(inRegion('busan').length));
  // 앞으로 가기·뒤로 가기가 메인 화면과 역 화면을 오가게, 메인에서 고를 때는 기록을 쌓는다
  const goStation = (code, line) => {
    stState.line = line || null;
    stState.code = code;
    // 뒤로 왔을 때 보던 자리로 돌아가도록, 떠나기 전에 메인 기록에 자리를 적어 둔다
    history.replaceState({ y: window.scrollY }, '');
    location.hash = code;
  };
  const lineTotals = (r) => lineNos.filter((l) => regionOf(l) === r).map((l) => {
    const list = stations.filter((s) => s.line === l);
    return { l, n: list.length, sum: d3.sum(list, (s) => s.sum), cut: list.some((s) => EXCLUDED[s.code]) };
  }).sort((a, b) => b.sum - a.sum);
  const totals = { capital: lineTotals('capital'), busan: lineTotals('busan') };
  // 수도권 2호선과 부산 노선은 열 배 넘게 차이 나서, 같은 눈금이면 부산 선이 점만 남는다. 지역마다 가장 많은 노선을 기준으로 그린다.
  const railMax = { capital: totals.capital[0].sum, busan: totals.busan[0].sum };

  function homeSign(s) {
    const b = el('button', 'sign home-sign');
    b.type = 'button';
    b.style.setProperty('--line', LINE_COLOR[s.line]);
    b.style.setProperty('--line-bg', LINE_SURFACE[s.line]);
    b.style.setProperty('--line-fg', fgOf(s.line));
    b.setAttribute('aria-label', REGION_NAME[s.region] + '에서 가장 많이 이용한 역: ' + lineName(s.line) + ' ' + withYeok(s.label) + ', ' + koN(s.sum) + '. 이 역 보기');
    // 버튼 안에는 글자 요소만 넣을 수 있어 div 대신 span을 쓰고 모양은 CSS로 맞춘다
    const top = el('span', 'sign-line');
    const badge = el('span', isNum(s.line) ? 'badge' : 'badge word', lineShort(s.line));
    top.append(badge, el('span', '', lineLocal(s.line)), el('span', 'kicker', REGION_NAME[s.region] + ' 1위'));
    const names = el('span', 'sign-names');
    const nm = el('span', 'sign-name', s.label);
    nm.style.setProperty('--len', Math.max(4, s.label.length));
    names.append(nm, el('span', 'sign-en', splitSub((window.STATION_EN || {})[s.code] || '')[0]));
    const band = el('span', 'sign-band');
    band.append(el('span', '', s.year + '년 승하차 인원'), el('b', '', koN(s.sum)));
    b.append(top, names, band);
    b.addEventListener('click', () => goStation(s.code));
    return b;
  }

  function homeRegion(r) {
    const box = el('section', 'home-region');
    box.dataset.region = r;
    const h = el('h2');
    // 휴대폰에서는 바로 위 지역 버튼과 이름이 겹쳐 글자는 숨기고 화면 읽기용으로만 남긴다
    h.append(el('span', 'rname', REGION_NAME[r]));
    h.id = 'hr-' + r;
    h.append(el('small', '', inRegion(r).length + '개 역'));
    box.setAttribute('aria-labelledby', h.id);
    box.append(h, homeSign(inRegion(r)[0]));

    // 길이가 같은 10곳을 먼저 두어 두 지역이 같은 높이에서 견주어지게 하고, 노선 수가 다른 노선 목록은 뒤에 둔다
    box.append(el('h3', '', '많이 이용한 역 10곳'),
      el('p', 'h3-note', '환승역은 원자료처럼 노선마다 따로 셉니다. 줄을 누르면 그 역을 봅니다.'));
    const ol = el('ol', 'home-rank');
    inRegion(r).slice(0, 10).forEach((s, i) => {
      const li = el('li');
      const b = el('button');
      b.type = 'button';
      b.setAttribute('aria-label', (i + 1) + '위 ' + lineName(s.line) + ' ' + withYeok(s.label) + ', ' + koN(s.sum));
      const n = el('span', 'n');
      const dot = el('i');
      dot.style.setProperty('--c', LINE_COLOR[s.line]);
      n.append(dot, document.createTextNode(s.label), el('small', '', lineLocal(s.line)));
      b.append(el('span', 'r', String(i + 1)), n, el('span', 'v', koN(s.sum)));
      b.addEventListener('click', () => goStation(s.code));
      li.append(b);
      ol.append(li);
    });
    box.append(ol);

    box.append(el('h3', '', '노선별 승하차 인원'),
      el('p', 'h3-note', '노선에 속한 역의 한 해 인원을 더했습니다. 선 길이는 ' + REGION_NAME[r] + '에서 가장 많은 노선을 기준으로 그렸습니다. 줄을 누르면 그 노선의 역을 봅니다.'
        + (totals[r].some((t) => t.cut) ? ' ‘일부 달 제외’는 원자료 오류로 뺀 달이 있어 실제보다 적은 합계입니다.' : '')));
    const ul = el('ul', 'rails');
    totals[r].forEach((t, k) => {
      const li = el('li');
      const b = el('button');
      b.type = 'button';
      b.setAttribute('aria-label', lineName(t.l) + ' ' + t.n + '개 역, ' + koN(t.sum) + (t.cut ? '(일부 달 제외)' : '') + '. 이 노선 역 보기');
      const chip = el('span', isNum(t.l) ? 'tr fill' : 'tr fill word', lineShort(t.l));
      chip.style.setProperty('--c', LINE_SURFACE[t.l]);
      chip.style.setProperty('--fg', fgOf(t.l));
      const rail = el('span', 'rail');
      const bar = el('i');
      bar.style.setProperty('--w', (t.sum / railMax[r]) * 100 + '%');
      bar.style.setProperty('--c', LINE_STROKE[t.l]);
      bar.style.setProperty('--c0', LINE_COLOR[t.l]);
      bar.style.setProperty('--k', k);
      rail.append(bar);
      const v = el('span', 'v', koN(t.sum));
      if (t.cut) v.append(el('small', 'cut', '일부 달 제외'));
      b.append(chip, rail, v);
      b.addEventListener('click', () => goStation(stations.find((s) => s.line === t.l).code, t.l));
      li.append(b);
      ul.append(li);
    });
    box.append(ul);
    return box;
  }
  $('#home-regions').append(homeRegion('capital'), homeRegion('busan'));

  // 휴대폰에서는 두 지역을 이어 쌓으면 너무 길어서, 지역 버튼으로 한 곳씩 보여 준다. 넓은 화면에서는 버튼을 숨기고 나란히 둔다.
  const homeSwitch = $('#home-switch');
  function showHomeRegion(r) {
    $('#home-regions').dataset.show = r;
    homeSwitch.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.region === r)));
  }
  ['capital', 'busan'].forEach((r) => {
    const b = el('button', 'region-btn', REGION_NAME[r]);
    b.type = 'button';
    b.dataset.region = r;
    b.addEventListener('click', () => showHomeRegion(r));
    homeSwitch.append(b);
  });
  showHomeRegion('capital');

  // 수도권·부산, 평일·휴일 같은 토글: 선택 표시가 물방울처럼 움직인다.
  // 가는 쪽 끝이 먼저 튀어 나가 늘어나고, 반대쪽 끝이 늦게 따라와 모이면서 살짝 출렁인다.
  const dropSpring = (t) => 1 - Math.exp(-9 * t) * Math.cos(9 * t);
  const dropSlow = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  document.querySelectorAll('.region-switch').forEach((sw) => {
    const thumb = el('i', 'thumb');
    thumb.setAttribute('aria-hidden', 'true');
    sw.prepend(thumb);
    const place = () => {
      const on = sw.querySelector('[aria-pressed="true"]');
      if (!on || !on.offsetWidth) return;
      const L1 = on.offsetLeft, W1 = on.offsetWidth, H = on.offsetHeight;
      // 움직이는 도중에 다시 누르면 지금 보이는 자리에서 새로 출발한다(끝 자리로 튀지 않게)
      const prev = thumb._g && { L: thumb.offsetLeft, W: thumb.offsetWidth };
      thumb.getAnimations().forEach((an) => an.cancel());
      thumb.style.left = L1 + 'px';
      thumb.style.width = W1 + 'px';
      thumb.style.height = H + 'px';
      if (prev && thumb._on !== on && !REDUCE && thumb.animate) {
        const L0 = prev.L, R0 = prev.L + prev.W, R1 = L1 + W1, right = L1 > L0;
        const N = 36, kf = [];
        for (let k = 0; k <= N; k++) {
          const t = k / N, lead = dropSpring(t), slow = dropSlow(t);
          const L = L0 + (L1 - L0) * (right ? slow : lead);
          const R = R0 + (R1 - R0) * (right ? lead : slow);
          kf.push({ left: L + 'px', width: Math.max(8, R - L) + 'px', transform: 'scaleY(' + (1 - 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.04 * Math.sin(Math.PI * 3 * t) * (1 - t)).toFixed(3) + ')', offset: t });
        }
        thumb.animate(kf, { duration: 440, easing: 'linear' });
      }
      thumb._g = { L: L1, W: W1 };
      thumb._on = on;
      sw.classList.add('slide');
    };
    new MutationObserver(place).observe(sw, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
    new ResizeObserver(place).observe(sw);
    place();
  });

  // 가로로 미는 줄(노선 버튼, 검색 후보): 오른쪽에 더 있는지 표시해 CSS가 끝을 흐리게 한다
  document.querySelectorAll('.line-row, #st-results').forEach((row) => {
    const f = () => { row.dataset.more = row.scrollWidth - row.clientWidth - row.scrollLeft > 4 ? '1' : '0'; };
    row.addEventListener('scroll', f, { passive: true });
    new ResizeObserver(f).observe(row);
    new MutationObserver(f).observe(row, { childList: true });
    f();
  });

  // 메인 화면 검색: 두 지역을 함께 찾는다
  const hq = $('#home-q');
  const homeMatches = () => searchListed(hq.value);
  // 두 지역 모두에서 이름·노선으로 찾는다. 메인 검색과 견주기 검색이 함께 쓴다.
  function searchListed(text) {
    const toks = tokens(text);
    if (!toks.length) return [];
    return groupSame(listed.filter((s) => hits(s, toks))
      .map((s, i) => ({ s, i, r: nameRank(s, toks) }))
      .sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.s));
  }
  function renderHomeResults() {
    const ul = $('#home-results');
    ul.replaceChildren();
    if (!hq.value.trim()) return;
    const list = homeMatches();
    if (!list.length) {
      ul.append(el('li', 'more wide msg', notFound(hq.value.trim(), '예: 강남, 서면')));
      return;
    }
    if (renamedNote(hq.value)) ul.append(el('li', 'more wide msg', renamedNote(hq.value)));
    const LIMIT = window.innerWidth < 680 ? 8 : 12;
    list.slice(0, LIMIT).forEach((s) => {
      const li = el('li');
      const b = el('button');
      b.type = 'button';
      const dot = el('i');
      dot.style.setProperty('--c', LINE_COLOR[s.line]);
      b.append(dot, document.createTextNode(s.label), el('small', 'where', REGION_NAME[s.region] + ' ' + lineLocal(s.line)));
      b.setAttribute('aria-label', REGION_NAME[s.region] + ' ' + lineName(s.line) + ' ' + s.label);
      b.addEventListener('click', () => goStation(s.code));
      li.append(b);
      ul.append(li);
    });
    if (list.length > LIMIT) ul.append(el('li', 'more', '외 ' + (list.length - LIMIT) + '개 역'));
  }
  let ht = null;
  hq.addEventListener('input', () => { clearTimeout(ht); ht = setTimeout(renderHomeResults, 120); });
  // 자료를 불러오는 동안 미리 친 말이 있으면 바로 찾아 준다
  if (hq.value.trim()) renderHomeResults();
  hq.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter') return;
    const first = homeMatches()[0];
    if (first) goStation(first.code);
  });

  /* ---------- start ---------- */
  // 주소에 역 코드가 있으면 역 화면, 없으면 메인 화면. 뒤로 가기와 주소를 직접 고친 경우에도 따라간다.
  let homeSeen = false;
  // 화면이 바뀌면 키보드 초점을 새 화면 제목으로 옮긴다. 그래야 Tab을 처음부터 다시 누르지 않고, 화면 읽기 프로그램도 바뀐 화면을 읽는다.
  // y: 뒤로 가기로 돌아온 화면에서 보던 자리. 브라우저가 자리를 되돌리는 때와 겹치지 않게 한 프레임 뒤에 한 번 더 맞춘다.
  const arrive = (h, y) => {
    const go = () => window.scrollTo({ top: y || 0, behavior: 'instant' });
    go();
    if (y) requestAnimationFrame(go);
    h.focus({ preventScroll: true });
  };
  // 휴대폰에서는 역명판이 노선 버튼과 검색 아래에 있어, 메인이나 링크로 들어오면 고른 역이 첫 화면에 보이게 역명판으로 바로 내려간다
  const toSign = () => {
    if (window.innerWidth >= 900) return false;
    const go = () => window.scrollTo(0, window.scrollY + $('#sign').getBoundingClientRect().top - 12);
    go();
    // 메인에서 넘어올 때는 화면이 바뀌는 사이에 높이가 달라질 수 있어, 한 프레임 뒤에 한 번 더 맞춘다
    requestAnimationFrame(go);
    return true;
  };
  function route(first) {
    const c = codeFromHash();
    const was = root.dataset.view;
    root.dataset.view = c ? 'station' : 'home';
    if (!c) {
      stState.cmp = null;
      document.title = HOME_TITLE;
      // 부산 역을 보다 돌아오면 휴대폰 메인도 부산을 보여 준다
      if (!first) showHomeRegion(stState.region);
      // 노선 선은 이제 화면 아래쪽에 있어서, 선이 그어지는 모습은 그 자리가 보일 때 한 번만 보여 준다
      if (!homeSeen && !REDUCE && 'IntersectionObserver' in window) {
        homeSeen = true;
        const io = new IntersectionObserver((es) => {
          if (!es.some((e) => e.isIntersecting)) return;
          document.querySelectorAll('.rails').forEach((u) => u.classList.add('grow'));
          io.disconnect();
        }, { threshold: 0.2 });
        document.querySelectorAll('.rails').forEach((u) => io.observe(u));
      }
      if (was !== 'home' && !first) arrive($('#home-title'), (history.state || {}).y);
      return;
    }
    if (c !== stState.code) { stState.line = null; stState.code = c; }
    stState.cmp = cmpFromHash();
    routing = true;
    renderStations(!first);
    routing = false;
    if (first) toSign();
    else if (was !== 'station') { arrive($('#st-title')); toSign(); }
  }
  route(true);
  window.APP_READY = true; // 끝까지 그렸다는 표시. 없으면 index.html이 오류 안내를 보여 준다.
  // 본문으로 건너뛰기: 주소의 # 부분이 화면 이동에 쓰이니, 주소는 건드리지 않고 초점만 옮긴다
  const skip = document.querySelector('.skip-link');
  if (skip) skip.addEventListener('click', (e) => {
    e.preventDefault();
    const t = [...document.querySelectorAll('main h1[tabindex]')].find((x) => x.offsetParent) || document.querySelector('main');
    t.focus();
  });
  window.addEventListener('hashchange', () => route(false));

  let lastW = window.innerWidth, rt = null;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - lastW) < 4) return;
    lastW = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(() => { if (root.dataset.view === 'station') { drawMonths(cur(), ...hiLo(cur())); drawTop(cur()); drawHourly(cur()); } }, 150);
  });
  function hiLo(s) {
    const known = s.months.map((v, i) => ({ m: i + 1, v })).filter((p) => p.v != null);
    return [known.reduce((a, b) => (b.v > a.v ? b : a)), known.reduce((a, b) => (b.v < a.v ? b : a))];
  }
  // 설치한 앱이 인터넷 없이도 열리도록 서비스 워커를 등록한다(https 또는 localhost에서만 동작)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
})();
