/* 한자 공부 — 한국어문회 한자능력검정 8급~4급 · 매일 테스트 · 간격 반복 · 기록 캘린더 */
(() => {
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app'), nav = $('#nav');
const LV = window.LEVELS;
/* 한 글자: { h 한자, s 대표음, m 대표훈, hm 전체 훈음, lv 급수번호, r 부수, st 총획 } */
/* rd: 모든 훈음 목록 (金 → ['쇠 금', '성(姓) 김']) — 두 번째 훈음도 시험에 나오도록 */
const ALL = window.HANJA.map(([h, s, m, hm, lv, r, st]) => ({ h, s, m, hm, lv, r, st, rd: hm.split(' / ') }));
const BY = Object.fromEntries(ALL.map(c => [c.h, c]));
const LV_COUNT = LV.map((_, i) => ALL.filter(c => c.lv === i).length);
const cum = i => LV_COUNT.slice(0, i + 1).reduce((a, b) => a + b, 0);

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chev = '<svg class="chev" viewBox="0 0 8 13"><path d="M1 1l5.5 5.5L1 12"/></svg>';
const shuffle = a => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
const hm1 = c => `${c.m} ${c.s}`;                       // 대표 훈음 (예: 학교 교)

/* ── 설정 ── */
const target = () => Math.min(store.get('hj.target', 0), LV.length - 1);   // 목표 급수 번호
const perDay = () => store.get('hj.perDay', 10);
const PASS = 0.8, REV_MAX = 15;
/* 목표 급수 시험 범위 = 8급부터 목표 급수까지 (한국어문회는 아래 급수 한자를 모두 포함) */
const pool = () => ALL.filter(c => c.lv <= target());

/* ── 날짜 · 간격 반복 ── */
const dkey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayIdx = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
const SRS_GAP = [1, 3, 7, 14, 30];
const srs = () => store.get('hj.srs', {});
function srsDue(limit) {
  const S = srs(), t = dayIdx(), inPool = new Set(pool().map(c => c.h));
  return Object.entries(S).filter(([h, v]) => v.due <= t && inPool.has(h)).sort((a, b) => a[1].due - b[1].due || a[1].box - b[1].box).slice(0, limit).map(([h]) => h);
}
function srsUpdate(right, wrong) {
  const S = srs(), t = dayIdx();
  right.forEach(h => { const v = S[h] || { box: -1 }; const box = Math.min(v.box + 1, SRS_GAP.length - 1); S[h] = { box, due: t + SRS_GAP[box] }; });
  wrong.forEach(h => { S[h] = { box: 0, due: t + 1 }; });
  store.set('hj.srs', S);
}
function srsStats() {
  const P = new Set(pool().map(c => c.h)), S = Object.entries(srs()).filter(([h]) => P.has(h)).map(([, v]) => v), t = dayIdx();
  return { seen: S.length, today: S.filter(v => v.due <= t).length, tomorrow: S.filter(v => v.due === t + 1).length, master: S.filter(v => v.box >= 3).length };
}
const tLog = () => store.get('hj.log', {});
function streak() {
  const log = tLog(); let n = 0; const d = new Date();
  if (!(log[dkey(d)] && log[dkey(d)].pass)) d.setDate(d.getDate() - 1);
  while (log[dkey(d)] && log[dkey(d)].pass) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
/* 오늘의 세트: 아직 안 본 새 한자(급수 순서대로) + 복습 날짜가 된 한자 */
function todaySet() {
  const today = dkey();
  let cur = store.get('hj.today', null);
  if (cur && cur.date === today && cur.tg === target()) return cur;
  const S = srs(), rev = srsDue(REV_MAX);
  const fresh = pool().filter(c => !S[c.h] && !rev.includes(c.h)).slice(0, perDay()).map(c => c.h);
  cur = { date: today, tg: target(), fresh, rev };
  store.set('hj.today', cur);
  return cur;
}

/* ── 활동 링 ── */
const RC = { red: '#fa114f', green: '#34c759', blue: '#0a84ff' };
function rings(size, stroke, list, gap = 2) {
  let out = `<svg class="rings" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`;
  list.forEach((r, k) => {
    const rad = size / 2 - stroke / 2 - k * (stroke + gap); if (rad <= 0) return;
    const C = 2 * Math.PI * rad, p = Math.max(0, Math.min(r.pct, 1));
    out += `<circle cx="${size / 2}" cy="${size / 2}" r="${rad}" fill="none" stroke="${r.color}" stroke-opacity=".18" stroke-width="${stroke}"/>`;
    if (p > 0) out += `<circle class="rg" cx="${size / 2}" cy="${size / 2}" r="${rad}" fill="none" stroke="${r.color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})" style="--c:${C}"/>`;
  });
  return out + '</svg>';
}
const dayPct = r => r ? r.best / r.total : 0;
function weekDays() {
  const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, k) => { const d = new Date(mon); d.setDate(mon.getDate() + k); return d; });
}
function svgIcon(n) {
  const p = {
    flame: 'M12 2c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1.2 2.6 2.2 3C10.5 7.5 11 4.5 12 2z',
    x: 'M6.4 5L12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z',
    card: 'M4 5h16v14H4zM6 7v10h12V7z',
    list: 'M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z',
  }[n];
  return `<svg viewBox="0 0 24 24" width="18" height="18"><path fill="#fff" d="${p}"/></svg>`;
}

/* ── 발음 (훈음을 한국어로 읽어 줌) ── */
function speak(t) {
  if (!('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.rate = 0.9; speechSynthesis.speak(u); } catch {}
}
const spk = t => `<button class="spk" type="button" data-say="${esc(t)}" aria-label="읽어 주기"><svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg></button>`;
const bindSpk = (root = document) => root.querySelectorAll('.spk').forEach(b => b.onclick = e => { e.stopPropagation(); speak(b.dataset.say); });

/* ── Shell ── */
let prevDepth = 0;
function setNav({ back, title = '', act = '' } = {}) {
  nav.innerHTML = `<div class="nav-row">
    ${back ? `<a class="nav-back" href="${back.href}"><svg viewBox="0 0 13 21"><path d="M11 1.5L2 10.5l9 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${esc(back.label)}</a>` : '<span class="nav-back"></span>'}
    <span class="nav-title">${esc(title)}</span><span class="nav-act">${act}</span></div>`;
}
function render(html, depth) {
  app.innerHTML = `<div class="view ${depth < prevDepth ? 'back' : ''}">${html}</div>`;
  prevDepth = depth; window.scrollTo(0, 0); onScroll();
}
const gear = '<a href="#/settings" aria-label="설정" class="gear"><svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1l.4 2.6h4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5L19.4 13zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg></a>';
const lvPicker = (cur, base) => `<div class="lvpick">${LV.map((l, i) => `<a class="lv ${i === cur ? 'on' : ''}" href="${base}${i}">${l}</a>`).join('')}</div>`;

/* ── 홈 ── */
function home() {
  const tg = target(), P = pool(), cur = todaySet(), log = tLog(), r = log[cur.date], st = srsStats();
  const wk = weekDays(), wkDone = wk.filter(d => log[dkey(d)] && log[dkey(d)].pass).length;
  const n = cur.fresh.length + cur.rev.length, wrongN = Object.keys(store.get('hj.wrong', {})).length;
  setNav({ title: '한자 공부', act: gear });
  render(`
    <p class="eyebrow">${new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}</p>
    <h1 class="large" style="margin-top:0">한자 공부</h1>
    <div class="sec-h">목표 급수 <span class="sec-sub">한국어문회 · ${LV[tg]} 시험 범위 ${P.length}자</span></div>
    ${lvPicker(tg, '#/target/')}

    <div class="weekstrip">${wk.map(d => { const k = dkey(d), x = log[k]; return `
      <div class="wd ${k === cur.date ? 'now' : ''}"><span>${'월화수목금토일'[(d.getDay() + 6) % 7]}</span>
      ${rings(32, 4, [{ pct: dayPct(x), color: RC.red }], 1.5)}${x && x.pass ? '<i class="wcheck"></i>' : ''}</div>`; }).join('')}</div>

    <section class="act">
      <div class="act-ring">${rings(150, 17, [
        { pct: dayPct(r), color: RC.red },
        { pct: st.seen / P.length, color: RC.blue },
        { pct: st.master / P.length, color: RC.green }])}</div>
      <div class="act-stats">
        <div><small>오늘 테스트</small><b style="color:${RC.red}">${r ? r.best : 0}<em>/${n || 0}</em></b></div>
        <div><small>배운 한자</small><b style="color:${RC.blue}">${st.seen}<em>/${P.length}</em></b></div>
        <div><small>장기 기억</small><b style="color:${RC.green}">${st.master}<em>자</em></b></div>
      </div>
    </section>

    <section class="glass">
      <div class="gl-row"><div><b>오늘의 테스트</b><span>${n ? `새 한자 ${cur.fresh.length}${cur.rev.length ? ` · 복습 ${cur.rev.length}` : ''} · ${Math.round(PASS * 100)}점 이상 완료` : `${LV[tg]} 범위를 모두 배웠어요 · 목표 급수를 올려 보세요`}</span></div>
        ${r ? `<span class="badge2 ${r.pass ? 'ok' : 'warn'}">${r.pass ? '완료' : `${Math.round(dayPct(r) * 100)}점`}</span>` : ''}</div>
      ${n ? `<a class="btn-primary" href="#/test">${r ? (r.pass ? '다시 풀기' : '재도전') : '시작하기'}</a>
      <a class="btn-plain" href="#/study">카드로 먼저 보기</a>` : ''}
    </section>

    <div class="sec-h">급수별 진도 <span class="sec-sub">파랑 배운 한자 · 초록 장기 기억</span></div>
    <div class="group-list lvprog">${LV.map((l, i) => { if (i > tg) return ''; const cs = ALL.filter(c => c.lv === i), S = srs();
      const seen = cs.filter(c => S[c.h]).length, mst = cs.filter(c => S[c.h] && S[c.h].box >= 3).length;
      return `<a class="lvp" href="#/cards/${i}"><b>${l}</b><span class="bar"><i class="s" style="width:${seen / cs.length * 100}%"></i><i class="m" style="width:${mst / cs.length * 100}%"></i></span><em>${seen}/${cs.length}</em></a>`; }).join('')}</div>

    <div class="sec-h">공부하기</div>
    <div class="group-list">
      <a class="row" href="#/cards/${tg}"><span class="ic sf" style="background:#5856d6">${svgIcon('card')}</span><span class="t"><b>급수별 카드</b><small>한자를 보고 훈음 떠올리기 · 알아요/몰라요</small></span>${chev}</a>
      <a class="row" href="#/list/${tg}"><span class="ic sf" style="background:#0a84ff">${svgIcon('list')}</span><span class="t"><b>한자 목록</b><small>급수별 ${ALL.length}자 · 훈음·부수·획수 · 검색</small></span>${chev}</a>
      <a class="row" href="#/wrong"><span class="ic sf" style="background:#ff9500">${svgIcon('x')}</span><span class="t"><b>틀린 한자</b><small>${wrongN}자 · 두 번 연속 맞히면 빠져요</small></span>${chev}</a>
    </div>
    <div class="sec-h">기록</div>
    <div class="group-list">
      <a class="row" href="#/cal"><span class="ic sf" style="background:${RC.red}">${svgIcon('flame')}</span><span class="t"><b>연속 학습</b><small>${streak()}일째 · 이번 주 ${wkDone}/7일 · 캘린더 보기</small></span>${chev}</a>
    </div>
    <div class="sec-h">복습 일정 <span class="sec-sub">맞히면 1·3·7·14·30일 뒤에 다시 나와요</span></div>
    <div class="srsbar">
      <div><b>${st.today}</b><span>오늘 복습</span></div>
      <div><b>${st.tomorrow}</b><span>내일 예정</span></div>
      <div><b style="color:${RC.green}">${st.master}</b><span>장기 기억</span></div>
    </div>`, 0);
}

/* ── 카드 덱 ── */
function cardDeck(chars) {
  const known = new Set(store.get('hj.known', []));
  let only = store.get('hj.onlyUnknown', false);
  let list = only ? chars.filter(c => !known.has(c.h)) : chars.slice(), i = 0;
  const html = `
    <div class="deckbar"><span id="cnt"></span><label class="sw"><input type="checkbox" id="ou" ${only ? 'checked' : ''}><span></span>모르는 것만</label></div>
    <div class="flash hj" id="fc"><div class="inner">
      <div class="face front"><small id="fsrc"></small><p id="ff" class="hz"></p><em class="tap">탭해서 훈음 보기</em></div>
      <div class="face back"><small>훈음</small><p id="fb"></p><em id="fx"></em>${spk('')}</div></div></div>
    <div class="fc-nav"><button class="pbtn no" id="no" type="button">몰라요</button><button class="pbtn" id="shuf" type="button">섞기</button><button class="pbtn yes" id="yes" type="button">알아요</button></div>`;
  const mount = () => {
    const fc = $('#fc'), sp = fc.querySelector('.spk');
    const show = () => {
      fc.classList.remove('flip');
      if (!list.length) { $('#ff').textContent = '🎉'; $('#fb').textContent = '모두 외웠어요'; $('#fx').textContent = '"모르는 것만"을 끄면 전체를 다시 볼 수 있어요'; $('#fsrc').textContent = ''; $('#cnt').textContent = '0자 남음'; return; }
      const c = list[i % list.length];
      setTimeout(() => { if (!$('#ff')) return; $('#ff').textContent = c.h; $('#fb').textContent = c.hm; $('#fx').textContent = `부수 ${c.r} · 총 ${c.st}획`; sp.dataset.say = c.hm.replace(/\//g, ','); $('#fsrc').textContent = LV[c.lv] + (known.has(c.h) ? ' · 외움' : ''); }, 120);
      $('#cnt').textContent = `${(i % list.length) + 1} / ${list.length}`;
    };
    fc.onclick = () => fc.classList.toggle('flip');
    sp.onclick = e => { e.stopPropagation(); speak(sp.dataset.say); };
    const save = () => store.set('hj.known', [...known]);
    /* 카드에서 알아요/몰라요도 복습 일정에 반영 (같은 글자는 하루 한 번만) */
    const sync = (h, ok) => { const k = 'hj.cardDay', m = store.get(k, {}), t = dkey(); if (m[h] === t) return; m[h] = t; store.set(k, m); srsUpdate(ok ? [h] : [], ok ? [] : [h]); };
    $('#yes').onclick = () => { if (!list.length) return; known.add(list[i % list.length].h); save(); sync(list[i % list.length].h, true); if (only) list.splice(i % list.length, 1); else i++; show(); };
    $('#no').onclick = () => { if (!list.length) return; known.delete(list[i % list.length].h); save(); sync(list[i % list.length].h, false); i++; show(); };
    $('#shuf').onclick = () => { shuffle(list); i = 0; show(); };
    $('#ou').onchange = e => { only = e.target.checked; store.set('hj.onlyUnknown', only); list = only ? chars.filter(c => !known.has(c.h)) : chars.slice(); i = 0; show(); };
    let sx = 0; fc.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true });
    fc.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60) (dx > 0 ? $('#yes') : $('#no')).click(); });
    show();
  };
  return { html, mount };
}
function cards(lv) {
  lv = Math.min(+lv || 0, LV.length - 1);
  const chars = ALL.filter(c => c.lv === lv);
  setNav({ back: { href: '#/', label: '홈' }, title: '급수별 카드' });
  const v = cardDeck(chars);
  render(`<h1 class="large">${LV[lv]} 카드</h1><p class="lead">${LV[lv]}에 새로 나오는 ${chars.length}자 · 오른쪽으로 밀면 알아요</p>
    ${lvPicker(lv, '#/cards/')}${v.html}`, 1);
  v.mount();
}
function study() {
  const cur = todaySet(), chars = [...cur.fresh, ...cur.rev].map(h => BY[h]).filter(Boolean);
  setNav({ back: { href: '#/', label: '홈' }, title: '오늘의 한자' });
  const v = cardDeck(chars);
  render(`<h1 class="large">오늘의 한자</h1><p class="lead">테스트에 나올 ${chars.length}자예요. 다 보면 테스트로!</p>${v.html}
    <a class="btn-primary" href="#/test" style="margin-top:14px">테스트 시작</a>`, 1);
  v.mount();
}

/* ── 목록 ── */
function list(lv) {
  lv = Math.min(+lv || 0, LV.length - 1);
  const known = new Set(store.get('hj.known', [])), S = srs();
  const chars = ALL.filter(c => c.lv === lv);
  setNav({ back: { href: '#/', label: '홈' }, title: '한자 목록' });
  const rowsOf = arr => arr.map(c => `<div class="hrow">
      <span class="hz-s">${c.h}</span><span class="t"><b>${esc(c.hm)}</b><small>${LV[c.lv]} · 부수 ${c.r} · ${c.st}획${S[c.h] && S[c.h].box >= 3 ? ' · 장기 기억' : known.has(c.h) ? ' · 외움' : ''}</small></span>${spk(c.hm.replace(/\//g, ','))}</div>`).join('');
  render(`<h1 class="large">한자 목록</h1>
    <label class="search"><svg viewBox="0 0 16 16"><path d="M11.7 10.3l3.6 3.6-1.4 1.4-3.6-3.6a6.5 6.5 0 1 1 1.4-1.4zM6.5 11a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z"/></svg><input id="q" type="search" placeholder="전체 검색 (예: 학교, 교, 校)"></label>
    ${lvPicker(lv, '#/list/')}
    <p class="lead" id="lc">${LV[lv]} 신출 ${chars.length}자</p>
    <div class="group-list" id="hl">${rowsOf(chars)}</div>`, 1);
  bindSpk();
  $('#q').oninput = e => {
    const q = e.target.value.trim();
    if (!q) { $('#hl').innerHTML = rowsOf(chars); $('#lc').textContent = `${LV[lv]} 신출 ${chars.length}자`; bindSpk(); return; }
    const hit = ALL.filter(c => (c.h + ' ' + c.hm + ' ' + c.r).includes(q));
    $('#hl').innerHTML = rowsOf(hit) || '<div class="empty small"><p>찾는 한자가 없어요</p></div>'; $('#lc').textContent = `전체에서 ${hit.length}자`; bindSpk();
  };
}

/* ── 테스트 ── */
/* 문제 유형: ① 한자 → 훈음  ② 훈음 → 한자 (3문제마다 1번). 오답은 같은 급수 근처에서, 같은 음이 섞이면 더 헷갈리게 */
/* 문제 유형: ① 한자 → 훈음  ② 훈음 → 한자 (3문제마다 1번)
   훈음이 여러 개인 글자(金: 쇠 금 / 성 김)는 매번 그중 하나를 골라 출제
   오답 보기: 모양이 비슷한 글자(같은 부수·비슷한 획수) 1 + 음이 같은 글자 1 + 같은 급수 근처 1 */
const sound = r => r.trim().split(' ').pop();
const lookAlike = (c, x) => x.r === c.r && Math.abs(x.st - c.st) <= 2;
function makeQs(hs) {
  const P = pool();
  return shuffle(hs.map(h => BY[h]).filter(Boolean)).map((c, k) => {
    const rev = k % 3 === 2;
    const ri = Math.floor(Math.random() * c.rd.length), rd = c.rd[ri];
    const cand = P.filter(x => x.h !== c.h && !x.rd.includes(rd));
    const pick = (arr, used) => shuffle(arr.filter(x => !used.includes(x)))[0];
    const used = [];
    const add = x => { if (x) used.push(x); };
    add(pick(cand.filter(x => lookAlike(c, x)), used));
    add(pick(cand.filter(x => x.rd.some(r => sound(r) === sound(rd))), used));
    add(pick(cand.filter(x => lookAlike(c, x)), used));
    while (used.length < 3) add(pick(cand.filter(x => Math.abs(x.lv - c.lv) <= 1), used) || pick(cand, used));
    const others = used.slice(0, 3).map(x => ({ x, t: x.rd[Math.floor(Math.random() * x.rd.length)] }));
    const opts = shuffle([{ x: c, t: rd }, ...others]);
    return { c, rd, rev, opts, ans: opts.findIndex(o => o.x === c) };
  });
}
function testRun(only) {
  const cur = todaySet(), hs = only && only.length ? only : [...cur.fresh, ...cur.rev];
  if (!hs.length) return location.replace('#/');
  const Q = makeQs(hs);
  let i = 0, score = 0; const wrong = [], right = [];
  setNav({ back: { href: '#/', label: '닫기' }, title: only ? '다시 풀기' : '오늘의 테스트', act: '<span id="tprog" class="tprog"></span>' });
  render(`<div class="tline"><i id="tfill"></i></div><div id="tq"></div>`, 2);
  document.body.classList.add('testing');
  const draw = () => {
    if (i >= Q.length) return finish();
    const q = Q[i];
    $('#tprog').textContent = `${i + 1}/${Q.length}`;
    $('#tfill').style.width = `${(i / Q.length) * 100}%`;
    $('#tq').innerHTML = `
      <div class="prompt"><small>${q.rev ? '이 훈음의 한자는?' : '이 한자의 훈음은?'}</small><p class="${q.rev ? 'pmean' : 'pword hz'}">${esc(q.rev ? q.rd : q.c.h)}</p>${!q.rev && q.c.rd.length > 1 ? '<span class="multi">훈음이 여러 개인 한자 · 그중 하나를 고르세요</span>' : ''}</div>
      <div class="choice ${q.rev ? 'hzc' : ''}">${q.opts.map((o, k) => `<button class="ch" data-k="${k}" type="button"><span>${esc(q.rev ? o.x.h : o.t)}</span><i></i></button>`).join('')}</div>
      <div class="sheet" id="sheet"></div>`;
    $('#tq').classList.remove('done');
    document.querySelectorAll('.ch').forEach(b => b.onclick = () => {
      if ($('#tq').classList.contains('done')) return;
      $('#tq').classList.add('done');
      const ok = +b.dataset.k === q.ans;
      document.querySelectorAll('.ch')[q.ans].classList.add('right');
      if (!ok) { b.classList.add('bad'); wrong.push(q.c.h); } else { score++; right.push(q.c.h); }
      if (navigator.vibrate) navigator.vibrate(ok ? 8 : [20, 40, 20]);
      const next = () => { i++; draw(); };
      if (ok) setTimeout(next, 600);
      else {
        const sh = $('#sheet'), c = q.c;
        sh.innerHTML = `<div class="sh-in"><p class="sh-t">정답</p><p class="sh-w"><b class="hz">${c.h}</b> ${esc(q.rd)}${c.rd.length > 1 ? ` <span class="mute">(전체: ${esc(c.hm)})</span>` : ''} ${spk(c.hm.replace(/\//g, ','))}</p><p class="sh-s">${LV[c.lv]} · 부수 ${c.r} · ${c.st}획</p><button class="btn-primary" id="nx" type="button">계속</button></div>`;
        bindSpk(sh);
        requestAnimationFrame(() => sh.classList.add('up'));
        $('#nx').onclick = next;
      }
    });
  };
  const finish = () => {
    document.body.classList.remove('testing');
    const W = store.get('hj.wrong', {});
    wrong.forEach(h => { W[h] = { n: 0, t: Date.now() }; });
    right.forEach(h => { if (W[h]) { W[h].n++; W[h].t = Date.now(); if (W[h].n >= 2) delete W[h]; } });
    store.set('hj.wrong', W);
    srsUpdate(right, wrong);
    const pct = score / Q.length, pass = pct >= PASS;
    if (!only) {
      const log = tLog(), d = cur.date, prev = log[d];
      log[d] = { best: Math.max(score, prev ? prev.best : 0), total: Q.length, tries: (prev ? prev.tries : 0) + 1,
        pass: (prev && prev.pass) || pass, wrong: pass || !prev ? wrong : prev.wrong, lv: LV[target()] };
      store.set('hj.log', log);
    }
    $('#tfill').style.width = '100%'; $('#tprog').textContent = '';
    $('#tq').innerHTML = `
      <div class="result2">
        <div class="r-ring">${rings(180, 22, [{ pct, color: pass ? RC.green : RC.red }])}<div class="r-num"><b>${score}</b><span>/ ${Q.length}</span></div></div>
        <h2>${pass ? (only ? '모두 맞혔어요' : '오늘 목표 달성') : '조금만 더'}</h2>
        <p>${pass ? (only ? '틀린 한자를 다시 정복했어요.' : '캘린더에 완료로 기록했어요.') : `${Math.ceil(Q.length * PASS)}개 이상 맞히면 완료돼요.`}</p>
      </div>
      <div class="group-list summ">
        <div class="srow"><span>정답</span><b style="color:${RC.green}">${score}</b></div>
        <div class="srow"><span>오답</span><b style="color:${RC.red}">${wrong.length}</b></div>
        <div class="srow"><span>연속 학습</span><b>${streak()}일</b></div>
      </div>
      ${wrong.length ? `<div class="sec-h">틀린 한자</div><div class="group-list">${wrong.map(h => `<div class="wrow"><b class="hz">${h}</b><span>${esc(BY[h].hm)}</span></div>`).join('')}</div>
        <button class="btn-primary" id="again" type="button">틀린 한자 다시 풀기</button>` : ''}
      <a class="btn-plain" href="#/cal">캘린더 보기</a>
      <a class="btn-plain" href="#/">완료</a>`;
    const ag = $('#again'); if (ag) ag.onclick = () => testRun(wrong.slice());
  };
  draw();
}
function wrongList() {
  const W = store.get('hj.wrong', {});
  const chars = Object.entries(W).sort((a, b) => b[1].t - a[1].t).map(([h]) => BY[h]).filter(Boolean);
  setNav({ back: { href: '#/', label: '홈' }, title: '틀린 한자' });
  if (!chars.length) { render(`<h1 class="large">틀린 한자</h1><div class="empty small"><p>틀린 한자가 없어요 👏</p></div>`, 1); return; }
  render(`<h1 class="large">틀린 한자</h1><p class="lead">${chars.length}자 · 다음 테스트에 복습으로 나와요</p>
    <a class="btn-primary" href="#/retry" style="margin-bottom:12px">틀린 한자만 테스트</a>
    <div class="group-list">${chars.map(c => `<div class="hrow"><span class="hz-s">${c.h}</span><span class="t"><b>${esc(c.hm)}</b><small>${LV[c.lv]} · 복습 ${W[c.h].n}/2</small></span>${spk(c.hm.replace(/\//g, ','))}</div>`).join('')}</div>`, 1);
  bindSpk();
}

/* ── 캘린더 ── */
function calendar(ym) {
  const log = tLog(), now = new Date();
  let [y, m] = ym ? ym.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const days = new Date(y, m, 0).getDate(), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${m - 1}`, next = m === 12 ? `${y + 1}-1` : `${y}-${m + 1}`;
  const entries = Object.entries(log), mm = String(m).padStart(2, '0');
  const monthPass = entries.filter(([d, v]) => v.pass && d.startsWith(`${y}-${mm}`)).length;
  const avg = entries.length ? Math.round(entries.reduce((a, [, v]) => a + v.best / v.total, 0) / entries.length * 100) : 0;
  let cells = '';
  for (let k = 0; k < lead; k++) cells += '<span></span>';
  for (let d = 1; d <= days; d++) {
    const key = `${y}-${mm}-${String(d).padStart(2, '0')}`, r = log[key], fut = new Date(y, m - 1, d) > now;
    cells += `<button class="cday ${key === dkey() ? 'now' : ''} ${fut ? 'future' : ''} ${r && r.pass ? 'pass' : ''}" data-d="${key}" type="button">
      <span class="cn">${d}</span>${fut ? '<span class="cr"></span>' : rings(36, 5, [{ pct: dayPct(r), color: RC.red }])}</button>`;
  }
  setNav({ back: { href: '#/', label: '홈' }, title: '기록' });
  render(`
    <h1 class="large">기록</h1>
    <div class="trend">
      <div><small>연속</small><b>${streak()}<em>일</em></b></div>
      <div><small>이번 달 완료</small><b>${monthPass}<em>일</em></b></div>
      <div><small>평균 점수</small><b>${avg}<em>%</em></b></div>
    </div>
    <section class="card cal2">
      <div class="cal2-h"><b>${m}월</b><span>${y}</span><div class="cal2-nav"><a href="#/cal/${prev}" aria-label="이전 달">‹</a><a href="#/cal/${next}" aria-label="다음 달">›</a></div></div>
      <div class="cal2-w">${'월화수목금토일'.split('').map(w => `<span>${w}</span>`).join('')}</div>
      <div class="cal2-g">${cells}</div>
      <p class="cal2-note"><i class="lg r"></i>링이 꽉 차면 만점 · 아래 점은 80점 이상 완료한 날</p>
    </section>
    <div id="dd"></div>`, 1);
  document.querySelectorAll('.cday:not(.future)').forEach(b => b.onclick = () => {
    document.querySelectorAll('.cday').forEach(x => x.classList.remove('sel')); b.classList.add('sel');
    const r = log[b.dataset.d], dt = new Date(b.dataset.d + 'T00:00');
    $('#dd').innerHTML = `<section class="card dsum"><p class="eyebrow" style="margin:0 0 6px">${dt.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}</p>
      ${r ? `<div class="ds-top">${rings(64, 9, [{ pct: dayPct(r), color: RC.red }])}<div><b>${r.best}<em>/${r.total}</em></b><span>${r.pass ? '완료' : '미완료'} · ${r.tries}회 응시${r.lv ? ` · 목표 ${r.lv}` : ''}</span></div></div>
        ${r.wrong && r.wrong.length ? `<div class="ds-w">${r.wrong.map(h => `<div class="wrow"><b class="hz">${h}</b><span>${esc(BY[h] ? BY[h].hm : '')}</span></div>`).join('')}</div>` : '<p class="mute">틀린 한자 없음</p>'}`
      : '<p class="mute">테스트 기록이 없어요.</p>'}</section>`;
    $('#dd').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

/* ── 설정 · 백업 ── */
const BK_SKIP = ['hj.backup.last'];
const userKeys = () => { const ks = []; try { for (let k = 0; k < localStorage.length; k++) { const key = localStorage.key(k); if (key.startsWith('hj.') && !BK_SKIP.includes(key)) ks.push(key); } } catch {} return ks; };
async function doBackup(btn) {
  const data = {}; userKeys().forEach(k => data[k] = localStorage.getItem(k));
  const json = JSON.stringify({ app: 'hanja-study', at: Date.now(), data }, null, 1);
  const name = `한자공부-백업-${dkey()}.json`, file = new File([json], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: '한자 공부 백업' });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
    store.set('hj.backup.last', Date.now()); btn.textContent = '저장했어요 ✓';
  } catch { btn.textContent = '백업 파일 저장'; }
}
function settings() {
  const last = store.get('hj.backup.last', 0), pd = perDay();
  setNav({ back: { href: '#/', label: '홈' }, title: '설정' });
  render(`
    <h1 class="large">설정</h1>
    <div class="sec-h">하루에 새로 배울 한자</div>
    <div class="seg" id="pd">${[5, 10, 15, 20].map(v => `<button data-v="${v}" class="${v === pd ? 'on' : ''}" type="button">${v}자</button>`).join('')}</div>
    <p class="foot">복습할 한자는 이와 별도로 최대 ${REV_MAX}자까지 함께 나와요. 바꾸면 내일 세트부터 적용돼요.</p>
    <div class="sec-h">학습 기록 백업</div>
    <section class="card">
      <p style="margin-top:0">진도, 테스트 기록, 외운 한자는 <b>이 휴대폰에만</b> 저장돼요. 파일로 저장해 두면 휴대폰을 바꿔도 되살릴 수 있어요.</p>
      <p class="mute">${last ? `마지막 백업: ${new Date(last).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : '아직 백업한 적이 없어요'}</p>
      <button class="btn-primary" id="bk" type="button">백업 파일 저장</button>
      <label class="btn-plain filebtn">백업 파일로 복원<input type="file" id="rs" accept="application/json,.json" hidden></label>
      <p class="mute" id="rsmsg" style="text-align:center;margin:0"></p>
    </section>
    <p class="foot">한자 자료: 한국어문회 급수별 배정한자 (8급~4급 1,000자)</p>`, 1);
  document.querySelectorAll('#pd button').forEach(b => b.onclick = () => { store.set('hj.perDay', +b.dataset.v); document.querySelectorAll('#pd button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#bk').onclick = e => doBackup(e.currentTarget);
  $('#rs').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const j = JSON.parse(await f.text()); if (j.app !== 'hanja-study' || !j.data) throw 0;
      Object.entries(j.data).forEach(([k, v]) => localStorage.setItem(k, v));
      $('#rsmsg').textContent = `${new Date(j.at).toLocaleDateString('ko-KR')} 백업으로 되돌렸어요 ✓`;
    } catch { $('#rsmsg').textContent = '이 앱의 백업 파일이 아니에요'; }
  };
}

/* ── Router ── */
function route() {
  document.body.classList.remove('testing');
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] === 'target') { store.set('hj.target', Math.min(+p[1] || 0, LV.length - 1)); return location.replace('#/'); }
  if (p[0] === 'test') return testRun();
  if (p[0] === 'retry') return testRun(Object.keys(store.get('hj.wrong', {})));
  if (p[0] === 'study') return study();
  if (p[0] === 'cards') return cards(p[1]);
  if (p[0] === 'list') return list(p[1]);
  if (p[0] === 'wrong') return wrongList();
  if (p[0] === 'cal') return calendar(p[1]);
  if (p[0] === 'settings') return settings();
  home();
}
function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 30); }
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
