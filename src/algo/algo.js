// 알고리즘 하나를 장 파일의 모양으로 만든다. 장마다 다른 것은 실행 과정(run)과 그림(draw)뿐이라서 나머지를 여기에 모았다.
//
// run 은 알고리즘을 끝까지 한 번 돌리면서 볼 만한 순간마다 at('이름', '설명', { 그때의 값 }) 을 부른다. 그 하나가 장면이고 S.k 가 지금 장면의 번호이다.
// 이름은 code/<id>.cpp 의 줄 끝에 적은 //@이름 과 짝이 되어, 그 장면에서 실행한 줄을 표시한다. 보여 줄 때는 표시를 지운다.
// 코드 가운데 //< 와 //> 사이가 그림 옆에 나오는 부분이다.
import { $, $$, clamp, fmt, seg, rng, segHTML, rngHTML, tween } from '../lab/engine.js';
import { highlight } from '../lab/highlight.js';
import { Pad, glide, lp } from './pad.js';

const FILES = import.meta.glob(['./code/*.cpp', '!./code/*.ue.cpp'], { eager: true, query: '?raw', import: 'default' });
const MARK = /[ \t]*\/\/@(\w+)/g;
/** 화면에 보여 줄 코드. 표시를 지운다. */
export const clean = s => s.replace(/\r/g, '').replace(MARK, '').replace(/^[ \t]*\/\/[<>]\n/gm, '');
export const source = id => FILES[`./code/${id}.cpp`];
/** 그림 옆에 나오는 부분을 줄로 나눈다. */
function lines(id) {
  const all = source(id).replace(/\r/g, ''), part = all.slice(all.indexOf('//<\n') + 4, all.indexOf('//>')).trimEnd().split('\n');
  const html = highlight(part.join('\n').replace(MARK, '')).split('\n'); // 줄을 넘는 주석과 문자열은 쓰지 않는다
  return part.map((s, i) => ({ html: html[i], tags: [...s.matchAll(MARK)].map(m => m[1]) }));
}

/**
 * modes    [[값, 글자]] 위쪽 단추. S.mode 에 들어간다
 * params   [[이름, 글자, 최소, 최대, 간격, 단위]] 막대
 * choices  [[이름, 글자, [[값, 글자]]]] 여럿 가운데 하나를 고르는 단추
 * acts     [[글자, (S) => 값을 바꾸기, 이어서]] 누르는 단추. 이어서가 참이면 늘어난 장면만 움직여 보여 준다
 * run      (S, at) 실행 과정
 * size     [너비, 높이] 그림의 크기. 칸 하나가 1이다. S 를 받는 함수여도 된다
 * draw     (p, f, { S, next, t }) p 는 붓(pad.js), f 는 지금 장면, t 는 다음 장면까지의 진행률
 * calc     (S, f, 장면 전부) "지금 상태"에 쓸 글
 * paint    (S, x, y, 처음 눌렀는지) 그림을 누르거나 끌 때. 자리는 칸 단위이다
 * story, why, mistakes, quiz 의 글에서 `이름` 은 코드 글꼴이 된다
 * story    to, then 의 go 는 장면을 고른다. '이름', '이름:3'(세 번째), 'end', 번호
 * missions c(S, 지금 장면, 장면 전부)
 */
export function algo({ id, modes = [], params = [], choices = [], acts = [], run, size, draw, calc, paint, hint, state, story, why, mistakes, quiz, missions, pace = 520, ...rest }) {
  const el = k => `${id}-${k}`, code = lines(id); let memoKey = '', memo = [];
  /** 값이 움직이는 도중에도 막대의 눈금에 맞춘다. 그림과 계산도 이 값을 쓴다. */
  const snap = S => { const d = { ...S }; for (const [n, , , , s] of params) d[n] = +(Math.round(d[n] / s) * s).toFixed(3); return d; };
  const trace = S => {
    const { k, ...data } = snap(S);
    const key = JSON.stringify(data);
    if (key !== memoKey) { const out = []; run(data, (at, say, more) => out.push({ at, say: josa(say), ...more })); memoKey = key; memo = out; }
    return memo;
  };
  const now = S => { const all = trace(S), i = clamp(Math.floor(S.k + 1e-6), 0, all.length - 1); return { all, i, f: all[i], next: all[i + 1], t: i < all.length - 1 ? S.k - i : 0 }; };
  const go = (S, g) => {
    const all = trace(S); if (g === 'end') return all.length - 1; if (typeof g === 'number') return clamp(g, 0, all.length - 1);
    const [name, n = 1] = g.split(':'), hit = all.map((f, i) => f.at === name ? i : -1).filter(i => i >= 0); return hit[Math.min(hit.length, +n) - 1] ?? 0;
  };
  return {
    id, ...rest, trace, calcName: '지금 상태',
    tip: hint ?? '재생하면 코드가 한 줄씩 실행됩니다',
    viz: `<div class="run"><div class="pic"><canvas id="${el('cv')}" role="img" aria-label="${rest.title}"></canvas></div>
      <pre class="src" tabindex="0" aria-label="실행 중인 코드"><code>${code.map(l => `<span class="ln">${l.html}\n</span>`).join('')}</code></pre>
      <div class="did"><button type="button" class="btn" data-one="-1">이전 줄</button><button type="button" class="btn" data-one="1">다음 줄</button><p id="${el('say')}"></p><b id="${el('cnt')}"></b></div></div>`,
    bar: modes.length ? segHTML(el('mode'), modes) : '',
    controls: choices.map(([k, t, list]) => `<p>${t}</p>${segHTML(el(k), list)}`).join('') + params.map(([k, t, a, b, s]) => rngHTML(el(k), t, a, b, s)).join('') + (acts.length ? `<div class="btns" id="${el('acts')}">${acts.map(([t], i) => `<button type="button" class="btn" data-act="${i}">${t}</button>`).join('')}</div>` : ''),
    state: { ...modes.length ? { mode: modes[0][0] } : {}, ...state, k: 0 },
    story: story.map(s => ({ ms: 2600, ...s, t: ticks(s.t) })), why: why.map(([h, t]) => [h, ticks(t)]), mistakes: mistakes.map(ticks), quiz: quiz.map(g => () => { const q = g(); return { ...q, q: josa(ticks(q.q)), why: josa(ticks(q.why)) }; }),
    missions: missions.map(m => ({ play: true, ...m, c: S => { const { all, f } = now(S); return m.c(snap(S), f, all); } })),
    play: S => { const n = trace(S).length; return n > 1 ? { ms: clamp(n * pace, 1200, Math.max(9000, n * 110)), lin: true, at: u => ({ k: u * (n - 1) }) } : null; },
    apply(S, st) { if (st?.go !== undefined) S.k = go(S, st.go); else S.k = clamp(S.k, 0, trace(S).length - 1); },
    init(ch) {
      const S = ch.S, pad = new Pad($('#' + el('cv')), p => { const n = now(S), D = snap(S); p.fit(...typeof size === 'function' ? size(D, n.f) : size); draw(p, n.f, { S: D, ...n }); });
      const rows = $$('.run .ln'), box = $('.run .src'); let last = '';
      /** 자료를 바꾼다. 끝까지 본 뒤였으면 새 자료의 끝을, 아니면 처음을 보여 준다. */
      const change = f => { const end = trace(S).length > 1 && S.k >= trace(S).length - 1 - 1e-6; f(); S.k = end ? trace(S).length - 1 : 0; ch.up(); };
      ch.ui = [
        ...modes.length ? [seg(el('mode'), () => S.mode, x => change(() => { S.mode = x; }))] : [],
        ...choices.map(([k]) => seg(el(k), () => S[k], x => change(() => { S[k] = x; }))),
        ...params.map(([k, , , , s, u = '']) => rng(el(k), () => +S[k].toFixed(3), x => change(() => { S[k] = x; }), x => fmt(s >= 1 ? Math.round(x) : x, 2) + u)),
      ];
      $$(`#${el('acts')} [data-act]`).forEach(b => b.addEventListener('click', () => { const n = trace(S).length, [, f, more] = acts[+b.dataset.act]; ch.hand(); f(S); S.k = 0; ch.up(); const end = trace(S).length - 1; if (more && end >= n) { S.k = n - 1; tween(S, { k: end }, 420 * (end - n + 2), ch.up); } }));
      $$('.run [data-one]').forEach(b => b.addEventListener('click', () => { const k = now(S).i + +b.dataset.one; ch.hand(); S.k = clamp(k, 0, trace(S).length - 1); ch.up(); }));
      if (paint) {
        const c = pad.cv.el; let on = false;
        const press = (e, first) => { const [x, y] = pad.at(...pad.cv.pos(e)); ch.hand(); change(() => paint(S, x, y, first)); };
        c.style.cursor = 'pointer';
        c.addEventListener('pointerdown', e => { on = true; c.setPointerCapture(e.pointerId); press(e, true); });
        c.addEventListener('pointermove', e => { if (on) press(e, false); });
        ['pointerup', 'pointercancel'].forEach(t => c.addEventListener(t, () => { on = false; }));
      }
      ch.render = () => {
        pad.cv.render();
        const { all, i, f } = now(S);
        $('#' + el('say')).innerHTML = f.say; $('#' + el('cnt')).textContent = `${i + 1} / ${all.length}`;
        $$('.run [data-one]').forEach(b => { b.disabled = b.dataset.one < 0 ? i === 0 : i === all.length - 1; });
        if (last === f.at) return; last = f.at;
        rows.forEach((r, n) => r.classList.toggle('on', code[n].tags.includes(f.at)));
        const r = rows.find(x => x.classList.contains('on')); if (r) { const y = r.offsetTop, h = box.clientHeight; if (y < box.scrollTop + 8 || y > box.scrollTop + h - 34) box.scrollTop = y - h / 2 + 12; }
      };
      ch.calc = () => { const { all, f } = now(S); return calc(snap(S), f, all); };
    },
  };
}
/** 숫자와 L 뒤의 조사를 읽는 소리에 맞춘다. 2은 -> 2는, 10를 -> 10을 */
const JOSA = [['은', '는'], ['을', '를'], ['과', '와'], ['이라서', '라서'], ['이', '가'], ['으로', '로']], PAIR = Object.fromEntries(JOSA.flatMap(p => p.map(w => [w, p])));
export const josa = s => s.replace(/([\dL])(이라서|라서|으로|로|은|는|을|를|과|와|이|가)(?=[\s,.?]|$)/g, (m, d, w) => { const p = PAIR[w], end = !'2459'.includes(d); return d + p[w === '으로' || w === '로' ? +!(end && !'178L'.includes(d)) : +!end]; });
/** 글 속의 `이름` 을 코드 글꼴로. 그 안의 < 와 & 는 글자로 바꾼다 */
const ticks = s => s.replace(/`([^`]+)`/g, (m, c) => `<code>${c.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</code>`);
/** 같은 씨앗이면 늘 같은 순서로 나오는 0 이상 1 미만의 난수 */
export function dice(seed) { let s = (seed * 2654435761) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/**
 * 배열 a 에서 b 로 바뀔 때 원소마다 지금 있을 자리. 원소는 { id } 가 같으면 같은 것이다. t 는 0~1.
 * 돌려주는 것은 [원소, 자리, 진하기]. b 에 없으면 그 자리에서 흐려진다.
 */
export const slide = (a, b, t) => { const g = b ? glide(t) : 0; return a.map((x, i) => { if (!x) return null; const j = b ? b.findIndex(y => y?.id === x.id) : i; return [x, j < 0 ? i : lp(i, j, g), j < 0 ? 1 - g : 1]; }).filter(Boolean); };
/** 이름과 값을 한 줄로 */
export const row = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
