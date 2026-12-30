// 학습 페이지의 화면. 학습, 공식, 지도, 시험 화면을 바꿔 가며 보여 준다. 학습 페이지 셋(GameMath, Shader, Game Algorithm)이 함께 쓴다.
// 무엇을 가르치는지는 모른다. 장, 공식, 코드, 이름은 페이지가 start() 에 넘긴다. 색은 themes.css 에 있다.
import { $, $$, fmt, clamp, lp, smooth, reduce, readPal, store, shuffle, pick, tween, stopTween, niceStep, Cv, View } from './engine.js';
import { drawMap } from './map.js';
import { highlight } from './highlight.js';
import { THEMES } from './themes.js';
import { player } from './player.js';
import { names } from './names.js';
import { works } from './work.js';

/**
 * name    페이지 이름. 창 제목에 쓴다
 * key     진도를 저장하는 이름의 앞부분. 테마와 밝기는 모든 페이지가 같이 쓴다
 * views   화면 목록 [[이름, 글자]]. learn, fx, map, exam 가운데 쓰는 것만 적는다
 * CH, GROUPS, EDGES, FX, ESSAY   장, 묶음, 연결, 공식, 서술식 문제
 * titles  import.meta.glob 으로 찾은 titles/*.json
 * code    코드 탭 [{ id, name, lang, file(장 id) }]. file 은 글을 불러오는 함수를 돌려주고, 없으면 undefined.
 *         코드가 아니라 글이면 file 대신 html(장 id) 을 적는다
 * 아래는 쓰는 페이지만 적는다
 * total   앞으로 만들 장까지 더한 수. 진도에 쓴다
 * terms   이름 풀이. 코드와 글 속의 {{이름}} 을 누를 수 있게 된다
 * own     { 장: { 이름: 풀이 } } 같은 이름을 다른 뜻으로 쓰는 장의 풀이. terms 보다 먼저 쓴다
 * math    먼저 볼 장 { 이름: [글자, 주소] }. 장의 math 칸이 고른다. next 칸은 같은 목록에서 이어지는 장을 고른다
 * resume  참이면 새로 고쳐도 하던 단계를 연다
 * words   한국어 용어 풀이. 단계 설명에 처음 나올 때 저절로 누를 수 있게 된다
 * guide   { 장: [[코드 한 줄, 읽는 법] 이나 null] } 단계 설명 아래에 보여 주고, 코드 탭에서 그 줄을 표시한다
 * intro   { lead, how, about: { 묶음: 설명 } } 시작 화면(#start). 있으면 장 번호를 쓰지 않는다. 목록은 큰 제목(GROUPS 의 셋째 칸)과 접는 묶음으로 나누고, 통과한 장 대신 끝까지 본 것을 센다
 * 번호가 없는 장(예제)은 n 을 0 으로, 목록에 쓸 말을 no 에 적는다. 진도에는 세지 않는다. quiz 가 없으면 문제 탭이 나오지 않는다
 * 장에 work 칸이 있으면 계산 과정 아래에 한 줄씩 푸는 풀이가 나온다. 형식은 work.js 에 있다
 * 장에 predict 칸이 있으면 첫 단계 앞에서 먼저 예측하게 한다. { q, o, a, why, to }
 */
export function start({ name, key, views, CH, GROUPS, EDGES = [], FX = [], ESSAY = {}, titles = {}, code = [], total = CH.length, terms = {}, words = {}, own = {}, guide = {}, intro = null, math = {}, resume = false }) {
  store.key = key;
  const root = document.documentElement, B = document.body;
  const mob = () => matchMedia('(max-width: 900px)').matches;

  // ---------- 장 번호, 제목, 기록 ----------
  const byId = Object.fromEntries(CH.map((c, i) => { c.n ??= i + 1; return [c.id, c]; }));
  const num = c => intro ? '' : c.n ? `${c.n}장` : c.no, seen = c => !!(P(c.id).seen || P(c.id).pass);
  const groupOf = c => GROUPS.find(g => g[1].includes(c));
  /** 글 안의 §id 를 "4장"처럼 바꾼다. 장 순서가 바뀌어도 번호가 맞는다. */
  const ref = s => String(s).replace(/§(\w+)/g, (m, id) => byId[id] ? num(byId[id]) : m).replace(/\{\{([^{}]+)\}\}/g, (m, n) => nm.html(n, words[n] ? 'kw' : ''));
  const plain = s => String(s).replace(/<[^>]+>/g, '');
  /** 이름 풀이. "지금 값"은 장의 now(이름), "그림에서 보기"는 장의 look(이름) 이 맡는다. */
  const nm = names({ dict: { ...terms, ...words }, own: n => own[cur?.id]?.[n], now: n => cur?.now?.(n), look: n => cur?.look?.(n), can: () => !!cur?.look });

  const wk = works({ store, ref });

  /** 단계 설명에서 용어를 찾아 누를 수 있게 한다. 긴 용어부터 찾고, 같은 장의 앞 단계에 나온 용어는 다시 표시하지 않는다. */
  const WORD = Object.keys(words).length ? new RegExp(`\\{\\{[^{}]+\\}\\}|<[^>]+>|${Object.keys(words).sort((a, b) => b.length - a.length).join('|')}`, 'g') : null;
  const easy = (ch, i) => {
    if (!WORD) return ch.story[i].t;
    const seen = new Set(ch.story.slice(0, i).flatMap(s => s.t.match(WORD) ?? []));
    return ch.story[i].t.replace(WORD, w => { if (!words[w] || seen.has(w)) return w; seen.add(w); return `{{${w}}}`; });
  };

  const TITLE = {}, titleFiles = Object.fromEntries(Object.entries(titles).map(([p, f]) => [p.split('/').pop().slice(0, -5), f]));
  const loadTitles = async id => { const f = titleFiles[id]; if (f && !TITLE['@' + id]) { Object.assign(TITLE, await f()); TITLE['@' + id] = 1; } };
  /** 리틱체 윤곽선이 있으면 그림으로, 없으면 본문 글꼴로 제목을 쓴다. */
  const rt = t => { const g = TITLE[t]; return g ? `<span class="sr">${t}</span><svg class="rt" viewBox="0 ${-g.hi} ${g.w} ${g.hi - g.lo}" style="height:${((g.hi - g.lo) / 1000).toFixed(3)}em" aria-hidden="true"><path d="${g.d}"/></svg>` : t; };

  const prog = store.get('prog', {});
  const P = id => prog[id] ??= { m: [], pass: false, best: 0 };
  const save = () => { store.set('prog', prog); drawProg(); };
  const passN = () => CH.filter(c => c.n && P(c.id).pass).length;
  const state = c => { const p = P(c.id); return p.pass ? '통과' : p.m.length ? `${p.m.length} / ${c.missions.length}` : ''; };
  const count = list => { const n = list.filter(seen).length; return n ? `${n} / ${list.length}` : list.length; };
  function drawProg() {
    const n = intro ? CH.filter(seen).length : passN(), all = intro ? CH.length : total;
    $('#prog').innerHTML = `<span>${intro ? `${all}개 가운데 ${n}개 봄` : `${n} / ${all}장 통과`}</span><i><u style="width:${n / all * 100}%"></u></i>`;
    if (intro) {
      CH.forEach(c => $(`#rail [data-ch="${c.id}"]`)?.classList.toggle('done', seen(c)));
      GROUPS.forEach(([, list], i) => { const e = $(`#rail [data-fold="${i}"] span`); if (e) e.textContent = count(list); });
    } else CH.forEach(c => { const e = $(`#rail [data-ch="${c.id}"] span`); if (e) e.textContent = state(c); });
  }

  // ---------- 테마 ----------
  function setTheme(t, m, keep = true) {
    if (t) { root.dataset.theme = t; if (keep) store.set('theme', t); }
    if (m) { root.dataset.mode = m; if (keep) store.set('mode', m); }
    readPal(); drawThemes(); redraw();
  }
  const themeHTML = () => THEMES.map(t => `<button data-theme-id="${t.id}" aria-pressed="${root.dataset.theme === t.id}"><i style="background:${t.sw[root.dataset.mode][0]}">${t.sw[root.dataset.mode].slice(1).map(c => `<u style="background:${c}"></u>`).join('')}</i>${t.name}</button>`).join('')
    + `<div class="modes"><button data-mode-id="light" aria-pressed="${root.dataset.mode === 'light'}">밝은 화면</button><button data-mode-id="dark" aria-pressed="${root.dataset.mode === 'dark'}">다크 모드</button></div>`;
  function drawThemes() {
    $$('.themes').forEach(e => { e.innerHTML = themeHTML(); });
    $('#modeb').setAttribute('aria-label', root.dataset.mode === 'dark' ? '밝은 화면으로 바꾸기' : '다크 모드로 바꾸기');
  }
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => { if (!store.get('mode')) setTheme(null, e.matches ? 'light' : 'dark', false); });

  // ---------- 화면 전환 ----------
  let touched = false; // 사용자가 직접 값을 바꿨는지. 설명 애니메이션만으로 직접 해 보기가 끝나지 않게 한다
  let view = '', cur = null, tab = 'ctl', timer = 0, storyEnd = 0, writing = false, lang = store.get('lang', code[0]?.id);
  function setView(v) {
    if (view === v) return;
    leave(); view = v; B.dataset.v = v;
    $$('[data-v-id]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vId === v));
    drawRail();
  }
  function leave() {
    stopTween(); clearTimeout(timer); player.stop(); player.load(null);
    if (cur) { cur.leave?.(); cur = null; }
    if (fx) { clearTimeout(fx.wait); fx = null; }
  }
  const redraw = () => { if (view === 'learn') cur?.up(); else if (view === 'fx') fx?.g.render(); else if (view === 'map') openMap(mapSel, false); };
  const has = v => views.some(([k]) => k === v);
  async function route() {
    sheet(false);
    const h = decodeURIComponent(location.hash.slice(1));
    if (byId[h]) return openChapter(h);
    if (intro && (h === 'start' || !byId[store.get('last', '')])) return openStart();
    if (has('fx') && h.startsWith('fx')) return openFx(h.slice(3));
    if (has('map') && h === 'map') return openMap(null);
    if (has('exam') && h === 'exam') return openExam();
    const last = store.get('last', ''); return openChapter(byId[last] ? last : CH[0].id);
  }
  const go = id => { if (location.hash === '#' + id) route(); else location.hash = id; };
  const sheet = on => { B.toggleAttribute('data-sheet', on); $('#pick').setAttribute('aria-expanded', on); if (on) $('#rail [aria-current]')?.scrollIntoView({ block: 'center' }); };

  function drawRail() {
    const top = views.length < 2 ? '' : `<div class="railtop"><div class="views">${views.map(([k, t]) => `<button data-v-id="${k}" aria-pressed="${view === k}">${t}</button>`).join('')}</div></div>`, end = `<div class="railend"><p class="out">${$$('.tools > a').map(a => a.outerHTML).join('')}</p><div class="themes"></div></div>`; // 휴대폰에는 위쪽 단추가 없어서 목록 끝에 옮겨 놓는다
    if (view === 'fx') {
      $('#rail').innerHTML = top + `<input id="fq" type="search" placeholder="공식 찾기" aria-label="공식 찾기"><p class="none" id="fnone" hidden>찾는 공식이 없습니다.</p>` + CH.map(c => {
        const list = FX.filter(f => f.ch === c.id);
        return `<div class="fg" data-g="${c.id}"><button class="rr" data-fold="${c.id}" aria-expanded="false" aria-controls="fg-${c.id}"><em>${c.n}장</em>${c.short}<span>${list.length}개</span></button><div class="fl" id="fg-${c.id}" hidden>${list.map(f => `<button data-fx="${f.id}">${plain(f.t)}</button>`).join('')}</div></div>`;
      }).join('') + end;
    } else if (intro) {
      $('#rail').innerHTML = top + '<button class="rr all" data-go="start">전체 보기</button>' + GROUPS.map(([g, list, part], i) => `${part === GROUPS[i - 1]?.[2] ? '' : `<h2>${part}</h2>`}<div class="fg" data-g="${i}"><button class="rr" data-fold="${i}" aria-expanded="false" aria-controls="fg-${i}">${g}<span>${count(list)}</span></button><div class="fl" id="fg-${i}" hidden>${list.map(c => `<button data-ch="${c.id}"${seen(c) ? ' class="done"' : ''}>${c.short}${c.quiz ? '<span>문제</span>' : ''}</button>`).join('')}</div></div>`).join('') + end;
    } else {
      $('#rail').innerHTML = top + GROUPS.map(([g, list]) => `<h2>${g}</h2>` + list.map(c => `<button class="rr" data-ch="${c.id}"><em>${num(c)}</em>${c.short}<span>${state(c)}</span></button>`).join('')).join('') + end;
    }
    $$('#rail .themes').forEach(e => { e.innerHTML = themeHTML(); });
  }
  const mark = (attr, id) => $$('#rail button').forEach(b => { if (id && b.dataset[attr] === id) { b.setAttribute('aria-current', 'true'); const r = $('#rail'), y = b.offsetTop - r.scrollTop; if (y < 60 || y > r.clientHeight - 60) r.scrollTop = b.offsetTop - r.clientHeight / 2; } else b.removeAttribute('aria-current'); });

  /** 공식 목록에서 장을 펴고 접는다. only 면 그 장만 남기고 나머지를 접는다. */
  const fold = (id, on, only) => $$('#rail .fg').forEach(g => {
    const me = g.dataset.g === id; if (!me && !only) return;
    const open = me && on; g.querySelector('.rr').setAttribute('aria-expanded', open); g.querySelector('.fl').hidden = !open;
  });
  const isOpen = id => $(`#rail [data-fold="${id}"]`)?.getAttribute('aria-expanded') === 'true';

  // ---------- 오른쪽 칸 ----------
  const TABS = { learn: [['say', '설명', 'm'], ['ctl', '값 조절'], ['code', '코드'], ['more', '더 보기'], ['quiz', '문제']], fx: [['say', '설명', 'm'], ['ctl', '값 넣기'], ['more', '기호와 쓰임'], ['quiz', '연습 문제']] };
  function panel(parts) {
    const T = TABS[view].filter(([k]) => parts[k] != null);
    $('#ptabs').innerHTML = T.map(([k, t, m]) => `<button role="tab" id="t-${k}" aria-controls="p-${k}" data-tab="${k}"${m ? ' class="m"' : ''}>${t}</button>`).join('');
    $('#pbody').innerHTML = T.map(([k]) => `<div role="tabpanel" id="p-${k}" aria-labelledby="t-${k}" class="p-${k}" hidden>${parts[k]}</div>`).join('');
  }
  let pin = '', readAt = 0; // 풀이에서 고른 코드 줄과, 코드를 보고 돌아올 자리
  function setTab(t) {
    if (!$('#p-' + t) || (t === 'say' && !mob())) t = 'ctl';
    tab = t; B.dataset.tab = t;
    $$('#ptabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
    $$('#pbody > div').forEach(e => { e.hidden = e.id !== 'p-' + t; });
    $('#pbody').scrollTop = t === 'ctl' ? readAt : 0; if (t !== 'code') { pin = ''; readAt = 0; }
    if (t === 'code' && cur) drawCode();
    $$('.rd [data-code]').forEach(b => { b.hidden = t === 'code'; });
  }

  // ---------- 학습 ----------
  async function openChapter(id) {
    const ch = byId[id];
    await Promise.all([loadTitles('_'), loadTitles(id)]);
    if (view === 'learn') leave(); else setView('learn');
    touched = false;
    store.set('last', id); document.title = `${ch.title}, ${name}`;
    ch.S ??= typeof ch.state === 'function' ? ch.state() : structuredClone(ch.state); ch.step ??= resume ? clamp(store.get('step', {})[id] ?? 0, 0, ch.story.length - 1) : 0;
    if (intro) { const i = String(GROUPS.indexOf(groupOf(ch))); if (!isOpen(i)) fold(i, true, true); $$('#rail .fg').forEach(g => g.classList.toggle('on', g.dataset.g === i)); }
    mark('ch', id); $('#pick').innerHTML = `${num(ch) && `<em>${num(ch)}</em> `}${ch.short}`;
    $('#ttl').innerHTML = `<em>${intro ? groupOf(ch)[0] : ch.n ? num(ch) : '예제'}</em>${rt(ch.title)}`;
    $('#ops').innerHTML = ch.bar; $('#cvs').innerHTML = ch.viz;
    panel({ say: '', ctl: ((a, b) => intro ? `<p class="lead">${ref(ch.lead)}</p>${b}${a}` : a + b)(`<section><h3>${ch.calcName ?? '계산 과정'}</h3><div class="calc" id="calc"></div></section>${wk.html(ch)}`, `<section id="ctls"><h3>값 조절</h3>${ch.controls}</section><section><h3>직접 해 보기 <span id="mc"></span></h3><ul class="mis" id="mis"></ul></section>`), code: code.some(c => c.file?.(id)) ? '' : null, more: moreHTML(ch), quiz: ch.quiz ? '' : null });
    const src = playSrc(ch);
    ch.up = () => {
      if (cur !== ch) return;
      if (!writing && player.state !== 'idle') { // 재생 중에 값을 바꾼 경우. 움직이던 값을 바꿨으면 멈추고, 다른 값이면 이어 간다
        const c = src.changed();
        if (c || player.state === 'done') { src.restore(c === 'mode'); player.stop(false); } else if (player.state === 'pause') return player.again();
      }
      player.show(!!ch.play(ch.S));
      ch.ui.forEach(f => f());
      wk.ready(); const calc = ref(ch.calc()); $('#ctls').inert = wk.busy;
      $('#calc').innerHTML = wk.busy ? '<p class="note">직접 푸는 동안에는 계산 결과를 가리고 값 조절을 잠가 둡니다.</p>' : calc;
      ch.render ? ch.render() : ch.cv.render();
      nm.refresh(); wk.sync();
      const p = P(id); let hit = false;
      ch.missions.forEach((m, i) => { if (writing && !m.play) return; const on = !!m.c(ch.S); if (on && (touched || writing) && !wk.on && !ch.was?.[i] && !p.m.includes(i)) { p.m.push(i); hit = true; } (ch.was ??= [])[i] = on; });
      if (hit) save();
      $('#mis').innerHTML = ch.missions.map((m, i) => `<li${p.m.includes(i) ? ' class="done"' : ''}>${ref(m.t)}${p.m.includes(i) ? '<span class="sr">, 완료</span>' : ''}</li>`).join('');
      $('#mc').textContent = `${p.m.length} / ${ch.missions.length}`;
      $('#tip').textContent = typeof ch.tip === 'function' ? ch.tip(ch.S) : ch.tip;
    };
    const first = !ch.S0; ch.S0 ??= structuredClone(ch.S);
    ch.run = () => { player.stop(); ch.up(); player.start(); };
    ch.hand = () => { stopTween(); clearTimeout(timer); storyEnd = 0; touched = true; player.hold(); }; // 그림을 눌러 값을 바꿀 때 장이 부른다
    ch.halt = () => { stopTween(); clearTimeout(timer); storyEnd = 0; player.stop(); }; // 직접 풀기가 문제의 값을 넣기 전에 움직이던 그림을 멈춘다
    ch.resync = () => { if (cur === ch) wk.sync(); }; // 보는 방향만 바뀌어도 풀이가 읽는 화면의 색은 달라질 수 있다
    ch.openWork = k => { if (tab !== 'ctl' && tab !== 'code') setTab('ctl'); wk.open(k); }; // 그림을 눌러 풀이를 열 때 장이 부른다
    cur = ch; ch.init(ch); wk.mount(ch); player.load(src);
    ch.ask = !!ch.predict && !ch.step && P(id).pre === undefined;
    if (ch.ask || ch.step) home(ch); else if (first) { applySt(ch, ch.story[0].to); if (!ch.quiz) applySt(ch, ch.story[0].then); } // 예제는 움직임이 끝난 뒤의 그림부터 보여 준다
    if (ch.quiz) quiz($('#p-quiz'), {
      need: 4, score: n => `${n} / 5`, rule: '5문제 가운데 4문제 이상 맞히면 통과입니다',
      make: () => { const q = shuffle(ch.quiz).map(g => g()), n = q.filter(x => !x.o).slice(0, 2), e = shuffle(essays(ch)).slice(0, 2); return [...q.filter(x => x.o).slice(0, 5 - n.length - e.length), ...n, ...e]; },
      end: (n, pass) => { const p = P(id); p.best = Math.max(p.best, n); if (pass) p.pass = true; save(); },
      after: () => { const nx = CH[CH.indexOf(ch) + 1]; return nx ? `<button class="btn pri" data-go="${nx.id}">${num(nx)} ${nx.short}</button>` : has('exam') ? '<button class="btn pri" data-go="exam">시험 보기</button>' : ''; },
    });
    setTab(mob() ? 'say' : tab === 'quiz' || tab === 'say' ? 'ctl' : tab); say(); ch.up();
    if (wk.resume()) setTab('ctl');
  }
  /** 장의 그래프를 재생한다. 넣은 값을 기억해 두고, 그 값에 닿을 때까지 움직인 다음 되돌려 놓는다. */
  function playSrc(ch) {
    const S = ch.S, def = () => ch.play(S), who = () => S.mode ?? S.op ?? S.fn; let keep = {}, put = {}, id = '';
    return {
      ms: () => def()?.ms ?? 1000,
      begin() {
        if (performance.now() < storyEnd) { stopTween(); clearTimeout(timer); storyEnd = 0; Object.assign(S, settle(ch, ch.step)); applySt(ch, ch.story[ch.step].then); } // 설명의 움직임이 덜 끝났으면 마저 끝낸다
        keep = Object.fromEntries(Object.keys(def()?.at(0, S) ?? {}).map(k => [k, S[k]])); put = {}; id = who();
      },
      frame(u) { const d = def(); if (!d) return; Object.assign(S, put = d.at(d.lin ? u : smooth(u), keep)); writing = true; ch.up(); writing = false; },
      changed: () => who() !== id ? 'mode' : Object.keys(put).some(k => S[k] !== put[k] && S[k] !== keep[k]) ? 'key' : '',
      hold() { Object.assign(S, keep); },
      restore(all = true) { for (const k in put) if (all || S[k] === put[k]) S[k] = keep[k]; put = {}; },
    };
  }
  const applySt = (ch, st = {}) => { for (const k in st) if (k in ch.S) ch.S[k] = st[k]; ch.apply?.(ch.S, st); };
  /** 배열과 객체를 새로 만들지 않고 안의 값만 되돌린다. 그래프의 손잡이가 같은 객체를 계속 쓰기 때문이다. */
  const reset = (o, from) => { for (const k in from) { const v = from[k]; if (v && typeof v === 'object' && o[k] && o[k] !== v) { if (Array.isArray(v)) o[k].length = v.length; reset(o[k], v); } else o[k] = v && typeof v === 'object' ? structuredClone(v) : v; } };
  const nums = S => Object.fromEntries(Object.getOwnPropertyNames(S).filter(k => typeof S[k] === 'number').map(k => [k, S[k]]));
  /** 처음 상태에 i 단계까지의 변화를 차례로 적용한다. 어느 단계로 건너뛰어도 글과 화면이 맞는다. 움직일 숫자의 목표를 돌려준다. */
  function settle(ch, i) {
    const from = nums(ch.S); reset(ch.S, ch.S0);
    for (const s of ch.story.slice(0, i)) { applySt(ch, s.to); applySt(ch, s.then); }
    applySt(ch, ch.story[i].to);
    return back(ch, from);
  }
  /** 지금 단계를 처음 열었을 때의 값으로 바로 되돌린다. 움직임이 끝난 뒤의 값이다. */
  function home(ch) {
    if (ch.ask) { reset(ch.S, ch.S0); applySt(ch, ch.predict.to); } else { Object.assign(ch.S, settle(ch, ch.step)); applySt(ch, ch.story[ch.step].then); }
  }
  function back(ch, from) { const to = {}; for (const [k, v] of Object.entries(nums(ch.S))) if (k in from && from[k] !== v) { to[k] = v; ch.S[k] = from[k]; } return to; }
  /** 문제가 없는 장에서 마지막 단계 다음에 여는 장. 끝이면 처음 예제로 돌아간다. */
  const after = ch => CH[CH.indexOf(ch) + 1] ?? CH.find(c => !c.quiz);
  function goStep(i) {
    const ch = cur; if (!ch) return;
    if (i >= ch.story.length) { if (ch.quiz) setTab('quiz'); else go(after(ch).id); return; }
    if (ch.ask === true) { P(ch.id).pre = -1; save(); } // 건너뛴 예측은 다시 묻지 않는다
    wk.stop(); ch.step = clamp(i, 0, ch.story.length - 1); ch.ask = false; say(); if (mob()) setTab('say');
    if (resume) store.set('step', { ...store.get('step', {}), [ch.id]: ch.step });
    player.stop(); stopTween(); clearTimeout(timer); touched = false; storyEnd = performance.now() + (ch.story[ch.step].then ? 800 + (ch.story[ch.step].ms ?? 1600) : 500);
    const s = ch.story[ch.step], a = settle(ch, ch.step);
    tween(ch.S, a, Object.keys(a).length ? 500 : 0, ch.up);
    if (s.then) timer = setTimeout(() => {
      stopTween(); Object.assign(ch.S, a); // 앞의 움직임이 덜 끝났으면 마저 끝낸다
      const from = nums(ch.S), direct = Object.values(s.then).every(v => typeof v === 'number');
      applySt(ch, s.then); const all = back(ch, from);
      if (direct) for (const k in s.then) ch.S[k] = from[k] ?? ch.S[k];
      tween(ch.S, direct ? s.then : all, s.ms ?? 1600, ch.up);
    }, reduce.matches ? 0 : 750);
  }
  /** 첫 단계 앞의 예측 칸. 점수는 매기지 않고, 고르면 그림을 움직여 결과를 보여 준다. */
  function guess() {
    const ch = cur, { q, o, a, why } = ch.predict, k = ch.ask === true ? -1 : P(ch.id).pre;
    const body = `<h2>${rt('먼저 예측하기')}</h2><p class="pq">${ref(q)}</p><div class="opt two">${o.map((t, i) => `<button data-guess="${i}"${k < 0 ? '' : ' disabled'}${i === k ? ' class="sel"' : ''}>${ref(t)}${i === k ? '<span>내 예측</span>' : ''}</button>`).join('')}</div>
      <div aria-live="polite">${k < 0 ? '' : `<p class="res"><b>결과: ${ref(o[a])}</b></p><p class="res">${ref(why)}</p>`}</div>`;
    $('#say').innerHTML = `<div class="txt pre">${body}</div><div class="go">${k < 0 ? '<button class="btn" data-st="0">건너뛰기</button>' : '<button class="btn pri" data-st="0">다음</button>'}</div>`;
    $('#p-say').innerHTML = `<div class="pre">${body}</div>`;
  }
  function say() {
    if (cur.ask) return guess();
    pin = '';
    const ch = cur, i = ch.step, s = ch.story[i], n = ch.story.length, body = `<h2>${rt(s.h)}</h2><p>${ref(easy(ch, i))}</p>`, g = guide[ch.id];
    if (intro && i === n - 1 && !P(ch.id).seen) { P(ch.id).seen = 1; save(); }
    const row = g && (g[i] ? `<div class="rd"><div class="rt1"><code>${highlight(g[i][0], code[0].lang, nm)}</code>${'<button class="btn" data-code' + (tab === 'code' ? ' hidden' : '') + '>코드에서 보기</button>'}</div><p>${ref(g[i][1])}</p></div>` : '<div class="rd none" aria-hidden="true"><div class="rt1"><code>&nbsp;</code></div><p>&nbsp;</p></div>');
    $('#say').innerHTML = `<div class="bar">${ch.story.map((x, k) => `<button data-st="${k}" class="${k <= i ? 'on' : ''}" aria-label="${k + 1}단계 ${x.h}"${k === i ? ' aria-current="step"' : ''}></button>`).join('')}</div>
      <div class="txt">${body}${row ?? ''}</div>
      <div class="go"><b class="cnt">${i + 1} / ${n}</b>${s.then || s.to ? '<button class="btn re" data-st="' + i + '">다시 보기</button>' : ''}<button class="btn" data-mv="-1"${i ? '' : ' disabled'}>이전</button><button class="btn pri" data-mv="1">${i < n - 1 ? '다음' : ch.quiz ? '문제 풀기' : after(ch).short}</button></div>`;
    $('#p-say').innerHTML = (intro && !i ? `<p class="note">${ref(ch.lead)}</p>` : '') + body + (row ?? '');
    if (tab === 'code') markLine();
  }
  function moreHTML(ch) {
    const inn = EDGES.filter(e => e[1] === ch.id && byId[e[0]]), out = EDGES.filter(e => e[0] === ch.id && byId[e[1]]), fs = FX.filter(f => f.ch === ch.id);
    const link = (id, t) => `<button class="lk" data-go="${id}"><b>${byId[id].n}장 ${byId[id].short}</b><span>${ref(t)}</span></button>`;
    return `<p class="lead">${ref(ch.lead)}</p>
      ${ch.why.map(([h, p]) => `<section><h3>${ref(h)}</h3><p>${ref(p)}</p></section>`).join('')}
      <section><h3>게임에서 쓰는 곳</h3><dl class="use">${ch.uses.map(([t, d]) => `<div><dt>${ref(t)}</dt><dd${/[가-힣]{2,}.*(니다|습니다)$/.test(d) || !/[=(*/+→]|::/.test(d) ? ' class="txt"' : ''}>${ref(d)}</dd></div>`).join('')}</dl></section>
      <section><h3>자주 틀리는 곳</h3><ul class="err">${ch.mistakes.map(m => `<li>${ref(m)}</li>`).join('')}</ul></section>
      ${fs.length ? `<section><h3>이 장의 공식</h3><div class="lks">${fs.map(f => `<button class="lk" data-go="fx-${f.id}"><b>${plain(f.t)}</b></button>`).join('')}</div></section>` : ''}
      ${ch.math ? `<section><h3>먼저 볼 장</h3><div class="lks">${ch.math.map(k => `<a class="lk" href="${math[k][1]}"><b>${math[k][0]}</b></a>`).join('')}</div></section>` : ''}${ch.next ? `<section><h3>이어지는 내용</h3><div class="lks">${ch.next.map(k => `<a class="lk" href="${math[k][1]}"><b>${math[k][0]}</b></a>`).join('')}</div></section>` : ''}
      ${inn.length ? `<section><h3>먼저 볼 장</h3><div class="lks">${inn.map(e => link(e[0], e[2])).join('')}</div></section>` : ''}
      ${out.length ? `<section><h3>이어지는 장</h3><div class="lks">${out.map(e => link(e[1], e[2])).join('')}</div></section>` : ''}`;
  }

  // ---------- 코드 ----------
  async function drawCode() {
    const id = cur.id, el = $('#p-code'), have = code.filter(c => c.html ? c.html(id) : c.file(id)), t = have.find(c => c.id === lang) ?? have[0];
    const seg = `<div class="seg">${have.map(c => `<button data-lang="${c.id}" aria-pressed="${c === t}">${c.name}</button>`).join('')}</div>`;
    if (t.html) { el.innerHTML = `<div class="cbar">${seg}</div><div class="doc">${t.html(id)}</div>`; return; }
    const src = (await t.file(id)?.())?.replace(/\r/g, '').trimEnd() ?? '';
    if (cur?.id !== id || !el.isConnected) return;
    el.innerHTML = `<div class="cbar">${seg}<button class="btn" id="copy">복사</button></div><pre tabindex="0"><code>${highlight(ref(src), t.lang, t.names && nm)}</code></pre>`;
    if (intro && t.names) foldHead(el);
    markLine();
    $('#copy').addEventListener('click', async e => { try { await navigator.clipboard.writeText(ref(src)); } catch { return; } e.target.textContent = '복사했습니다'; setTimeout(() => { e.target.textContent = '복사'; }, 1500); });
  }

  /** 함수가 나오기 전의 줄은 접어 둔다. 어느 셰이더나 비슷해서 처음에는 함수부터 읽는다. */
  function foldHead(el) {
    const ln = [...el.querySelectorAll('.ln')]; let k = ln.findIndex(x => /^(float\d?|VSOutput) \w+\(/.test(x.textContent));
    while (k > 0 && ln[k - 1].textContent.startsWith('//')) k--;
    if (k < 8) return;
    const box = document.createElement('span'), b = document.createElement('button');
    box.className = 'head'; box.hidden = true; b.className = 'fold'; b.type = 'button'; b.setAttribute('aria-expanded', 'false'); b.textContent = `값을 받는 자리 ${k}줄 펴기`;
    ln[0].before(b, box); box.append(...ln.slice(0, k));
    b.addEventListener('click', () => { box.hidden = !box.hidden; b.setAttribute('aria-expanded', !box.hidden); b.textContent = `값을 받는 자리 ${k}줄 ${box.hidden ? '펴기' : '접기'}`; });
  }
  /** 지금 단계의 코드 줄을 코드 탭에서 표시한다. 접힌 곳에 있으면 편다. */
  function markLine() {
    const g = pin ? [pin] : cur && !cur.ask && guide[cur.id]?.[cur.step], clean = s => s.replace(/\s+/g, ' ').trim();
    $$('#p-code .ln').forEach(e => {
      const on = !!g && clean(e.textContent).startsWith(clean(g[0])); e.classList.toggle('now', on); if (!on) return;
      if (e.closest('.head')?.hidden) $('#p-code .fold').click();
      const p = $('#pbody'), y = e.getBoundingClientRect().top - p.getBoundingClientRect().top; if (y < 60 || y > p.clientHeight - 60) p.scrollTop += y - p.clientHeight / 2;
    });
  }

  // ---------- 시작 ----------
  async function openStart() {
    await loadTitles('_'); setView('start'); $$('#rail .fg').forEach(g => g.classList.remove('on')); mark('ch', null); mark('go', 'start'); document.title = name; $('#pick').textContent = '전체 보기'; $('#ptabs').innerHTML = ''; $('#pbody').innerHTML = '';
    const last = byId[store.get('last', '')];
    $('#startv').innerHTML = `<h1>${rt(name)}</h1><p class="lead">${intro.lead}</p>
      <div class="btns"><button class="btn pri" data-go="${(last ?? CH[0]).id}">${last ? `이어서 보기: ${last.short}` : '처음부터 보기'}</button>${last ? `<button class="btn" data-go="${CH[0].id}">처음부터 보기</button>` : ''}</div>
      <ul class="how">${intro.how.map(([h, t]) => `<li><b>${h}</b>${t}</li>`).join('')}</ul>
      ${[...new Set(GROUPS.map(g => g[2]))].map(part => `<h2 class="pt">${part}</h2><ol class="sets">${GROUPS.filter(g => g[2] === part).map(([g, list]) => { const n = list.filter(seen).length; return `<li><h3>${g}<span>${n ? `${list.length}개 가운데 ${n}개 봄` : `${list.length}개`}</span></h3><p>${intro.about[g] ?? ''}</p><div class="its">${list.map(c => `<button data-go="${c.id}"${seen(c) ? ' class="done"' : ''}>${c.short}${seen(c) ? '<span class="sr">, 다 봄</span>' : ''}</button>`).join('')}</div></li>`; }).join('')}</ol>`).join('')}`;
    $('#startv').scrollTop = 0;
  }

  // ---------- 문제 (장 문제와 시험이 함께 쓴다) ----------
  /** 문제를 차례로 낸다. 객관식 {o, a}, 주관식 {n, tol}, 서술식 {k, a}. res 에는 맞은 비율(0~1)을 넣는다. */
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const codeBox = c => c ? `<pre class="mcode"><code>${highlight(c)}</code></pre>` : '';
  const essays = c => (ESSAY[c.id] ?? []).map(q => ({ ...q, ess: true }));
  function quiz(el, { need, make, end, after, score, rule }) {
    let qs, i, res, mine;
    const start = () => { qs = make().map(q => { if (!q.o) return q; const o = shuffle(q.o.map((t, k) => [t, k])); return { ...q, o: o.map(x => x[0]), a: o.findIndex(x => x[1] === q.a) }; }); i = 0; res = []; mine = []; draw(); };
    const dots = () => `<div class="qdots" aria-hidden="true">${qs.map((_, k) => `<i class="${res[k] === undefined ? k === i ? 'now' : '' : res[k] === 1 ? 'y' : res[k] ? 'h' : 'n'}"></i>`).join('')}</div>`;
    const redots = () => { el.querySelector('.qdots').outerHTML = dots(); };
    const draw = () => {
      if (i >= qs.length) return fin();
      const q = qs[i];
      el.innerHTML = `${dots()}<p class="qn">${i + 1} / ${qs.length}<span>${q.ess ? '서술식' : q.o ? '객관식' : '주관식'}</span>${q.ch ? `<span>${q.ch}</span>` : ''}</p><p class="qt">${ref(q.q)}</p>
        ${q.o ? `<div class="opt">${q.o.map((t, k) => `<button data-o="${k}">${ref(t)}</button>`).join('')}</div>`
          : q.ess ? `<form class="ess"><textarea rows="6" aria-label="답안"></textarea><div class="btns"><button class="btn pri" disabled>${q.a ? '모범 답안' : '채점 기준'}과 비교하기</button><button class="btn" type="button" data-pass>모르겠습니다</button></div></form>`
            : `<form class="ans"><input type="number" step="any" inputmode="decimal" aria-label="답"><button class="btn pri">확인</button></form>`}<div class="why" aria-live="polite"></div>`;
      el.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => answer(+b.dataset.o === q.a, +b.dataset.o)));
      const f = el.querySelector('form'), t = f?.querySelector('textarea');
      t?.addEventListener('input', () => { f.querySelector('.pri').disabled = !t.value.trim(); });
      f?.querySelector('[data-pass]')?.addEventListener('click', () => compare(false));
      f?.addEventListener('submit', e => { e.preventDefault(); if (t) return t.value.trim() ? compare(true) : null; const v = parseFloat(e.target[0].value); if (isFinite(v)) { mine[i] = v; answer(Math.abs(v - q.n) <= Math.max(q.tol, 1e-9)); } });
    };
    const next = () => {
      const w = el.querySelector('.why'); w.insertAdjacentHTML('beforeend', `<button class="btn pri" data-next>${i < qs.length - 1 ? '다음 문제' : '결과 보기'}</button>`);
      const nx = w.querySelector('[data-next]'); nx.addEventListener('click', () => { i++; draw(); el.closest('.examv, .pbody')?.scrollTo({ top: 0 }); }); return nx;
    };
    const answer = (ok, k) => {
      const q = qs[i]; res[i] = ok ? 1 : 0;
      el.querySelectorAll('[data-o]').forEach(b => { b.disabled = true; if (+b.dataset.o === q.a) b.classList.add('y'); else if (+b.dataset.o === k) b.classList.add('n'); });
      el.querySelectorAll('form input, form button').forEach(b => { b.disabled = true; });
      redots();
      el.querySelector('.why').innerHTML = `<p><b class="${ok ? 'ok' : 'bad'}">${ok ? '맞았습니다' : '틀렸습니다'}</b>${ok || q.o ? '' : `, 정답 ${fmt(q.n, 3)}`}</p><p>${ref(q.why)}</p>`;
      next().focus({ preventScroll: true }); el.querySelector('.why').scrollIntoView({ block: 'nearest' });
    };
    /** 서술식. 모범 답안을 보여 주고 채점 기준에 직접 표시하게 한다. */
    const compare = wrote => {
      const q = qs[i], t = el.querySelector('textarea'); mine[i] = t.value.trim(); res[i] = 0; t.readOnly = true; el.querySelector('.ess .btns').remove(); redots();
      const w = el.querySelector('.why');
      w.innerHTML = `${q.a ? `<h3>모범 답안</h3><p>${ref(q.a)}</p>${q.pic ?? ''}${codeBox(q.code)}` : ''}${wrote || !q.a ? `<h3>채점 기준</h3><p class="none">내 답에 들어 있는 항목에 표시하면 그만큼 점수가 됩니다.</p><div class="crit">${q.k.map(x => `<label class="check"><input type="checkbox"><span>${ref(x)}</span></label>`).join('')}</div>` : ''}`;
      const box = [...w.querySelectorAll('.crit input')];
      box.forEach(b => b.addEventListener('change', () => { res[i] = box.filter(x => x.checked).length / box.length; redots(); }));
      next(); w.scrollIntoView({ block: 'nearest' });
    };
    const fin = () => {
      const sum = Math.round(res.reduce((a, b) => a + b, 0) * 10) / 10, pass = sum >= need, wrong = qs.map((q, k) => [q, k]).filter(([, k]) => res[k] < 1); end(sum, pass);
      const right = q => q.ess ? ref(q.a ?? q.k.join(', ')) : `정답 ${q.o ? ref(q.o[q.a]) : fmt(q.n, 3)}. ${ref(q.why)}`;
      el.innerHTML = `${dots()}<p class="score">${score(sum)}</p><p><b class="${pass ? 'ok' : 'bad'}">${pass ? '통과했습니다' : rule}</b></p>
        ${wrong.length ? `<h3>다시 볼 문제</h3><ul class="err">${wrong.map(([q, k]) => `<li><b>${ref(q.q)}</b>${mine[k] || mine[k] === 0 ? `<br><span class="mine">내 답: ${esc(mine[k])}</span>` : ''}<br>${right(q)}</li>`).join('')}</ul>` : ''}
        <div class="btns"><button class="btn" data-again>다시 풀기</button>${pass && after ? after() : ''}</div>`;
      el.querySelector('[data-again]').addEventListener('click', start);
    };
    start();
  }

  // ---------- 공식 ----------
  let fx = null;
  const fxDone = store.get('fx', {});
  const run = (f, v) => { try { return f.run(v); } catch { return { err: '이 값으로는 계산할 수 없습니다.' }; } };
  const lines = r => r.err ? `<div class="bad">${r.err}</div>` : r.s.map(x => `<div>${x}</div>`).join('');
  async function openFx(id) {
    await loadTitles('_');
    const f = FX.find(x => x.id === id) ?? FX.find(x => x.id === store.get('lastfx', '')) ?? FX[0], z = f.viz, i = FX.indexOf(f);
    if (view === 'fx') leave(); else setView('fx');
    store.set('lastfx', f.id); if (!isOpen(f.ch)) fold(f.ch, true, true); $$('#rail .fg').forEach(g => g.classList.toggle('on', g.dataset.g === f.ch)); mark('fx', f.id); document.title = `${plain(f.t)}, ${name}`;
    $('#pick').textContent = `${byId[f.ch].n}장 ${plain(f.t)}`; $('#ttl').innerHTML = `<em>공식</em>${byId[f.ch].n}장 ${byId[f.ch].short}`; $('#ops').innerHTML = ''; $('#cvs').innerHTML = '<canvas id="cvx"></canvas>'; $('#tip').textContent = z.hint;
    const body = `<h2>${f.t}</h2><p class="bigf">${f.f.split(/,\s+/).map((x, k, a) => `<span>${x}${k < a.length - 1 ? ',' : ''}</span>`).join(' ')}</p>`;
    panel({
      say: body,
      ctl: `<section><h3>값 넣기</h3><div class="in">${f.inp.map(([k, l, d]) => `<label><span>${l}</span><input type="number" step="any" data-in="${k}" value="${d}"></label>`).join('')}</div></section><section><h3>계산 과정</h3><div class="calc" id="fxcalc" aria-live="polite"></div></section>`,
      more: `<section><h3>기호</h3><dl class="use sym">${f.sym.map(([k, t]) => `<div><dt>${k}</dt><dd class="txt">${ref(t)}</dd></div>`).join('')}</dl></section><section><h3>쓰이는 곳</h3><p>${ref(f.use)}</p></section>`,
      quiz: '',
    });
    $('#say').innerHTML = `<div class="txt">${body}</div><div class="go"><button class="btn" data-go="${f.ch}">${byId[f.ch].n}장에서 배우기</button><button class="btn" data-go="fx-${FX[i - 1]?.id}"${i ? '' : ' disabled'}>이전</button><button class="btn pri" data-go="fx-${FX[i + 1]?.id}"${i < FX.length - 1 ? '' : ' disabled'}>다음</button></div>`;
    fx = { f, v: Object.fromEntries(f.inp.map(([k, , d]) => [k, d])), o: [], u: 1, now: null, b: null, box: null, wait: 0 };
    const me = fx, V = new View(null, (w, h) => [0, 0, w, h], [-5, 5, -5, 5], z.eq !== false);
    const vals = r => r.err ? [] : r.o.map(x => x[1]), sec = () => { const t = z.sec?.(me.v, me.o); return t > 0 && isFinite(t) ? t : 0; };
    /** 진행률 u 에서 그릴 값과 결과. 입력칸과 계산 과정은 넣은 값 그대로 둔다. */
    const at = u => {
      if (z.sec || u >= 1) return { v: me.v, o: me.o, T: u * sec() };
      const from = z.from?.(me.v) ?? {}, v = { ...me.v, ...(z.at ? z.at(u, me.v) : Object.fromEntries(Object.entries(from).map(([k, x]) => [k, lp(x, me.v[k], smooth(u))]))) };
      return { v, o: vals(run(f, v)), T: 0 };
    };
    /** 재생하는 동안 보이는 범위가 바뀌지 않게, 처음부터 끝까지의 범위를 합친다. */
    const bounds = () => {
      const all = (z.sec ? [1] : [0, .2, .4, .6, .8, 1]).map(u => { try { const n = at(u); return z.b(n.v, n.o); } catch { return null; } }).filter(b => b?.every(isFinite) && b[1] - b[0] > 1e-9 && b[3] - b[2] > 1e-9);
      return all.length ? [Math.min(...all.map(b => b[0])), Math.max(...all.map(b => b[1])), Math.min(...all.map(b => b[2])), Math.max(...all.map(b => b[3]))] : null;
    };
    me.g = new Cv($('#cvx'), () => {
      const n = me.now = at(me.u); if (!me.g.drag || !me.b) me.b = (me.box ??= bounds()) ?? me.b ?? [-5, 5, -5, 5];
      V.fit(me.b); V.clip(() => { V.grid({ labels: z.labels !== false, xl: z.xl ?? 'x', yl: z.yl ?? 'y' }); try { z.draw(V, n.v, n.o, n.T); } catch (e) { console.warn('공식 그래프 오류:', plain(f.t), e); } });
    });
    V.cv = me.g;
    const auto = () => { clearTimeout(me.wait); if (z.sec && !reduce.matches) me.wait = setTimeout(() => { if (fx !== me) return; if (me.g.drag) auto(); else if (player.state !== 'run' && !$('#play').hidden) player.start(); }, 500); };
    const ins = $$('#p-ctl [data-in]');
    const live = () => {
      for (const e of ins) { const n = parseFloat(e.value); if (!isFinite(n)) { $('#fxcalc').innerHTML = '<div class="bad">모든 칸에 숫자를 넣어 주세요.</div>'; return; } me.v[e.dataset.in] = n; }
      const r = run(f, me.v); me.o = vals(r); me.box = null; $('#fxcalc').innerHTML = lines(r);
      const can = !r.err && (!z.sec || sec() > 0); // 계산할 수 없는 값이면 재생할 것이 없다
      if (!can || player.state === 'done') player.stop();
      player.show(can); me.g.render(); if (can) auto();
    };
    me.load = v => { player.stop(); ins.forEach(e => { e.value = +(+v[e.dataset.in]).toFixed(6); }); live(); };
    me.g.handles = (z.drag ?? []).map(d => ({
      v: V, get snap() { return me.b ? niceStep((me.b[1] - me.b[0]) / 50) : 0; },
      get: () => { try { const { v, o, T } = me.now, p = d.at(v, o, T); return p && p.every(isFinite) ? p : null; } catch { return null; } },
      set: (x, y) => { let c; try { c = d.set(x, y, me.v); } catch { return; } for (const [k, n] of Object.entries(c)) { const e = ins.find(e => e.dataset.in === k); if (e && isFinite(n)) e.value = +n.toFixed(4); } live(); },
    }));
    $('#cvx').addEventListener('pointerdown', () => { if (me.g.drag) { clearTimeout(me.wait); player.stop(); } }); // 점을 잡으면 멈추고 넣은 값으로 돌아간다
    $('#cvx').addEventListener('pointerup', () => me.g.render());
    player.load({ ms: () => z.sec ? clamp(sec(), .3, 10) * 1000 : 2000, begin() { clearTimeout(me.wait); }, frame(u) { me.u = u; me.g.render(); }, restore() { me.u = 1; me.g.render(); } });
    ins.forEach(e => e.addEventListener('input', live)); live();
    fxQuiz(f); setTab(mob() ? 'say' : ['ctl', 'more', 'quiz'].includes(tab) ? tab : 'ctl');
  }
  function fxQuiz(f) {
    const el = $('#p-quiz'); let v, r, k = 0;
    do { v = f.gen(); r = run(f, v); } while ((r.err || !r.o.every(o => isFinite(o[1]))) && ++k < 60);
    const [name, ans] = r.o[f.ask || 0];
    el.innerHTML = `<p class="qn">맞힌 문제 ${fxDone[f.id] ?? 0}개</p><dl class="given">${f.inp.map(([k2, l]) => `<div><dt>${l}</dt><dd>${fmt(v[k2], 4)}</dd></div>`).join('')}</dl><p class="qt">${name}의 값은?</p>
      <form class="ans"><input type="number" step="any" inputmode="decimal" aria-label="답"><button class="btn pri">확인</button></form><p class="none">소수 둘째 자리까지 적습니다.</p><div class="why" aria-live="polite"></div>`;
    el.querySelector('form').addEventListener('submit', e => {
      e.preventDefault(); const a = parseFloat(e.target[0].value); if (!isFinite(a)) return;
      const ok = Math.abs(a - ans) <= Math.max(.01, Math.abs(ans) * .005);
      if (ok) { fxDone[f.id] = (fxDone[f.id] ?? 0) + 1; store.set('fx', fxDone); el.querySelector('.qn').textContent = `맞힌 문제 ${fxDone[f.id]}개`; }
      e.target.querySelectorAll('input, button').forEach(b => { b.disabled = true; });
      el.querySelector('.why').innerHTML = `<p><b class="${ok ? 'ok' : 'bad'}">${ok ? '맞았습니다' : '틀렸습니다'}</b>, 정답 ${fmt(ans, 3)}</p><div class="calc">${lines(r)}</div><div class="btns"><button class="btn" data-load>그래프로 보기</button><button class="btn pri" data-new>다음 문제</button></div>`;
      el.querySelector('[data-load]').addEventListener('click', () => { fx.load(v); if (mob()) setTab('ctl'); });
      el.querySelector('[data-new]').addEventListener('click', () => fxQuiz(f));
    });
  }

  // ---------- 지도 ----------
  let mapSel = null;
  async function openMap(sel, title = true) {
    await loadTitles('_'); setView('map'); mapSel = sel; mark('ch', sel);
    if (title) { document.title = `지도, ${name}`; $('#pick').textContent = '지도'; }
    drawMap($('#mapsvg'), { CH, GROUPS, EDGES, byId, sel, state, pick: id => openMap(mapSel === id ? null : id, false), open: go });
    // 지도가 칸보다 크면(휴대폰) 고른 장이 보이게 옮긴다. 처음 열 때는 1장을 가운데에 둔다.
    const v = $('.mapv'), n = (sel || title) && $(`#mapsvg [data-id="${sel ?? CH[0].id}"]`);
    if (n && v.scrollWidth > v.clientWidth) {
      const a = n.getBoundingClientRect(), b = v.getBoundingClientRect();
      if (title || a.left < b.left || a.right > b.right || a.top < b.top || a.bottom > b.bottom) v.scrollBy({ left: (a.left + a.right - b.left - b.right) / 2, top: (a.top + a.bottom - b.top - b.bottom) / 2, behavior: title || reduce.matches ? 'auto' : 'smooth' });
    }
    const link = (id, t) => `<button class="lk" data-map="${id}"><b>${byId[id].n}장 ${byId[id].short}</b><span>${ref(t)}</span></button>`;
    const c = byId[sel]; $('#ptabs').innerHTML = '';
    $('#pbody').innerHTML = c ? `<div><h2 class="mt">${c.n}장 ${c.title}</h2><p>${ref(c.lead)}</p><div class="btns"><button class="btn pri" data-go="${sel}">이 장 열기</button></div>
        ${[['먼저 볼 장', EDGES.filter(e => e[1] === sel).map(e => link(e[0], e[2]))], ['이어지는 장', EDGES.filter(e => e[0] === sel).map(e => link(e[1], e[2]))]].filter(x => x[1].length).map(([h, l]) => `<section><h3>${h}</h3><div class="lks">${l.join('')}</div></section>`).join('')}</div>`
      : `<div><h2 class="mt">장 사이의 연결</h2><p>장을 누르면 그 장에 필요한 장과 이어지는 장이 표시됩니다.</p><p class="key"><i style="background:var(--a)"></i>먼저 볼 장<i style="background:var(--b)"></i>이어지는 장</p></div>`;
  }

  // ---------- 시험 ----------
  async function openExam() {
    await loadTitles('_'); setView('exam'); mark('ch', null); document.title = `시험, ${name}`; $('#pick').textContent = '시험';
    $('#ptabs').innerHTML = ''; $('#pbody').innerHTML = '';
    $('#examv').innerHTML = `<div class="exq"><h2>${rt('시험')}</h2><p class="lead">서로 다른 장에서 주관식 5문제와 서술식 5문제가 나오고, 100점 가운데 90점 이상이면 통과입니다. 서술식은 모범 답안과 채점 기준을 보고 직접 채점합니다.</p><div id="exq"></div></div><div class="exr" id="exr"></div>`;
    quiz($('#exq'), {
      need: 9, score: n => `${Math.round(n * 10)}점`, rule: '90점 이상이면 통과입니다',
      make: () => { const C = shuffle(CH), at = (q, c) => ({ ...q, ch: `${c.n}장 ${c.short}` }); return [...C.slice(0, 5).map(c => at(pick(c.quiz.map(g => g()).filter(q => !q.o)), c)), ...C.slice(5, 10).map(c => at(pick(essays(c)), c))]; },
      end: (_, pass) => { if (pass) store.set('final', true); record(); },
    });
    record();
  }
  function record() {
    const w = wk.wrong(byId);
    $('#exr').innerHTML = `${w.length ? `<h3>한 줄씩 풀기에서 틀린 문제</h3><div class="lks">${w.map(x => `<button class="lk" data-redo="${x.i}"><b>${num(byId[x.c])} ${ref(x.t)}</b><span>${x.v}${x.bad && `<br>틀린 줄 ${x.bad}`}</span></button>`).join('')}</div>` : ''}<h3>학습 기록</h3><table><thead><tr><th>장</th><th>문제</th><th>직접 해 보기</th></tr></thead><tbody>${CH.map(c => { const p = P(c.id); return `<tr><td><button data-go="${c.id}">${c.n}장 ${c.short}</button></td><td class="${p.pass ? 'ok' : ''}">${p.pass ? '통과' : p.best ? `${p.best} / 5` : '-'}</td><td class="${p.m.length === c.missions.length ? 'ok' : ''}">${p.m.length} / ${c.missions.length}</td></tr>`; }).join('')}<tr><td>시험</td><td class="${store.get('final', false) ? 'ok' : ''}">${store.get('final', false) ? '통과' : '-'}</td><td></td></tr></tbody></table><button class="btn" id="reset">기록 지우기</button>`;
    $('#reset').addEventListener('click', e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '한 번 더 누르면 지워집니다'; return; } for (const k in prog) delete prog[k]; for (const k in fxDone) delete fxDone[k]; store.set('fx', fxDone); store.set('final', false); wk.clear(); save(); record(); });
  }

  // ---------- 누르기와 키 ----------
  document.addEventListener('click', e => {
    const b = e.target.closest('button, a'), d = b?.dataset ?? {};
    if (!e.target.closest('.tools')) pop(false);
    if (!b) return;
    if (d.ch) view === 'map' ? (sheet(false), openMap(d.ch, false)) : go(d.ch);
    else if (d.fx) go('fx-' + d.fx);
    else if (d.fold) fold(d.fold, !isOpen(d.fold));
    else if (d.redo) go(wk.pick(+d.redo));
    else if (d.go) go(d.go);
    else if (d.map) openMap(d.map, false);
    else if (d.vId) go(d.vId === 'learn' ? store.get('last', CH[0].id) : d.vId);
    else if (d.themeId) setTheme(d.themeId);
    else if (d.modeId) setTheme(null, d.modeId);
    else if (d.tab) setTab(d.tab);
    else if (d.st) goStep(+d.st);
    else if (d.mv) goStep(cur.step + +d.mv);
    else if (d.term) nm.toggle(b);
    else if (d.line) { readAt = $('#pbody').scrollTop; pin = d.line; lang = code[0].id; store.set('lang', lang); setTab('code'); }
    else if ('code' in d) { lang = code[0].id; store.set('lang', lang); setTab('code'); }
    else if (d.guess) { P(cur.id).pre = +d.guess; save(); cur.ask = 'done'; say(); if (!reduce.matches) player.start(); $('#say .pri')?.focus({ preventScroll: true }); }
    else if (d.lang) { lang = d.lang; store.set('lang', lang); drawCode(); }
  });
  const pop = on => { $('#themes').hidden = !on; $('#themeb').setAttribute('aria-expanded', on); };
  $('#themeb').addEventListener('click', () => pop($('#themes').hidden));
  $('#modeb').addEventListener('click', () => setTheme(null, root.dataset.mode === 'dark' ? 'light' : 'dark'));
  $('#pick').addEventListener('click', () => sheet(!B.hasAttribute('data-sheet')));
  document.addEventListener('input', e => {
    if (e.target.id !== 'fq') return;
    const w = e.target.value.trim().toLowerCase(); let any = false;
    FX.forEach(f => { const hit = !w || [f.t, f.f, f.use, byId[f.ch].short, ...f.sym.flat()].join(' ').toLowerCase().includes(w); $(`#rail [data-fx="${f.id}"]`).hidden = !hit; any ||= hit; });
    $$('#rail .fg').forEach(g => { g.hidden = !!w && !g.querySelector('.fl button:not([hidden])'); if (w) fold(g.dataset.g, true); }); $('#fnone').hidden = any;
    if (!w && fx) fold(fx.f.ch, true, true); // 찾기를 지우면 보던 장만 펴 둔다
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { pop(false); sheet(false); nm.close(true); }
    if (view === 'learn' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.closest('input, select, textarea, pre, .seg, [role=tablist]')) goStep(cur.ask ? 0 : cur.step + (e.key === 'ArrowRight' ? 1 : -1));
  });
  /** 값을 직접 만지면 설명 애니메이션을 멈춘다. 3D 그림을 돌려 보는 것은 값을 바꾸는 일이 아니라서 뺀다. */
  const touch = e => {
    if (view !== 'learn' || !cur || !(e.target.closest('#cvs') ? cur.cv?.handles?.length : e.target.closest('#ops button, #p-ctl :is(input, select, button, label)'))) return;
    stopTween(); clearTimeout(timer); storyEnd = 0; touched = true;
    if (!e.target.closest('#cvs')) player.hold();
  };
  ['pointerdown', 'keydown', 'input'].forEach(t => document.addEventListener(t, touch, true));
  $('#home')?.addEventListener('click', () => { if (!cur) return; player.stop(); stopTween(); clearTimeout(timer); storyEnd = 0; touched = false; wk.stop(); home(cur); cur.home?.(); cur.up(); });
  if (!store.ok) $('#nosave')?.removeAttribute('hidden');
  $('#nosave button')?.addEventListener('click', () => { $('#nosave').hidden = true; });
  addEventListener('hashchange', route);
  matchMedia('(max-width: 900px)').addEventListener('change', () => { if (view === 'learn' || view === 'fx') setTab(tab); });

  readPal(); drawThemes(); drawRail(); drawProg(); route();
  document.fonts?.ready.then(() => { readPal(); redraw(); });
}
