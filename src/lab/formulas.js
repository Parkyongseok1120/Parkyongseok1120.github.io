// 공식 모음. 카드마다 계산 과정과 움직이는 그래프가 있다.
// { id, ch 장, t 이름, f 식, sym 기호, use 쓰이는 곳, inp [열쇠, 이름, 처음 값], run(값) → { o [[이름, 값]], s [계산 과정] } 또는 { err }, gen() 연습 문제의 값, ask 묻는 답의 번호, viz 그래프 }
// viz: { b(v, o) 보일 범위 [x0, x1, y0, y1], draw(V, v, o, T), drag [{ at, set }] 끌 수 있는 점, eq 가로세로 비율을 같게, hint 안내, xl, yl 축 이름 }
// 재생: sec(v, o) 는 걸리는 시간(초)이고 T 가 0에서 그 값까지 흐른다. from(v) 는 처음 값이고 넣은 값까지 움직인다. at(u, v) 는 진행률 u 에서의 값을 직접 정한다.
import { D2R, TAU, fmt, PN, won, num, hyp, clamp, lp, smooth, swing, pal, alpha, niceStep, rnd, pick } from './engine.js';

const big = (v, d = 3) => `<b class="big">${fmt(v, d)}</b>`;
const isZero = (...v) => v.every(x => Math.abs(x) < 1e-12);
const r2 = x => Math.round(x * 100) / 100, r4 = x => Math.round(x * 1e4) / 1e4;

// ---------- 그래프 도우미 ----------
/** 0과 두 값이 모두 들어오는 범위. 눈금에 맞춰 넓힌다. */
const span = (lo, hi, pad = 1, min = 2) => {
  lo = Math.min(lo, 0); hi = Math.max(hi, 0); if (!isFinite(lo) || !isFinite(hi)) return [-5, 5];
  if (hi - lo < min) { const m = (hi + lo) / 2; lo = m - min / 2; hi = m + min / 2; }
  const p = (hi - lo) * .12 * pad, st = niceStep((hi - lo + 2 * p) / 8);
  return [Math.floor((lo - p) / st) * st, Math.ceil((hi + p) / st) * st];
};
const box2 = (xs, ys, pad = 1, min = 2) => [...span(Math.min(...xs), Math.max(...xs), pad, min), ...span(Math.min(...ys), Math.max(...ys), pad, min)];
const vec = (V, a, b, col, label, w = 3) => V.arrow(a, b, col, w, label);
const arcAt = (V, [cx, cy], r, a0, a1, col, w = 2) => { const c = V.c; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(V.X(cx), V.Y(cy), r, -a0, -a1, a1 > a0); c.stroke(); };
const ring = r => Array.from({ length: 97 }, (_, i) => [r * Math.cos(i / 96 * TAU), r * Math.sin(i / 96 * TAU)]);
const quad = (i, j) => [[0, 0], i, [i[0] + j[0], i[1] + j[1]], j];
/** 비스듬히 본 3D. x가 오른쪽, y가 안쪽, z가 위쪽인 오른손 좌표계 */
const p3 = p => [p[0] + .5 * p[1], p[2] + .32 * p[1]];
/** 비스듬히 본 언리얼 좌표계. X가 안쪽, Y가 오른쪽, Z가 위쪽 */
const u3 = p => [p[1] + .5 * p[0], p[2] + .32 * p[0]];
/** 위에서 본 언리얼 좌표계. X가 위쪽, Y가 오른쪽 */
const top = p => [p[1], p[0]];
const axes = (V, L, to, names) => [[L, 0, 0], [0, L, 0], [0, 0, L]].forEach((p, i) => { const c = [pal.xc, pal.yc, pal.zc][i]; V.line([0, 0], to(p), alpha(c, .7), 1.5, [5, 4]); V.text(to(p), names[i], c, 4, -4, 12); });
const axes3 = (V, L) => axes(V, L, p3, 'xyz'), axesU = (V, L) => axes(V, L, u3, 'XYZ');
/** 재생: b가 a와 같은 방향에서 출발해 넣은 값까지 돈다 */
const turnB = (u, v) => { const [bx, by] = swing([v.ax, v.ay], [v.bx, v.by], smooth(u)); return { bx, by }; };

export const FX = [
  // ---------- 함수와 그래프 ----------
  {
    id: 'func-1', ch: 'func', t: '일차함수의 값', f: 'y = a·x + b',
    sym: [['a', '기울기. x가 1 늘어날 때 y가 늘어나는 양'], ['b', '절편. x가 0일 때의 y'], ['x', '넣는 값']],
    use: '거리에 따라 줄어드는 피해량이나 레벨에 따라 늘어나는 체력을 계산합니다.',
    inp: [['a', 'a', -5], ['b', 'b', 100], ['x', 'x', 8]],
    run: ({ a, b, x }) => { const y = a * x + b; return { s: [`y = ${fmt(a)} × ${PN(x)} + ${PN(b)}`, `= ${fmt(a * x)} + ${PN(b)} = ${big(y)}`], o: [['y', y]] }; },
    gen: () => ({ a: pick([-5, -3, -2, 2, 3, 4]), b: rnd(-10, 20), x: rnd(-6, 9) }),
    viz: {
      eq: false, hint: '점을 좌우로 끌면 x가 바뀝니다',
      b: v => { const xs = [-10, 10, v.x - 2, v.x + 2], f = x => v.a * x + v.b; return box2([Math.min(...xs), Math.max(...xs)], [f(Math.min(...xs)), f(Math.max(...xs)), v.b, f(v.x)], 1, 4); },
      draw: (V, v, [y]) => { V.curve(x => v.a * x + v.b, pal.a, 3); V.line([v.x, 0], [v.x, y], pal.muted, 1.5, [4, 4]); V.line([0, y], [v.x, y], pal.muted, 1.5, [4, 4]); V.dot([0, v.b], pal.r, 6); V.text([0, v.b], `b = ${fmt(v.b)}`, pal.r, 8, 16, 12); V.text([v.x, y], `(${fmt(v.x)}, ${fmt(y)})`, pal.b, 10, -10, 13); },
      from: v => ({ x: v.x > 0 ? -8 : 8 }),
      drag: [{ at: (v, [y]) => [v.x, y], set: x => ({ x: r2(x) }) }],
    },
  },
  {
    id: 'func-2', ch: 'func', t: '두 점을 지나는 직선의 기울기', f: 'a = (y₂ − y₁) ÷ (x₂ − x₁)',
    sym: [['(x₁, y₁)', '첫 번째 점'], ['(x₂, y₂)', '두 번째 점'], ['a', 'x가 1 늘어날 때 y가 늘어나는 양']],
    use: '레벨 1의 공격력이 10이고 레벨 5의 공격력이 30일 때 레벨마다 얼마씩 오르는지 구합니다.',
    inp: [['x1', 'x₁', 1], ['y1', 'y₁', 10], ['x2', 'x₂', 5], ['y2', 'y₂', 30]],
    run: ({ x1, y1, x2, y2 }) => {
      const dx = x2 - x1, dy = y2 - y1; if (Math.abs(dx) < 1e-12) return { err: '두 점의 x가 같으면 0으로 나누게 되어 기울기를 구할 수 없습니다.' };
      const a = dy / dx, b = y1 - a * x1;
      return { s: [`Δy = y₂ − y₁ = ${fmt(y2)} − ${PN(y1)} = ${fmt(dy)}`, `Δx = x₂ − x₁ = ${fmt(x2)} − ${PN(x1)} = ${fmt(dx)}`, `a = ${fmt(dy)} ÷ ${PN(dx)} = ${big(a)}`, `절편 b = y₁ − a·x₁ = ${fmt(b)}`], o: [['기울기 a', a], ['절편 b', b]] };
    },
    gen: () => { const x1 = rnd(-3, 3); return { x1, y1: rnd(-5, 10), x2: x1 + pick([1, 2, 4, 5]), y2: rnd(-5, 20) }; },
    viz: {
      eq: false, hint: '두 점을 끌어서 옮길 수 있습니다',
      b: v => box2([v.x1, v.x2], [v.y1, v.y2], 1.5, 4),
      draw: (V, v, o) => { if (o.length) V.curve(x => o[0] * x + o[1], alpha(pal.a, .8), 2.5); V.poly([[v.x1, v.y1], [v.x2, v.y1], [v.x2, v.y2]], alpha(pal.b, .14)); V.line([v.x1, v.y1], [v.x2, v.y1], pal.b, 3); V.line([v.x2, v.y1], [v.x2, v.y2], pal.b, 3); V.text([(v.x1 + v.x2) / 2, v.y1], `Δx = ${fmt(v.x2 - v.x1)}`, pal.b, -24, v.y2 >= v.y1 ? 18 : -8, 12); V.text([v.x2, (v.y1 + v.y2) / 2], `Δy = ${fmt(v.y2 - v.y1)}`, pal.b, 8, 4, 12); V.dot([v.x1, v.y1], pal.a, 8); V.dot([v.x2, v.y2], pal.a, 8); if (o.length) V.label(`기울기 a = ${fmt(o[0])}`, pal.a); },
      from: v => ({ x2: v.x1, y2: v.y1 }),
      drag: [{ at: v => [v.x1, v.y1], set: (x, y) => ({ x1: r2(x), y1: r2(y) }) }, { at: v => [v.x2, v.y2], set: (x, y) => ({ x2: r2(x), y2: r2(y) }) }],
    },
  },
  {
    id: 'func-3', ch: 'func', t: '꼭짓점을 아는 이차함수의 값', f: 'y = a·(x − h)² + k',
    sym: [['a', '음수면 위로 볼록하고, 절댓값이 클수록 폭이 좁아짐'], ['(h, k)', '꼭짓점. 가장 높거나 가장 낮은 점'], ['x', '넣는 값']],
    use: '점프 궤적처럼 가장 높은 지점을 정해 놓고 곡선을 만들 때 씁니다.',
    inp: [['a', 'a', -1], ['h', 'h', 2], ['k', 'k', 5], ['x', 'x', 4]],
    run: ({ a, h, k, x }) => { const u = x - h, y = a * u * u + k; return { s: [`x − h = ${fmt(x)} − ${PN(h)} = ${fmt(u)}`, `${PN(u)}² = ${fmt(u * u)}`, `y = ${fmt(a)} × ${fmt(u * u)} + ${PN(k)} = ${big(y)}`, `꼭짓점 (${fmt(h)}, ${fmt(k)})${a < 0 ? '이 가장 높은 점' : a > 0 ? '이 가장 낮은 점' : ', a가 0이라 수평선'}`], o: [['y', y]] }; },
    gen: () => ({ a: pick([-2, -1, 1, 2, .5]), h: rnd(-3, 3), k: rnd(-4, 6), x: rnd(-3, 5) }),
    viz: {
      eq: false, hint: '꼭짓점과 주황색 점을 끌어서 옮길 수 있습니다',
      b: v => { const f = x => v.a * (x - v.h) ** 2 + v.k, x0 = Math.min(v.h - 4, v.x - 1), x1 = Math.max(v.h + 4, v.x + 1); return box2([x0, x1], [f(x0), f(x1), v.k, f(v.x)], 1, 4); },
      draw: (V, v, [y]) => { V.curve(x => v.a * (x - v.h) ** 2 + v.k, pal.a, 3); V.line([v.h, 0], [v.h, v.k], pal.yc, 1.5, [4, 4]); V.dot([v.h, v.k], pal.yc, 8); V.text([v.h, v.k], `꼭짓점 (${fmt(v.h)}, ${fmt(v.k)})`, pal.yc, 10, v.a < 0 ? -10 : 18, 12); V.dot([v.x, y], pal.b, 7); V.text([v.x, y], `y = ${fmt(y)}`, pal.b, 10, 4, 12); },
      from: v => ({ x: v.x === v.h ? v.h - 3 : 2 * v.h - v.x }),
      drag: [{ at: v => [v.h, v.k], set: (x, y) => ({ h: r2(x), k: r2(y) }) }, { at: (v, [y]) => [v.x, y], set: x => ({ x: r2(x) }) }],
    },
  },
  {
    id: 'func-4', ch: 'func', t: '두 값 사이의 중간값 (Lerp)', f: 'L = A + (B − A)·t',
    sym: [['A', '시작 값'], ['B', '끝 값'], ['t', '진행률. 0이면 A, 1이면 B']],
    use: '체력 막대가 줄어드는 연출, 카메라 이동, 두 색을 섞는 계산에 씁니다. 언리얼에서는 FMath::Lerp입니다.',
    inp: [['a', 'A', 100], ['b', 'B', 40], ['t', 't', .25]],
    run: ({ a, b, t }) => { const d = b - a, L = a + d * t; return { s: [`B − A = ${fmt(b)} − ${PN(a)} = ${fmt(d)}`, `(B − A)·t = ${fmt(d)} × ${PN(t)} = ${fmt(d * t)}`, `L = ${fmt(a)} + ${PN(d * t)} = ${big(L)}`].concat(t < 0 || t > 1 ? ['t가 0과 1 사이를 벗어나 결과도 A와 B 사이를 벗어남'] : []), o: [['L', L]] }; },
    gen: () => ({ a: rnd(0, 100), b: rnd(0, 100), t: pick([.1, .2, .25, .4, .5, .75, .8]) }),
    viz: {
      eq: false, xl: 't', yl: '값', hint: '점을 끌면 t가 바뀌고, 재생하면 위쪽 막대가 A에서 B로 움직입니다',
      b: v => [-.15, 1.15, ...span(Math.min(v.a, v.b), Math.max(v.a, v.b), 1.2, 4)],
      draw: (V, v, [L], T) => { V.line([0, v.a], [1, v.b], pal.a, 3); V.line([v.t, 0], [v.t, L], pal.muted, 1.5, [4, 4]); V.dot([0, v.a], pal.ink, 6); V.dot([1, v.b], pal.ink, 6); V.text([0, v.a], `A = ${fmt(v.a)}`, pal.ink, 8, -8, 12); V.text([1, v.b], `B = ${fmt(v.b)}`, pal.ink, -70, -8, 12); V.text([v.t, L], `L = ${fmt(L)}`, pal.b, 10, 4, 13);
        const u = T / 1.6, m = v.a + (v.b - v.a) * u, [x0, x1, , y1] = V.ext(), lo = Math.min(v.a, v.b), hi = Math.max(v.a, v.b) || 1, w = x1 - x0; if (u < 1) V.dot([u, m], pal.r, 7); V.line([x0 + .05 * w, y1 - (y1 - V.ext()[2]) * .06], [x0 + .05 * w + .35 * w * clamp((m - lo) / (hi - lo || 1), 0, 1), y1 - (y1 - V.ext()[2]) * .06], alpha(pal.r, .9), 8); V.text([x0 + .42 * w, y1 - (y1 - V.ext()[2]) * .06], `t = ${fmt(u, 2)}`, pal.muted, 4, 4, 11); },
      sec: () => 1.6,
      drag: [{ at: (v, [L]) => [v.t, L], set: x => ({ t: r2(clamp(x, 0, 1)) }) }],
    },
  },
  {
    id: 'func-5', ch: 'func', t: '부드러운 진행률 (smoothstep)', f: 's = 3t² − 2t³',
    sym: [['t', '0에서 1 사이의 진행률'], ['s', '출발과 도착이 느려진 진행률']],
    use: 'UI 창이나 카메라가 천천히 출발해서 천천히 멈추게 합니다. 언리얼에서는 FMath::SmoothStep입니다.',
    inp: [['t', 't', .3]],
    run: ({ t }) => { const a = 3 * t * t, b = 2 * t ** 3, s = a - b; return { s: [`3t² = 3 × ${PN(t)}² = ${fmt(a, 4)}`, `2t³ = 2 × ${PN(t)}³ = ${fmt(b, 4)}`, `s = ${fmt(a, 4)} − ${fmt(b, 4)} = ${big(s, 4)}`, `그대로 쓴 t는 ${fmt(t, 4)}`].concat(t < 0 || t > 1 ? ['t를 0과 1 사이로 맞춘 다음 넣어야 함'] : []), o: [['s', s]] }; },
    gen: () => ({ t: pick([.1, .2, .25, .3, .4, .6, .75, .8, .9]) }),
    viz: {
      eq: false, xl: 't', yl: 's', hint: '점을 끌면 t가 바뀌고, 아래 두 공은 같은 시간 동안 움직입니다',
      b: () => [-.1, 1.1, -.35, 1.15],
      draw: (V, v, [s], T) => { V.curve(x => x, alpha(pal.muted, .7), 2, 0, 1, [6, 4]); V.curve(x => 3 * x * x - 2 * x ** 3, pal.a, 3.5, 0, 1); V.dot([v.t, v.t], pal.muted, 5); V.dot([v.t, s], pal.b, 8); V.text([v.t, s], `s = ${fmt(s, 3)}`, pal.b, 10, -6, 12); V.text([.75, .75], 'lerp', pal.muted, 6, 14, 12);
        const u = T / 2, su = 3 * u * u - 2 * u ** 3; V.line([0, -.2], [1, -.2], pal.grid2, 1); V.line([0, -.3], [1, -.3], pal.grid2, 1); V.dot([su, -.2], pal.a, 7); V.dot([u, -.3], pal.muted, 6); V.text([1, -.2], 'smooth', pal.a, 6, 4, 11); V.text([1, -.3], 'lerp', pal.muted, 6, 4, 11); },
      sec: () => 2,
      drag: [{ at: (v, [s]) => [v.t, s], set: x => ({ t: r2(clamp(x, 0, 1)) }) }],
    },
  },
  // ---------- 피타고라스 정리 ----------
  {
    id: 'pytha-1', ch: 'pytha', t: '빗변의 길이', f: 'c = √(a² + b²)',
    sym: [['a, b', '직각을 사이에 둔 두 변'], ['c', '직각의 맞은편에 있는 빗변']],
    use: '가로와 세로로 떨어진 양을 알 때 곧게 이은 거리를 구합니다. 경사로의 길이도 같은 식입니다.',
    inp: [['a', '변 a', 4], ['b', '변 b', 3]],
    run: ({ a, b }) => a < 0 || b < 0 ? { err: '길이는 0 이상이어야 합니다.' } : { s: [`a² = ${fmt(a * a)}, b² = ${fmt(b * b)}`, `더하면 ${fmt(a * a + b * b)}`, `c = √${fmt(a * a + b * b)} = ${big(hyp(a, b))}`], o: [['c', hyp(a, b)]] },
    gen: () => { const [a, b] = pick([[3, 4], [6, 8], [5, 12], [8, 15], [9, 12], [1, 1], [2, 3]]); return { a, b }; },
    viz: {
      eq: true, hint: '변의 끝에 있는 점을 끌면 길이가 바뀝니다', b: v => box2([v.a], [v.b]),
      draw: (V, v, [c]) => { const m = Math.min(v.a, v.b) * .12; V.poly([[0, 0], [v.a, 0], [0, v.b]], alpha(pal.a, .12)); V.poly([[0, 0], [m, 0], [m, m], [0, m]], null, pal.ink, 1.5); V.line([0, 0], [v.a, 0], pal.xc, 4); V.line([0, 0], [0, v.b], pal.yc, 4); V.line([v.a, 0], [0, v.b], pal.a, 5); V.text([v.a / 2, 0], `a ${fmt(v.a, 2)}`, pal.xc, 0, 18, 13, 'center'); V.text([0, v.b / 2], `b ${fmt(v.b, 2)}`, pal.yc, 8, 4, 13); V.text([v.a / 2, v.b / 2], `c ${fmt(c, 2)}`, pal.a, 10, -8, 14); V.dot([v.a, 0], pal.xc, 6); V.dot([0, v.b], pal.yc, 6); },
      from: v => ({ a: 0, b: 0 }),
      drag: [{ at: v => [v.a, 0], set: x => ({ a: r2(Math.max(.1, x)) }) }, { at: v => [0, v.b], set: (x, y) => ({ b: r2(Math.max(.1, y)) }) }],
    },
  },
  {
    id: 'pytha-2', ch: 'pytha', t: '빗변을 알 때 다른 변', f: 'b = √(c² − a²)',
    sym: [['c', '빗변. 가장 긴 변'], ['a', '알고 있는 다른 변']],
    use: '길이가 정해진 사다리가 닿는 높이나, 원의 가로 위치를 알 때 세로 위치를 구합니다.',
    inp: [['c', '빗변 c', 5], ['a', '변 a', 4]],
    run: ({ c, a }) => a < 0 || c < a ? { err: '빗변은 다른 변보다 길어야 합니다.' } : { s: [`c² = ${fmt(c * c)}, a² = ${fmt(a * a)}`, `빼면 ${fmt(c * c - a * a)}`, `b = √${fmt(c * c - a * a)} = ${big(Math.sqrt(c * c - a * a))}`], o: [['b', Math.sqrt(c * c - a * a)]] },
    gen: () => { const [a, c] = pick([[3, 5], [4, 5], [6, 10], [5, 13], [12, 13], [8, 17], [2, 4]]); return { c, a }; },
    viz: {
      eq: true, hint: '바닥의 점을 끌면 사다리가 기울어집니다', b: v => box2([v.c], [v.c]),
      draw: (V, v, [b]) => { V.poly(ring(v.c).filter(([x, y]) => x >= -1e-9 && y >= -1e-9).concat([[0, 0]]), null, pal.grid2, 1.5, [5, 5]); V.line([0, 0], [0, v.c], pal.muted, 6); V.line([0, 0], [v.a, 0], pal.xc, 4); V.line([0, 0], [0, b], pal.yc, 4); V.line([v.a, 0], [0, b], pal.a, 5); V.text([v.a / 2, 0], `a ${fmt(v.a, 2)}`, pal.xc, 0, 18, 13, 'center'); V.text([0, b / 2], `b ${fmt(b, 2)}`, pal.yc, 8, 4, 13); V.text([v.a / 2, b / 2], `c ${fmt(v.c, 2)}`, pal.a, 10, -8, 14); V.dot([v.a, 0], pal.xc, 7); V.dot([0, b], pal.yc, 6); },
      from: v => ({ a: 0 }),
      drag: [{ at: v => [v.a, 0], set: (x, y, v) => ({ a: r2(clamp(x, 0, v?.c ?? 1e9)) }) }],
    },
  },
  {
    id: 'pytha-3', ch: 'pytha', t: '세 변으로 직각인지 확인', f: 'k = c² − (a² + b²)',
    sym: [['c', '가장 긴 변'], ['k', '0이면 직각, 0보다 크면 90°보다 넓고 작으면 좁음']],
    use: '길이만 재서 두 벽이 직각으로 만나는지 확인합니다.',
    inp: [['a', '변 a', 3], ['b', '변 b', 4], ['c', '가장 긴 변 c', 6]],
    run: ({ a, b, c }) => { if (a <= 0 || b <= 0 || c <= 0 || a + b <= c || c < Math.max(a, b)) return { err: 'c가 가장 긴 변이고, a + b가 c보다 커야 삼각형이 됩니다.' }; const k = c * c - a * a - b * b; return { s: [`a² + b² = ${fmt(a * a)} + ${fmt(b * b)} = ${fmt(a * a + b * b)}`, `c² = ${fmt(c * c)}`, `k = ${big(k)}, 각도는 ${isZero(k) ? '직각' : k > 0 ? '90°보다 넓음' : '90°보다 좁음'}`], o: [['k', k]] }; },
    gen: () => { const [a, b, c] = pick([[3, 4, 5], [3, 4, 6], [5, 12, 13], [4, 5, 6], [6, 8, 10], [7, 8, 10], [5, 6, 9]]); return { a, b, c }; },
    viz: {
      eq: true, b: v => { const y = v.b, x = (v.a ** 2 + v.b ** 2 - v.c ** 2) / 2 / v.a; return box2([v.a, x], [y]); },
      draw: (V, v) => { const cs = clamp((v.a ** 2 + v.b ** 2 - v.c ** 2) / (2 * v.a * v.b), -1, 1), th = Math.acos(cs), B = [v.b * cs, v.b * Math.sin(th)]; V.poly([[0, 0], [v.a, 0], B], alpha(pal.a, .12)); V.line([0, 0], [v.a, 0], pal.xc, 4); V.line([0, 0], B, pal.yc, 4); V.line([v.a, 0], B, pal.a, 5); V.arc(Math.min(v.a, v.b) * .25, 0, th, pal.ink, `${fmt(th / D2R, 1)}°`); V.text([v.a / 2, 0], `a ${fmt(v.a, 2)}`, pal.xc, 0, 18, 13, 'center'); V.text([B[0] / 2, B[1] / 2], `b ${fmt(v.b, 2)}`, pal.yc, -8, -6, 13, 'right'); V.text([(v.a + B[0]) / 2, B[1] / 2], `c ${fmt(v.c, 2)}`, pal.a, 10, -6, 13); },
      at: (u, v) => ({ c: Math.max(v.a, v.b) * 1.001 + (v.c - Math.max(v.a, v.b) * 1.001) * smooth(u) }),
    },
  },

  // ---------- 거리 구하기 ----------
  {
    id: 'dist-1', ch: 'dist', t: '사거리 판정', f: 'k = R² − (dx² + dy²)',
    sym: [['dx, dy', '가로와 세로로 떨어진 양'], ['R', '사거리'], ['k', '0 이상이면 사거리 안']],
    use: '제곱근을 구하지 않고 목표가 사거리 안에 있는지 판정합니다.',
    inp: [['dx', '가로 차이 dx', 4], ['dy', '세로 차이 dy', 3], ['r', '사거리 R', 6]],
    run: ({ dx, dy, r }) => { if (r < 0) return { err: '사거리는 0 이상이어야 합니다.' }; const k = r * r - dx * dx - dy * dy; return { s: [`dx² + dy² = ${fmt(dx * dx)} + ${fmt(dy * dy)} = ${fmt(dx * dx + dy * dy)}`, `R² = ${fmt(r * r)}`, `k = ${big(k)}, ${k >= 0 ? '사거리 안' : '사거리 밖'}`], o: [['k', k]] }; },
    gen: () => ({ dx: rnd(-8, 8), dy: rnd(-8, 8), r: rnd(4, 10) }),
    viz: {
      eq: true, hint: '목표를 끌어 옮길 수 있습니다', b: v => box2([-v.r, v.r, v.dx], [-v.r, v.r, v.dy], .4),
      draw: (V, v, [k]) => { const col = k >= 0 ? pal.r : pal.muted; V.poly(ring(v.r), alpha(col, .12), col, 2); V.line([0, 0], [v.dx, 0], pal.xc, 3, [6, 4]); V.line([v.dx, 0], [v.dx, v.dy], pal.yc, 3, [6, 4]); V.line([0, 0], [v.dx, v.dy], pal.a, 3.5); V.dot([0, 0], pal.ink, 6); V.dot([v.dx, v.dy], pal.b, 8); V.text([v.dx, v.dy], k >= 0 ? '사거리 안' : '사거리 밖', col, 10, -10, 14); },
      from: v => ({ dx: v.dx * 2, dy: v.dy * 2 }),
      drag: [{ at: v => [v.dx, v.dy], set: (x, y) => ({ dx: r2(x), dy: r2(y) }) }],
    },
  },
  {
    id: 'dist-2', ch: 'dist', t: '대각선 이동의 속력', f: 's = v × √(x² + y²)',
    sym: [['x, y', '가로와 세로 입력. −1에서 1 사이'], ['v', '최고 속력']],
    use: '입력을 그대로 곱했을 때 실제로 나오는 속력을 구합니다. 최고 속력보다 크면 입력을 자기 크기로 나눠야 합니다.',
    inp: [['x', '가로 입력 x', 1], ['y', '세로 입력 y', 1], ['v', '최고 속력 v', 600]],
    run: ({ x, y, v }) => { const l = hyp(x, y); return { s: [`입력의 크기 √(${PN(x)}² + ${PN(y)}²) = ${fmt(l, 4)}`, `s = ${fmt(v)} × ${fmt(l, 4)} = ${big(v * l, 2)}`, l > 1 ? `크기로 나눈 입력 (${fmt(x / l, 3)}, ${fmt(y / l, 3)})을 쓰면 ${fmt(v)}` : '1을 넘지 않아 그대로 씁니다'], o: [['s', v * l]] }; },
    gen: () => ({ x: pick([1, -1, .5, .6]), y: pick([1, -1, .5, .8]), v: pick([300, 400, 500, 600]) }),
    viz: {
      eq: true, hint: '입력을 끌어 옮길 수 있습니다', b: () => [-1.6, 1.6, -1.6, 1.6],
      draw: (V, v) => { const l = hyp(v.x, v.y); V.poly(ring(1), null, pal.muted, 2, [6, 5]); V.line([0, 0], [v.x, 0], pal.xc, 3, [6, 4]); V.line([v.x, 0], [v.x, v.y], pal.yc, 3, [6, 4]); vec(V, [0, 0], [v.x, v.y], l > 1.0001 ? pal.b : pal.r, `크기 ${fmt(l, 2)}`, 4); if (l > 1.0001) V.dot([v.x / l, v.y / l], pal.r, 7); },
      from: () => ({ y: 0 }),
      drag: [{ at: v => [v.x, v.y], set: (x, y) => ({ x: r2(clamp(x, -1, 1)), y: r2(clamp(y, -1, 1)) }) }],
    },
  },
  {
    id: 'dist-3', ch: 'dist', t: '두 원이 겹친 깊이', f: 'p = r₁ + r₂ − √(dx² + dy²)',
    sym: [['r₁, r₂', '두 원의 반지름'], ['dx, dy', '중심끼리 떨어진 양'], ['p', '0보다 크면 그만큼 겹침']],
    use: '캐릭터끼리 부딪혔는지 확인하고, 겹친 만큼 밀어냅니다.',
    inp: [['a', '반지름 r₁', 3], ['b', '반지름 r₂', 4], ['dx', '가로 차이 dx', 4], ['dy', '세로 차이 dy', 3]],
    run: ({ a, b, dx, dy }) => { if (a < 0 || b < 0) return { err: '반지름은 0 이상이어야 합니다.' }; const d = hyp(dx, dy), p = a + b - d; return { s: [`중심 거리 √(${fmt(dx * dx)} + ${fmt(dy * dy)}) = ${fmt(d, 3)}`, `p = ${fmt(a)} + ${fmt(b)} − ${fmt(d, 3)} = ${big(p)}`, p > 0 ? '겹침' : '겹치지 않음'], o: [['p', p]] }; },
    gen: () => { const [dx, dy] = pick([[3, 4], [6, 8], [5, 12], [4, -3], [-6, 8]]); return { a: rnd(2, 6), b: rnd(2, 6), dx, dy }; },
    viz: {
      eq: true, hint: '두 번째 원을 끌어 옮길 수 있습니다', b: v => box2([-v.a, v.a, v.dx - v.b, v.dx + v.b], [-v.a, v.a, v.dy - v.b, v.dy + v.b], .4),
      draw: (V, v, [p]) => { const d = hyp(v.dx, v.dy); V.poly(ring(v.a), alpha(pal.a, .2), pal.a, 2.5); V.poly(ring(v.b).map(([x, y]) => [x + v.dx, y + v.dy]), alpha(pal.b, .2), pal.b, 2.5); V.line([0, 0], [v.dx, v.dy], pal.ink, 2, [6, 5]); if (d > 1e-6) { const u = [v.dx / d, v.dy / d], s = [u[0] * v.a, u[1] * v.a], e = [v.dx - u[0] * v.b, v.dy - u[1] * v.b]; V.line(s, e, p > 0 ? pal.r : pal.muted, 6); V.text([(s[0] + e[0]) / 2, (s[1] + e[1]) / 2], p > 0 ? `겹침 ${fmt(p, 2)}` : `틈 ${fmt(-p, 2)}`, p > 0 ? pal.r : pal.ink, 0, -14, 14, 'center'); } V.dot([0, 0], pal.a, 6); V.dot([v.dx, v.dy], pal.b, 7); },
      from: v => ({ dx: v.dx * 2.2, dy: v.dy * 2.2 }),
      drag: [{ at: v => [v.dx, v.dy], set: (x, y) => ({ dx: r2(x), dy: r2(y) }) }],
    },
  },
  {
    id: 'dist-4', ch: 'dist', t: '높이가 다른 목표까지의 거리', f: 'd = √(x² + y² + z²)',
    sym: [['x, y', '바닥에서 떨어진 양'], ['z', '높이 차이']],
    use: '날아다니는 적이나 위층에 있는 목표까지의 거리를 구합니다.',
    inp: [['x', '가로 x', 4], ['y', '세로 y', 3], ['z', '높이 z', 5]],
    run: ({ x, y, z }) => { const f = hyp(x, y), d = hyp(x, y, z); return { s: [`바닥 거리 √(${fmt(x * x)} + ${fmt(y * y)}) = ${fmt(f, 3)}`, `d = √(${fmt(f * f)} + ${fmt(z * z)}) = ${big(d)}`], o: [['d', d]] }; },
    gen: () => { const [x, y, z] = pick([[1, 2, 2], [2, 3, 6], [2, 4, 4], [4, 4, 7], [3, 4, 5], [6, 8, 5]]); return { x, y, z }; },
    viz: {
      eq: true, b: v => { const p = [[v.x, 0, 0], [v.x, v.y, 0], [v.x, v.y, v.z], [0, v.y, 0]].map(p3); return box2(p.map(q => q[0]), p.map(q => q[1])); },
      draw: (V, v, [d]) => { const o = [0, 0], s = p3([v.x, 0, 0]), f = p3([v.x, v.y, 0]), e = p3([v.x, v.y, v.z]); V.poly([o, s, f, p3([0, v.y, 0])], alpha(pal.a, .1), pal.grid2, 1.5); V.poly([o, f, e], alpha(pal.b, .12)); V.line(o, s, pal.xc, 4); V.line(s, f, pal.yc, 4); V.line(f, e, pal.zc, 4); V.line(o, f, pal.a, 3, [7, 5]); V.line(o, e, pal.b, 5); V.text([f[0] / 2, f[1] / 2], `바닥 거리 ${fmt(hyp(v.x, v.y), 2)}`, pal.a, 10, 16, 13); V.text([e[0] / 2, e[1] / 2], `d ${fmt(d, 2)}`, pal.b, -10, -8, 14, 'right'); V.dot(o, pal.ink, 6); V.dot(e, pal.b, 7); },
      from: () => ({ z: 0 }),
    },
  },

  // ---------- 삼각함수 ----------
  {
    id: 'trig-1', ch: 'trig', t: '원 위의 점', f: '(x, y) = (r·cos θ, r·sin θ)',
    sym: [['r', '반지름'], ['θ', '오른쪽을 0°로 두고 반시계 방향으로 잰 각도']],
    use: '보스 둘레에 적을 고르게 세우거나 원을 그리며 도는 물체의 위치를 구합니다.',
    inp: [['r', '반지름 r', 5], ['th', '각도 θ (도)', 30]],
    run: ({ r, th }) => { const a = th * D2R, c = Math.cos(a), s = Math.sin(a); return { s: [`θ = ${fmt(th)}° × π/180 = ${fmt(a, 4)} rad`, `x = ${fmt(r)} × cos ${fmt(th)}° = ${fmt(r)} × ${PN(c, 4)} = ${big(r * c)}`, `y = ${fmt(r)} × sin ${fmt(th)}° = ${fmt(r)} × ${PN(s, 4)} = ${big(r * s)}`], o: [['x', r * c], ['y', r * s]] }; },
    gen: () => ({ r: pick([1, 2, 5, 10]), th: pick([30, 45, 60, 120, 135, 150, 210, 240, 300, 330]) }),
    viz: {
      eq: true, hint: '원 위의 점을 끌면 각도와 반지름이 바뀝니다',
      b: v => { const r = Math.abs(v.r) || 1, m = Math.ceil(r * 1.3); return [-m, m, -m, m]; },
      draw: (V, v, [x, y]) => { const r = Math.abs(v.r); V.poly(Array.from({ length: 97 }, (_, i) => [r * Math.cos(i / 96 * TAU), r * Math.sin(i / 96 * TAU)]), null, pal.grid2, 2); V.poly([[0, 0], [x, 0], [x, y]], alpha(pal.a, .1)); V.line([0, 0], [x, 0], pal.xc, 4); V.line([x, 0], [x, y], pal.yc, 4); V.line([0, 0], [x, y], pal.ink, 2.5); V.arc(Math.max(.4, r * .25), 0, v.th * D2R, pal.r, `${fmt(v.th)}°`); V.dot([x, y], pal.b, 8); V.text([x / 2, 0], `x = ${fmt(x, 2)}`, pal.xc, -26, y >= 0 ? 18 : -8, 12); V.text([x, y / 2], `y = ${fmt(y, 2)}`, pal.yc, 8, 4, 12); },
      at: (u, v) => ({ th: (v.th || 360) * smooth(u) }),
      drag: [{ at: (v, [x, y]) => [x, y], set: (x, y) => { let a = Math.atan2(y, x) / D2R; if (a < 0) a += 360; return { th: Math.round(a), r: r2(Math.max(.5, hyp(x, y))) }; } }],
    },
  },
  {
    id: 'trig-2', ch: 'trig', t: '도를 라디안으로', f: 'rad = 도 × π ÷ 180',
    sym: [['π', '약 3.14159. 180°가 π 라디안']],
    use: 'FMath::Sin과 FMath::Cos처럼 라디안을 받는 함수에 값을 넣기 전에 바꿉니다. 언리얼에서는 FMath::DegreesToRadians입니다.',
    inp: [['d', '각도 (도)', 45]],
    run: ({ d }) => { const r = d * Math.PI / 180; return { s: [`${fmt(d)} × 3.14159 ÷ 180 = ${big(r, 4)} rad`, `되돌리면 ${fmt(r, 4)} × 180 ÷ π = ${fmt(r * 180 / Math.PI)}°`], o: [['라디안', r]] }; },
    gen: () => ({ d: pick([15, 30, 45, 60, 75, 90, 120, 180, 270]) }),
    viz: {
      eq: true, hint: '굵은 호의 길이가 라디안 값입니다',
      b: () => [-1.5, 1.5, -1.4, 1.4],
      draw: (V, v, [rad]) => { V.poly(Array.from({ length: 97 }, (_, i) => [Math.cos(i / 96 * TAU), Math.sin(i / 96 * TAU)]), null, pal.grid2, 2); arcAt(V, [0, 0], V.sx, 0, rad, pal.b, 6); const p = [Math.cos(rad), Math.sin(rad)]; V.line([0, 0], [1, 0], pal.ink, 2); V.line([0, 0], p, pal.ink, 2); V.dot(p, pal.b, 8); V.text(p, `호 길이 ${fmt(rad, 3)}`, pal.b, 10, -6, 12); V.label(`${fmt(v.d)}° = ${fmt(rad, 4)} rad`, pal.ink); },
      at: (u, v) => ({ d: (v.d || 360) * smooth(u) }),
      drag: [{ at: (v, [r]) => [Math.cos(r), Math.sin(r)], set: (x, y) => { let a = Math.atan2(y, x) / D2R; if (a < 0) a += 360; return { d: Math.round(a) }; } }],
    },
  },
  {
    id: 'trig-3', ch: 'trig', t: '방향의 각도 (atan2)', f: 'θ = atan2(dy, dx)',
    sym: [['dx, dy', '목표의 위치에서 내 위치를 뺀 값'], ['θ', '−180°에서 180° 사이의 각도']],
    use: '포탑이 조준할 각도나 캐릭터가 바라볼 방향을 구합니다.',
    inp: [['dx', 'dx', -3], ['dy', 'dy', 3]],
    run: ({ dx, dy }) => {
      if (isZero(dx, dy)) return { err: 'dx와 dy가 모두 0이면 방향이 없습니다.' };
      const r = Math.atan2(dy, dx), a = r / D2R;
      return { s: [`atan2(${fmt(dy)}, ${fmt(dx)}) = ${fmt(r, 4)} rad = ${big(a, 2)}°`].concat(a < 0 ? [`0°에서 360° 사이로 적으면 ${fmt(a + 360, 2)}°`] : [], [`atan(dy ÷ dx)은 ${Math.abs(dx) < 1e-12 ? '0으로 나누게 되어 계산할 수 없음' : fmt(Math.atan(dy / dx) / D2R, 2) + '°'}${dx < 0 ? '라서 반대쪽을 가리킴' : ''}`]), o: [['각도 θ (도)', a]] };
    },
    gen: () => { let dx, dy; do { dx = rnd(-6, 6); dy = rnd(-6, 6); } while (!dx || !dy); return { dx, dy }; },
    viz: {
      eq: true, hint: '화살표 끝을 끌 수 있고, 점선은 atan(dy ÷ dx)이 가리키는 방향입니다',
      b: v => { const m = Math.ceil(Math.max(3, Math.abs(v.dx), Math.abs(v.dy)) * 1.25); return [-m, m, -m, m]; },
      draw: (V, v, o) => { if (!o.length) return; const a = o[0] * D2R, L = hyp(v.dx, v.dy); vec(V, [0, 0], [v.dx, v.dy], pal.a, '', 3.5); V.arc(Math.min(1.2, L * .4), 0, a, pal.r, `${fmt(o[0], 1)}°`); if (v.dx < 0) { const w = Math.atan(v.dy / v.dx); V.line([0, 0], [Math.cos(w) * L, Math.sin(w) * L], alpha(pal.bad, .8), 2, [5, 4]); V.text([Math.cos(w) * L, Math.sin(w) * L], 'atan', pal.bad, 6, 14, 12); } V.text([v.dx, v.dy], `(${fmt(v.dx)}, ${fmt(v.dy)})`, pal.a, 8, -8, 12); },
      at: (u, v) => { const [dx, dy] = swing([1, 0], [v.dx, v.dy], smooth(u)); return { dx, dy }; },
      drag: [{ at: v => [v.dx, v.dy], set: (x, y) => ({ dx: r2(x), dy: r2(y) }) }],
    },
  },
  {
    id: 'trig-4', ch: 'trig', t: '경사각으로 높이 구하기', f: 'h = d·tan θ',
    sym: [['d', '수평 거리'], ['θ', '경사각'], ['tan θ', '높이 ÷ 수평 거리']],
    use: '경사로를 올라갔을 때의 높이나 건물의 높이를 구합니다.',
    inp: [['d', '수평 거리 d', 10], ['th', '경사각 θ (도)', 30]],
    run: ({ d, th }) => { const a = th * D2R; if (Math.abs(Math.cos(a)) < 1e-9) return { err: 'θ가 90°이면 tan의 값이 없습니다.' }; const t = Math.tan(a); return { s: [`tan ${fmt(th)}° = ${fmt(t, 4)}`, `h = ${fmt(d)} × ${fmt(t, 4)} = ${big(d * t)}`, `비탈을 따라 걷는 거리 d ÷ cos θ = ${fmt(d / Math.cos(a))}`], o: [['높이 h', d * t]] }; },
    gen: () => ({ d: pick([5, 10, 20, 50]), th: pick([10, 15, 20, 30, 35, 45, 60]) }),
    viz: {
      eq: true, hint: '꼭대기 점을 끌면 거리와 경사각이 바뀝니다',
      b: v => { const h = v.d * Math.tan(v.th * D2R); return box2([0, v.d], [0, isFinite(h) ? h : 0], .8, 4); },
      draw: (V, v, o) => { if (!o.length) return; const h = o[0]; V.poly([[0, 0], [v.d, 0], [v.d, h]], alpha(pal.b, .15)); V.line([0, 0], [v.d, 0], pal.xc, 3.5); V.line([v.d, 0], [v.d, h], pal.yc, 4); V.line([0, 0], [v.d, h], pal.ink, 3); V.arc(Math.min(v.d * .3, 2), 0, Math.atan2(h, v.d), pal.r, `${fmt(v.th)}°`); V.text([v.d / 2, 0], `d = ${fmt(v.d)}`, pal.xc, -20, 18, 12); V.text([v.d, h / 2], `h = ${fmt(h, 2)}`, pal.yc, 8, 4, 13); V.dot([v.d, h], pal.b, 8); },
      from: () => ({ th: 0 }),
      drag: [{ at: (v, [h]) => [v.d, h], set: (x, y) => ({ d: r2(Math.max(.5, x)), th: r2(clamp(Math.atan2(y, Math.max(.5, x)) / D2R, 1, 85)) }) }],
    },
  },
  {
    id: 'trig-5', ch: 'trig', t: '높이로 경사각 구하기', f: 'θ = atan(h ÷ d)',
    sym: [['h', '올라간 높이'], ['d', '수평 거리'], ['atan', '기울기를 각도로 바꾸는 함수']],
    use: '캐릭터가 걸어서 오를 수 있는 경사인지 확인합니다. 언리얼 캐릭터의 기본 한계는 약 44.765°입니다.',
    inp: [['h', '높이 h', 3], ['d', '수평 거리 d', 5]],
    run: ({ h, d }) => { if (d <= 0) return { err: '수평 거리 d는 0보다 커야 합니다.' }; const t = h / d, a = Math.atan(t) / D2R; return { s: [`h ÷ d = ${fmt(h)} ÷ ${fmt(d)} = ${fmt(t, 4)}`, `θ = atan(${fmt(t, 4)}) = ${big(a, 2)}°`, `한계 44.765°보다 ${a <= 44.765 ? '작아서 <b class="ok">걸어서 오를 수 있음</b>' : '커서 <b class="bad">걸어서 오를 수 없음</b>'}`], o: [['경사각 θ (도)', a]] }; },
    gen: () => ({ h: rnd(1, 9), d: rnd(2, 12) }),
    viz: {
      eq: true, hint: '꼭대기 점을 끌 수 있고, 점선은 언리얼 캐릭터의 기본 한계입니다',
      b: v => box2([0, v.d], [0, v.h, v.d], .8, 4),
      draw: (V, v, o) => { if (!o.length) return; const ok = o[0] <= 44.765, col = ok ? pal.ok : pal.bad; V.line([0, 0], [v.d * 1.2, v.d * 1.2 * Math.tan(44.765 * D2R)], alpha(pal.muted, .8), 1.5, [6, 4]); V.text([v.d * 1.2, v.d * 1.2 * Math.tan(44.765 * D2R)], '44.8°', pal.muted, 4, 0, 11); V.poly([[0, 0], [v.d, 0], [v.d, v.h]], alpha(col, .15)); V.line([0, 0], [v.d, v.h], col, 3.5); V.line([v.d, 0], [v.d, v.h], pal.yc, 3); V.line([0, 0], [v.d, 0], pal.xc, 3); V.arc(Math.min(v.d * .3, 2), 0, Math.atan2(v.h, v.d), col, `${fmt(o[0], 1)}°`); V.dot([v.d, v.h], pal.b, 8); V.label(ok ? '걸어서 오를 수 있음' : '걸어서 오를 수 없음', col); },
      from: () => ({ h: 0 }),
      drag: [{ at: v => [v.d, v.h], set: (x, y) => ({ d: r2(Math.max(.5, x)), h: r2(Math.max(0, y)) }) }],
    },
  },
  {
    id: 'trig-6', ch: 'trig', t: '카메라에 보이는 폭', f: 'w = 2·d·tan(시야각 ÷ 2)',
    sym: [['d', '카메라에서 떨어진 거리'], ['시야각', '가로 방향으로 보이는 각도'], ['w', '그 거리에서 화면에 들어오는 폭']],
    use: '원하는 물체가 화면에 다 들어오게 하려면 카메라를 얼마나 뒤로 둬야 하는지 구합니다.',
    inp: [['d', '거리 d', 10], ['fov', '시야각 (도)', 90]],
    run: ({ d, fov }) => { if (fov <= 0 || fov >= 180) return { err: '시야각은 0°와 180° 사이여야 합니다.' }; const t = Math.tan(fov / 2 * D2R), w = 2 * d * t; return { s: [`tan(${fmt(fov)}° ÷ 2) = ${fmt(t, 4)}`, `w = 2 × ${fmt(d)} × ${fmt(t, 4)} = ${big(w)}`, `화면 비율이 16:9이면 세로로 보이는 높이는 ${fmt(w * 9 / 16)}`], o: [['보이는 폭 w', w]] }; },
    gen: () => ({ d: pick([5, 10, 20, 100]), fov: pick([60, 70, 90, 100, 110]) }),
    viz: {
      eq: true, hint: '위에서 본 모습이고, 시야 끝의 점을 끌면 거리와 시야각이 바뀝니다',
      b: v => { const w = 2 * v.d * Math.tan(clamp(v.fov, 1, 179) / 2 * D2R); return box2([0, v.d], [-w / 2, w / 2], .8, 4); },
      draw: (V, v, o) => { if (!o.length) return; const w = o[0], h = w / 2; V.poly([[0, 0], [v.d, h], [v.d, -h]], alpha(pal.a, .12)); V.line([0, 0], [v.d, h], pal.a, 2); V.line([0, 0], [v.d, -h], pal.a, 2); V.line([v.d, -h], [v.d, h], pal.b, 5); V.line([0, 0], [v.d, 0], pal.muted, 1.5, [5, 4]); V.text([v.d / 2, 0], `d = ${fmt(v.d)}`, pal.muted, -20, 16, 12); V.text([v.d, 0], `w = ${fmt(w, 2)}`, pal.b, 10, 4, 13); V.arc(Math.min(v.d * .25, 2), -v.fov / 2 * D2R, v.fov / 2 * D2R, pal.r, `${fmt(v.fov)}°`); V.dot([0, 0], pal.ink, 8); V.text([0, 0], '카메라', pal.ink, -20, 22, 12); V.dot([v.d, h], pal.b, 7); },
      from: () => ({ fov: 5 }),
      drag: [{ at: (v, [w]) => [v.d, w / 2], set: (x, y) => ({ d: r2(Math.max(.5, x)), fov: r2(clamp(2 * Math.atan2(Math.abs(y), Math.max(.5, x)) / D2R, 5, 170)) }) }],
    },
  },
  {
    id: 'trig-7', ch: 'trig', t: '흔들림의 높이와 주기', f: 'y = A·sin(ω·t + φ),  T = 2π ÷ ω',
    sym: [['A', '흔들리는 높이'], ['ω', '흔들리는 빠르기 (rad/초)'], ['φ', '시작하는 지점'], ['T', '한 번 왕복하는 시간']],
    use: '위아래로 떠다니는 아이템, 카메라 흔들림, 깜빡이는 빛에 씁니다.',
    inp: [['A', '높이 A', .5], ['w', '빠르기 ω', 3], ['ph', '시작 φ (도)', 0], ['t', '시간 t (초)', .25]],
    run: ({ A, w, ph, t }) => { if (w <= 0) return { err: 'ω는 0보다 커야 합니다.' }; const arg = w * t + ph * D2R, y = A * Math.sin(arg), T = TAU / w; return { s: [`ω·t + φ = ${fmt(w)} × ${PN(t)} + ${fmt(ph * D2R, 4)} = ${fmt(arg, 4)} rad`, `y = ${fmt(A)} × sin(${fmt(arg, 4)}) = ${fmt(A)} × ${PN(Math.sin(arg), 4)} = ${big(y)}`, `T = 2π ÷ ω = 6.2832 ÷ ${fmt(w)} = ${fmt(T)}초`], o: [['높이 y', y], ['주기 T (초)', T]] }; },
    gen: () => ({ A: pick([.5, 1, 2]), w: pick([1, 2, 3, 4, 1.5]), ph: pick([0, 0, 90, 30]), t: pick([.25, .5, 1, 1.5]) }),
    viz: {
      eq: false, xl: 't (초)', yl: 'y', hint: '주황색 점을 끌면 t가 바뀌고, 오른쪽 공은 시간에 따라 흔들립니다',
      b: v => { const T = TAU / Math.max(.01, v.w); return [-.1, Math.max(2 * T, v.t + .5), -Math.abs(v.A) * 1.4 - .2, Math.abs(v.A) * 1.4 + .2]; },
      draw: (V, v, o, T) => { if (!o.length) return; const g = x => v.A * Math.sin(v.w * x + v.ph * D2R), P = o[1], [, x1, y0, y1] = V.ext(); V.curve(g, pal.a, 3); V.line([0, y0 + .08 * (y1 - y0)], [P, y0 + .08 * (y1 - y0)], pal.r, 3); V.text([P / 2, y0 + .08 * (y1 - y0)], `주기 ${fmt(P, 2)}초`, pal.r, -26, -6, 11); V.dot([v.t, o[0]], pal.b, 8); V.text([v.t, o[0]], `y = ${fmt(o[0], 2)}`, pal.b, 10, -6, 12); const tt = Math.min(T, x1 * .95); V.line([tt, y0], [tt, y1], alpha(pal.muted, .5), 1, [3, 4]); V.dot([x1 * .97, g(tt)], pal.yc, 10); },
      sec: v => Math.max(2 * TAU / Math.max(.01, v.w), v.t + .5) * .95,
      drag: [{ at: (v, o) => [v.t, o[0]], set: x => ({ t: r2(Math.max(0, x)) }) }],
    },
  },
  // ---------- 벡터의 기본 ----------
  {
    id: 'vbasic-1', ch: 'vbasic', t: '벡터의 크기', f: '|v| = √(x² + y² + z²)',
    sym: [['x, y, z', '벡터의 성분'], ['|v|', '벡터의 길이']],
    use: '속도 벡터에서 속력을 구하거나 밀어내는 힘의 세기를 구합니다.',
    inp: [['x', 'x', 3], ['y', 'y', 4], ['z', 'z', 0]],
    run: ({ x, y, z }) => { const s = x * x + y * y + z * z, m = Math.sqrt(s); return { s: [`x² + y² + z² = ${PN(x)}² + ${PN(y)}² + ${PN(z)}² = ${fmt(s)}`, `|v| = √${fmt(s)} = ${big(m)}`, `크기를 비교만 할 때는 제곱인 ${fmt(s)}끼리 비교하면 됨`], o: [['크기 |v|', m]] }; },
    gen: () => ({ x: rnd(-6, 6), y: rnd(-6, 6), z: pick([0, 0, rnd(-4, 4)]) }),
    viz: {
      eq: true, hint: '화살표 끝을 끌 수 있고, z는 숫자로 넣습니다',
      b: v => { const m = Math.ceil(Math.max(3, Math.abs(v.x), Math.abs(v.y)) * 1.25); return [-m, m, -m, m]; },
      draw: (V, v, [m]) => { V.line([0, 0], [v.x, 0], pal.xc, 3); V.line([v.x, 0], [v.x, v.y], pal.yc, 3); vec(V, [0, 0], [v.x, v.y], pal.a, '', 3.5); V.text([v.x / 2, v.y / 2], `|v| = ${fmt(m, 2)}`, pal.a, 8, -8, 13); V.text([v.x / 2, 0], `x ${fmt(v.x)}`, pal.xc, -14, v.y >= 0 ? 16 : -6, 11); V.text([v.x, v.y / 2], `y ${fmt(v.y)}`, pal.yc, 6, 4, 11); if (v.z) V.label(`z = ${fmt(v.z)}는 그림에 나오지 않음`); },
      at: (u, v) => ({ x: v.x * smooth(u * 3), y: v.y * smooth(u * 3 - 1), z: v.z * smooth(u * 3 - 2) }),
      drag: [{ at: v => [v.x, v.y], set: (x, y) => ({ x: r2(x), y: r2(y) }) }],
    },
  },
  {
    id: 'vbasic-2', ch: 'vbasic', t: '두 점 사이의 거리', f: 'd = √((x₂ − x₁)² + (y₂ − y₁)²)',
    sym: [['(x₁, y₁)', '내 위치'], ['(x₂, y₂)', '목표의 위치'], ['d', '두 위치를 이은 벡터의 크기']],
    use: '목표가 공격 사거리나 아이템을 줍는 거리 안에 있는지 확인합니다.',
    inp: [['x1', 'x₁', 1], ['y1', 'y₁', 2], ['x2', 'x₂', 4], ['y2', 'y₂', 6]],
    run: ({ x1, y1, x2, y2 }) => { const dx = x2 - x1, dy = y2 - y1, d = hyp(dx, dy); return { s: [`Δx = ${fmt(x2)} − ${PN(x1)} = ${fmt(dx)}`, `Δy = ${fmt(y2)} − ${PN(y1)} = ${fmt(dy)}`, `d = √(${PN(dx)}² + ${PN(dy)}²) = √${fmt(dx * dx + dy * dy)} = ${big(d)}`], o: [['거리 d', d]] }; },
    gen: () => ({ x1: rnd(-5, 5), y1: rnd(-5, 5), x2: rnd(-5, 5), y2: rnd(-5, 5) }),
    viz: {
      eq: true, hint: '두 점을 끌어서 옮길 수 있습니다',
      b: v => box2([v.x1, v.x2], [v.y1, v.y2], 1.2, 4),
      draw: (V, v, [d]) => { V.line([v.x1, v.y1], [v.x2, v.y1], pal.xc, 2, [5, 4]); V.line([v.x2, v.y1], [v.x2, v.y2], pal.yc, 2, [5, 4]); V.line([v.x1, v.y1], [v.x2, v.y2], pal.a, 3.5); V.dot([v.x1, v.y1], pal.ink, 8); V.dot([v.x2, v.y2], pal.b, 8); V.text([v.x1, v.y1], '나', pal.ink, -16, 18, 12); V.text([v.x2, v.y2], '목표', pal.b, 8, -8, 12); V.text([(v.x1 + v.x2) / 2, (v.y1 + v.y2) / 2], `d = ${fmt(d, 2)}`, pal.a, 8, -8, 13); },
      from: v => ({ x2: v.x1, y2: v.y1 }),
      drag: [{ at: v => [v.x1, v.y1], set: (x, y) => ({ x1: r2(x), y1: r2(y) }) }, { at: v => [v.x2, v.y2], set: (x, y) => ({ x2: r2(x), y2: r2(y) }) }],
    },
  },
  {
    id: 'vbasic-3', ch: 'vbasic', t: '정규화', f: '<span class="hat">u</span> = v ÷ |v|',
    sym: [['v', '원래 벡터'], ['<span class="hat">u</span>', '방향이 같고 길이가 1인 벡터']],
    use: '총알이 날아갈 방향을 구하거나, 대각선으로 움직일 때 더 빨라지지 않게 입력을 정리합니다.',
    inp: [['x', 'x', 3], ['y', 'y', 4]],
    run: ({ x, y }) => { const m = hyp(x, y); if (m < 1e-12) return { err: '크기가 0인 벡터는 정규화할 수 없습니다. GetSafeNormal은 이때 영벡터를 돌려줍니다.' }; const ux = x / m, uy = y / m; return { s: [`|v| = √(${PN(x)}² + ${PN(y)}²) = ${fmt(m, 4)}`, `<span class="hat">u</span><sub>x</sub> = ${fmt(x)} ÷ ${fmt(m, 4)} = ${big(ux, 4)}`, `<span class="hat">u</span><sub>y</sub> = ${fmt(y)} ÷ ${fmt(m, 4)} = ${big(uy, 4)}`, `|<span class="hat">u</span>| = ${fmt(hyp(ux, uy), 4)}`], o: [['<span class="hat">u</span><sub>x</sub>', ux], ['<span class="hat">u</span><sub>y</sub>', uy]] }; },
    gen: () => { let x, y; do { x = rnd(-6, 6); y = rnd(-6, 6); } while (!x && !y); return { x, y }; },
    viz: {
      eq: true, hint: '화살표 끝을 끌어도 주황색 화살표의 끝은 반지름이 1인 원 위에 있습니다',
      b: v => { const m = Math.ceil(Math.max(2, Math.abs(v.x), Math.abs(v.y)) * 1.25); return [-m, m, -m, m]; },
      draw: (V, v, o) => { V.poly(Array.from({ length: 97 }, (_, i) => [Math.cos(i / 96 * TAU), Math.sin(i / 96 * TAU)]), null, pal.grid2, 2, [4, 4]); vec(V, [0, 0], [v.x, v.y], alpha(pal.a, .75), 'v', 3); if (o.length) { vec(V, [0, 0], [o[0], o[1]], pal.b, 'û', 4); } },
      at: (u, v) => ({ x: v.x * lp(.2, 1, smooth(u)), y: v.y * lp(.2, 1, smooth(u)) }),
      drag: [{ at: v => [v.x, v.y], set: (x, y) => ({ x: r2(x), y: r2(y) }) }],
    },
  },
  {
    id: 'vbasic-4', ch: 'vbasic', t: '목표까지 걸리는 시간', f: 't = |B − A| ÷ 속력',
    sym: [['A, B', '출발점과 도착점'], ['속력', '1초에 움직이는 거리']],
    use: '적이 플레이어에게 닿거나 투사체가 도착하는 데 걸리는 시간을 구합니다.',
    inp: [['x1', 'A의 x', 0], ['y1', 'A의 y', 0], ['x2', 'B의 x', 6], ['y2', 'B의 y', 8], ['sp', '속력', 5]],
    run: ({ x1, y1, x2, y2, sp }) => { if (sp <= 0) return { err: '속력은 0보다 커야 합니다.' }; const d = hyp(x2 - x1, y2 - y1), t = d / sp; return { s: [`거리 = √(${PN(x2 - x1)}² + ${PN(y2 - y1)}²) = ${fmt(d)}`, `t = ${fmt(d)} ÷ ${fmt(sp)} = ${big(t)}초`, `초당 60프레임이면 약 ${fmt(t * 60, 1)}프레임`], o: [['도착 시간 t (초)', t]] }; },
    gen: () => ({ x1: rnd(-4, 4), y1: rnd(-4, 4), x2: rnd(-4, 8), y2: rnd(-4, 8), sp: pick([2, 4, 5, 10]) }),
    viz: {
      eq: true, hint: '두 점을 끌 수 있고, 공은 계산한 시간에 맞춰 도착합니다',
      b: v => box2([v.x1, v.x2], [v.y1, v.y2], 1.2, 4),
      draw: (V, v, o, T) => { if (!o.length) return; const u = o[0] > 0 ? T / o[0] : 1, p = [v.x1 + (v.x2 - v.x1) * u, v.y1 + (v.y2 - v.y1) * u]; V.line([v.x1, v.y1], [v.x2, v.y2], pal.grid2, 3, [6, 4]); V.dot([v.x2, v.y2], pal.b, 9); V.dot([v.x1, v.y1], pal.ink, 7); V.dot(p, pal.a, 9); V.label(`${fmt(u * o[0], 1)} / ${fmt(o[0], 2)}초`, pal.a); },
      sec: (v, [t]) => t,
      drag: [{ at: v => [v.x1, v.y1], set: (x, y) => ({ x1: r2(x), y1: r2(y) }) }, { at: v => [v.x2, v.y2], set: (x, y) => ({ x2: r2(x), y2: r2(y) }) }],
    },
  },
  // ---------- 벡터의 연산 ----------
  {
    id: 'vops-1', ch: 'vops', t: '내적', f: 'a·b = a<sub>x</sub>·b<sub>x</sub> + a<sub>y</sub>·b<sub>y</sub>',
    sym: [['a, b', '두 벡터. 3D에서는 z끼리 곱한 값도 더함'], ['부호', '양수면 같은 쪽, 0이면 직각, 음수면 반대쪽']],
    use: '적이 앞에 있는지 뒤에 있는지 확인하거나 조명의 밝기를 구합니다.',
    inp: [['ax', 'a<sub>x</sub>', 1], ['ay', 'a<sub>y</sub>', 0], ['bx', 'b<sub>x</sub>', 3], ['by', 'b<sub>y</sub>', -2]],
    run: ({ ax, ay, bx, by }) => { const d = ax * bx + ay * by; return { s: [`a·b = ${fmt(ax)} × ${PN(bx)} + ${PN(ay)} × ${PN(by)}`, `= ${fmt(ax * bx)} + ${PN(ay * by)} = ${big(d)}`, d > 1e-9 ? '양수라서 사잇각이 90°보다 작음' : d < -1e-9 ? '음수라서 사잇각이 90°보다 큼' : '0이라서 두 벡터가 직각'], o: [['a·b', d]] }; },
    gen: () => ({ ax: rnd(-5, 5), ay: rnd(-5, 5), bx: rnd(-5, 5), by: rnd(-5, 5) }),
    viz: {
      eq: true, hint: '두 화살표를 끌 수 있고, 굵은 선은 b가 a 방향으로 뻗은 길이입니다',
      b: v => { const m = Math.ceil(Math.max(3, ...[v.ax, v.ay, v.bx, v.by].map(Math.abs)) * 1.25); return [-m, m, -m, m]; },
      draw: (V, v, [d]) => { const la = hyp(v.ax, v.ay), col = d > 1e-9 ? pal.ok : d < -1e-9 ? pal.bad : pal.muted; if (la > 1e-9) { const k = d / la / la, f = [v.ax * k, v.ay * k]; V.line([-v.ax * 9, -v.ay * 9], [v.ax * 9, v.ay * 9], alpha(pal.muted, .35), 1); V.line([v.bx, v.by], f, pal.muted, 1.5, [4, 4]); V.line([0, 0], f, col, 6); V.text(f, fmt(d / la, 2), col, 6, 16, 12); } vec(V, [0, 0], [v.ax, v.ay], pal.a, 'a', 3.5); vec(V, [0, 0], [v.bx, v.by], pal.b, 'b', 3.5); V.label(`a·b = ${fmt(d)}, ${d > 1e-9 ? '같은 쪽' : d < -1e-9 ? '반대쪽' : '직각'}`, col); },
      at: turnB,
      drag: [{ at: v => [v.ax, v.ay], set: (x, y) => ({ ax: r2(x), ay: r2(y) }) }, { at: v => [v.bx, v.by], set: (x, y) => ({ bx: r2(x), by: r2(y) }) }],
    },
  },
  {
    id: 'vops-2', ch: 'vops', t: '두 벡터 사이의 각도', f: 'θ = acos(a·b ÷ (|a|·|b|))',
    sym: [['a·b', '두 벡터의 내적'], ['|a|, |b|', '두 벡터의 크기']],
    use: '두 캐릭터가 바라보는 방향이 얼마나 다른지 구합니다.',
    inp: [['ax', 'a<sub>x</sub>', 1], ['ay', 'a<sub>y</sub>', 0], ['bx', 'b<sub>x</sub>', 1], ['by', 'b<sub>y</sub>', 1]],
    run: ({ ax, ay, bx, by }) => { const la = hyp(ax, ay), lb = hyp(bx, by); if (la < 1e-12 || lb < 1e-12) return { err: '크기가 0인 벡터는 각도를 구할 수 없습니다.' }; const d = ax * bx + ay * by, c = clamp(d / la / lb, -1, 1), th = Math.acos(c) / D2R; return { s: [`a·b = ${fmt(d)}`, `|a| = ${fmt(la, 4)}, |b| = ${fmt(lb, 4)}`, `cos θ = ${fmt(d)} ÷ (${fmt(la, 4)} × ${fmt(lb, 4)}) = ${fmt(c, 4)}`, `θ = acos(${fmt(c, 4)}) = ${big(th, 2)}°`], o: [['θ (도)', th]] }; },
    gen: () => { let v; do { v = { ax: rnd(-4, 4), ay: rnd(-4, 4), bx: rnd(-4, 4), by: rnd(-4, 4) }; } while (isZero(v.ax, v.ay) || isZero(v.bx, v.by)); return v; },
    viz: {
      eq: true, hint: '두 화살표를 끌어서 옮길 수 있습니다',
      b: v => { const m = Math.ceil(Math.max(2, ...[v.ax, v.ay, v.bx, v.by].map(Math.abs)) * 1.25); return [-m, m, -m, m]; },
      draw: (V, v, o) => { vec(V, [0, 0], [v.ax, v.ay], pal.a, 'a', 3.5); vec(V, [0, 0], [v.bx, v.by], pal.b, 'b', 3.5); if (!o.length) return; const ta = Math.atan2(v.ay, v.ax); let tb = Math.atan2(v.by, v.bx); while (tb - ta > Math.PI) tb -= TAU; while (tb - ta < -Math.PI) tb += TAU; V.arc(Math.min(hyp(v.ax, v.ay), hyp(v.bx, v.by)) * .4, ta, tb, pal.r, `${fmt(o[0], 1)}°`, 3); },
      at: turnB,
      drag: [{ at: v => [v.ax, v.ay], set: (x, y) => ({ ax: r2(x), ay: r2(y) }) }, { at: v => [v.bx, v.by], set: (x, y) => ({ bx: r2(x), by: r2(y) }) }],
    },
  },
  {
    id: 'vops-3', ch: 'vops', t: '시야 판정', f: '<span class="hat hi">f</span>·<span class="hat hi">d</span> ≥ cos(시야각 ÷ 2)',
    sym: [['<span class="hat hi">f</span>', '바라보는 방향을 정규화한 벡터'], ['<span class="hat hi">d</span>', '목표가 있는 방향을 정규화한 벡터'], ['시야각', '볼 수 있는 전체 각도']],
    use: 'AI가 플레이어를 볼 수 있는지, 등 뒤에서 공격했는지 확인합니다.',
    inp: [['fx', '바라보는 x', 1], ['fy', '바라보는 y', 0], ['tx', '목표 방향 x', 4], ['ty', '목표 방향 y', 3], ['fov', '시야각 (도)', 90]],
    run: ({ fx, fy, tx, ty, fov }) => { const lf = hyp(fx, fy), lt = hyp(tx, ty); if (lf < 1e-12 || lt < 1e-12) return { err: '두 방향 모두 크기가 0보다 커야 합니다.' }; const c = (fx * tx + fy * ty) / lf / lt, h = Math.cos(fov / 2 * D2R), inside = c >= h - 1e-12; return { s: [`<span class="hat hi">f</span> = (${fmt(fx / lf, 4)}, ${fmt(fy / lf, 4)}), <span class="hat hi">d</span> = (${fmt(tx / lt, 4)}, ${fmt(ty / lt, 4)})`, `<span class="hat hi">f</span>·<span class="hat hi">d</span> = ${big(c, 4)} (사잇각 ${fmt(Math.acos(clamp(c, -1, 1)) / D2R, 1)}°)`, `cos(${fmt(fov / 2)}°) = ${fmt(h, 4)}`, `${fmt(c, 4)} ${inside ? '≥' : '<'} ${fmt(h, 4)}이므로 ${inside ? '<b class="ok">시야 안</b>' : '<b class="bad">시야 밖</b>'}`], o: [['<span class="hat hi">f</span>·<span class="hat hi">d</span>', c]] }; },
    gen: () => { const [fx, fy] = pick([[1, 0], [0, 1], [-1, 0], [0, -1]]); let tx, ty; do { tx = rnd(-5, 5); ty = rnd(-5, 5); } while (!tx && !ty); return { fx, fy, tx, ty, fov: pick([60, 90, 120]) }; },
    viz: {
      eq: true, hint: '목표와 바라보는 방향을 끌어서 옮길 수 있습니다',
      b: v => { const m = Math.ceil(Math.max(3, Math.abs(v.tx), Math.abs(v.ty)) * 1.25); return [-m, m, -m, m]; },
      draw: (V, v, o) => { if (!o.length) return; const th = Math.atan2(v.fy, v.fx), h = v.fov / 2 * D2R, R = Math.max(hyp(v.tx, v.ty) * 1.15, 2), inside = o[0] >= Math.cos(h) - 1e-12, c = V.c; c.beginPath(); c.moveTo(V.X(0), V.Y(0)); c.arc(V.X(0), V.Y(0), R * V.sx, -(th + h), -(th - h)); c.closePath(); c.fillStyle = alpha(inside ? pal.ok : pal.a, .14); c.fill(); const L = hyp(v.fx, v.fy); vec(V, [0, 0], [v.fx / L * 1.5, v.fy / L * 1.5], pal.a, 'f', 3.5); V.line([0, 0], [v.tx, v.ty], pal.muted, 1.5, [4, 4]); V.dot([v.tx, v.ty], inside ? pal.ok : pal.bad, 10); V.text([v.tx, v.ty], inside ? '보임' : '안 보임', inside ? pal.ok : pal.bad, 10, -8, 13); V.dot([0, 0], pal.ink, 7); },
      at: (u, v) => { const [tx, ty] = swing([v.fx, v.fy], [v.tx, v.ty], smooth(u)); return { tx, ty }; },
      drag: [{ at: v => [v.tx, v.ty], set: (x, y) => ({ tx: r2(x), ty: r2(y) }) }, { at: v => { const L = hyp(v.fx, v.fy) || 1; return [v.fx / L * 1.5, v.fy / L * 1.5]; }, set: (x, y) => ({ fx: r2(x), fy: r2(y) }) }],
    },
  },
  {
    id: 'vops-4', ch: 'vops', t: '목표가 왼쪽인지 오른쪽인지', f: 'c = a<sub>x</sub>·b<sub>y</sub> − a<sub>y</sub>·b<sub>x</sub>',
    sym: [['a', '바라보는 방향'], ['b', '목표가 있는 방향'], ['c', '양수면 반시계 방향, 음수면 시계 방향']],
    use: 'AI가 어느 쪽으로 돌아야 하는지 정합니다. 언리얼은 X가 앞이고 Y가 오른쪽이라서 양수가 오른쪽을 뜻합니다.',
    inp: [['ax', 'a<sub>x</sub>', 1], ['ay', 'a<sub>y</sub>', 0], ['bx', 'b<sub>x</sub>', 2], ['by', 'b<sub>y</sub>', -3]],
    run: ({ ax, ay, bx, by }) => { const c = ax * by - ay * bx; return { s: [`c = ${fmt(ax)} × ${PN(by)} − ${PN(ay)} × ${PN(bx)}`, `= ${fmt(ax * by)} − ${PN(ay * bx)} = ${big(c)}`, c > 1e-9 ? '양수라서 목표가 왼쪽에 있음' : c < -1e-9 ? '음수라서 목표가 오른쪽에 있음' : '0이라서 목표가 정확히 앞이나 뒤에 있음'], o: [['c', c]] }; },
    gen: () => ({ ax: rnd(-4, 4), ay: rnd(-4, 4), bx: rnd(-5, 5), by: rnd(-5, 5) }),
    viz: {
      eq: true, hint: '목표와 바라보는 방향을 끌 수 있고, 파란 쪽이 왼쪽입니다',
      b: v => { const m = Math.ceil(Math.max(3, ...[v.ax, v.ay, v.bx, v.by].map(Math.abs)) * 1.25); return [-m, m, -m, m]; },
      draw: (V, v, [c]) => { const L = hyp(v.ax, v.ay); if (L > 1e-9) { const ux = v.ax / L, uy = v.ay / L, M = 40; V.poly([[-ux * M, -uy * M], [ux * M, uy * M], [ux * M - uy * M, uy * M + ux * M], [-ux * M - uy * M, -uy * M + ux * M]], alpha(pal.a, .1)); V.line([-ux * M, -uy * M], [ux * M, uy * M], alpha(pal.muted, .6), 1.5, [6, 4]); V.text([-uy * 2, ux * 2], '왼쪽, 양수', pal.a, -20, 4, 12); V.text([uy * 2, -ux * 2], '오른쪽, 음수', pal.b, -24, 4, 12); } vec(V, [0, 0], [v.ax, v.ay], pal.ink, 'a', 3.5); V.line([0, 0], [v.bx, v.by], pal.muted, 1.5, [4, 4]); V.dot([v.bx, v.by], c > 1e-9 ? pal.a : c < -1e-9 ? pal.b : pal.muted, 10); V.text([v.bx, v.by], `c = ${fmt(c)}`, pal.ink, 10, -8, 12); },
      at: turnB,
      drag: [{ at: v => [v.ax, v.ay], set: (x, y) => ({ ax: r2(x), ay: r2(y) }) }, { at: v => [v.bx, v.by], set: (x, y) => ({ bx: r2(x), by: r2(y) }) }],
    },
  },
  {
    id: 'vops-5', ch: 'vops', t: '한 방향으로 뻗은 길이 (투영)', f: 'p = (a·b) ÷ |b|',
    sym: [['a', '길이를 잴 벡터'], ['b', '기준이 되는 방향'], ['p', 'a가 b 방향으로 뻗은 길이']],
    use: '속도에서 경사면을 따라가는 성분을 구하거나 레일 위에서 얼마나 갔는지 구합니다.',
    inp: [['ax', 'a<sub>x</sub>', 3], ['ay', 'a<sub>y</sub>', 4], ['bx', 'b<sub>x</sub>', 1], ['by', 'b<sub>y</sub>', 0]],
    run: ({ ax, ay, bx, by }) => { const lb = hyp(bx, by); if (lb < 1e-12) return { err: 'b의 크기가 0이면 방향이 없습니다.' }; const d = ax * bx + ay * by, p = d / lb; return { s: [`a·b = ${fmt(ax)} × ${PN(bx)} + ${PN(ay)} × ${PN(by)} = ${fmt(d)}`, `|b| = ${fmt(lb, 4)}`, `p = ${fmt(d)} ÷ ${fmt(lb, 4)} = ${big(p)}`, `b 방향의 벡터로 적으면 (${fmt(p * bx / lb)}, ${fmt(p * by / lb)})`], o: [['p', p]] }; },
    gen: () => { let v; do { v = { ax: rnd(-5, 5), ay: rnd(-5, 5), bx: rnd(-4, 4), by: rnd(-4, 4) }; } while (isZero(v.bx, v.by)); return v; },
    viz: {
      eq: true, hint: '두 화살표를 끌 수 있고, 굵은 선이 b 방향으로 뻗은 길이입니다',
      b: v => { const m = Math.ceil(Math.max(3, ...[v.ax, v.ay, v.bx, v.by].map(Math.abs)) * 1.25); return [-m, m, -m, m]; },
      draw: (V, v, o) => { const lb = hyp(v.bx, v.by); if (lb > 1e-9 && o.length) { const p = o[0], f = [v.bx / lb * p, v.by / lb * p]; V.line([-v.bx / lb * 40, -v.by / lb * 40], [v.bx / lb * 40, v.by / lb * 40], alpha(pal.muted, .35), 1); V.line([v.ax, v.ay], f, pal.muted, 1.5, [4, 4]); V.line([0, 0], f, pal.r, 7); V.text(f, `${fmt(p, 2)}`, pal.r, 6, 18, 13); } vec(V, [0, 0], [v.bx, v.by], pal.b, 'b', 3); vec(V, [0, 0], [v.ax, v.ay], pal.a, 'a', 3.5); },
      at: turnB,
      drag: [{ at: v => [v.ax, v.ay], set: (x, y) => ({ ax: r2(x), ay: r2(y) }) }, { at: v => [v.bx, v.by], set: (x, y) => ({ bx: r2(x), by: r2(y) }) }],
    },
  },
  {
    id: 'vops-6', ch: 'vops', t: '벽을 따라 미끄러지는 속도', f: 'v′ = v − (v·<span class="hat">n</span>)·<span class="hat">n</span>',
    sym: [['v', '원래 속도'], ['<span class="hat">n</span>', '벽의 바깥쪽을 향하고 길이가 1인 법선'], ['v·<span class="hat">n</span>', '벽을 향해 들어가는 성분']],
    use: '캐릭터가 벽에 비스듬히 부딪혔을 때 멈추지 않고 벽을 따라 움직이게 합니다.',
    inp: [['vx', 'v<sub>x</sub>', 3], ['vy', 'v<sub>y</sub>', -4], ['nx', 'n<sub>x</sub>', 0], ['ny', 'n<sub>y</sub>', 1]],
    run: ({ vx, vy, nx, ny }) => { const ln = hyp(nx, ny); if (ln < 1e-12) return { err: '법선 n의 크기가 0보다 커야 합니다.' }; const hx = nx / ln, hy = ny / ln, d = vx * hx + vy * hy, rx = vx - d * hx, ry = vy - d * hy; return { s: [`<span class="hat">n</span> = (${fmt(hx, 4)}, ${fmt(hy, 4)})`, `v·<span class="hat">n</span> = ${fmt(d, 4)}${d > 0 ? ' (양수라서 이미 벽에서 멀어지는 중)' : ''}`, `v′<sub>x</sub> = ${fmt(vx)} − ${PN(d, 4)} × ${PN(hx, 4)} = ${big(rx)}`, `v′<sub>y</sub> = ${fmt(vy)} − ${PN(d, 4)} × ${PN(hy, 4)} = ${big(ry)}`], o: [['v′<sub>x</sub>', rx], ['v′<sub>y</sub>', ry]] }; },
    gen: () => { const [nx, ny] = pick([[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1]]); return { vx: rnd(-5, 5), vy: rnd(-5, 5), nx, ny }; },
    viz: {
      eq: true, hint: '속도 v와 법선 n을 끌 수 있고, 주황색이 미끄러지는 속도입니다',
      b: v => { const m = Math.ceil(Math.max(3, Math.abs(v.vx), Math.abs(v.vy)) * 1.3); return [-m, m, -m, m]; },
      draw: (V, v, o, T) => { const ln = hyp(v.nx, v.ny); if (ln < 1e-9 || !o.length) return; const hx = v.nx / ln, hy = v.ny / ln, M = 40; V.line([-hy * M, hx * M], [hy * M, -hx * M], pal.ink, 6); V.poly([[-hy * M, hx * M], [hy * M, -hx * M], [hy * M - hx * M, -hx * M - hy * M], [-hy * M - hx * M, hx * M - hy * M]], alpha(pal.muted, .18)); V.text([-hy * 2.2 - hx * .6, hx * 2.2 - hy * .6], '벽 안쪽', pal.muted, -20, 4, 11); vec(V, [0, 0], [hx * 1.5, hy * 1.5], pal.yc, 'n̂', 3); const d = v.vx * hx + v.vy * hy; vec(V, [-v.vx, -v.vy], [0, 0], pal.a, '', 3); V.text([-v.vx, -v.vy], 'v', pal.a, -14, -4, 13); vec(V, [0, 0], [o[0], o[1]], pal.b, "v′", 4); if (d < 0) { V.line([0, 0], [v.vx, v.vy], alpha(pal.a, .35), 2, [4, 4]); V.line([v.vx, v.vy], [o[0], o[1]], alpha(pal.muted, .8), 1.5, [3, 3]); } V.dot(T < 1 ? [-v.vx * (1 - T), -v.vy * (1 - T)] : [o[0] * (T - 1), o[1] * (T - 1)], pal.r, 9); },
      sec: () => 2,
      drag: [{ at: v => [-v.vx, -v.vy], set: (x, y) => ({ vx: r2(-x), vy: r2(-y) }) }, { at: v => { const L = hyp(v.nx, v.ny) || 1; return [v.nx / L * 1.5, v.ny / L * 1.5]; }, set: (x, y) => ({ nx: r2(x), ny: r2(y) }) }],
    },
  },
  {
    id: 'vops-7', ch: 'vops', t: '면의 법선 (외적)', f: 'a × b = (a<sub>y</sub>·b<sub>z</sub> − a<sub>z</sub>·b<sub>y</sub>,  a<sub>z</sub>·b<sub>x</sub> − a<sub>x</sub>·b<sub>z</sub>,  a<sub>x</sub>·b<sub>y</sub> − a<sub>y</sub>·b<sub>x</sub>)',
    sym: [['a, b', '면 위에 있는 두 변'], ['a × b', '두 변에 모두 수직이고 길이가 평행사변형의 넓이인 벡터']],
    use: '폴리곤이 향한 방향을 구해 조명과 충돌에 씁니다.',
    inp: [['ax', 'a<sub>x</sub>', 1], ['ay', 'a<sub>y</sub>', 0], ['az', 'a<sub>z</sub>', 0], ['bx', 'b<sub>x</sub>', 0], ['by', 'b<sub>y</sub>', 1], ['bz', 'b<sub>z</sub>', 0]],
    run: ({ ax, ay, az, bx, by, bz }) => { const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, L = hyp(cx, cy, cz); return { s: [`x = ${PN(ay)}×${PN(bz)} − ${PN(az)}×${PN(by)} = ${fmt(cx)}`, `y = ${PN(az)}×${PN(bx)} − ${PN(ax)}×${PN(bz)} = ${fmt(cy)}`, `z = ${PN(ax)}×${PN(by)} − ${PN(ay)}×${PN(bx)} = ${big(cz)}`, `a × b = (${fmt(cx)}, ${fmt(cy)}, ${fmt(cz)})`, `평행사변형의 넓이 ${fmt(L)}, 삼각형은 절반인 ${fmt(L / 2)}`], o: [['x 성분', cx], ['y 성분', cy], ['z 성분', cz], ['넓이 |a × b|', L]] }; },
    ask: 2, gen: () => ({ ax: rnd(-3, 3), ay: rnd(-3, 3), az: rnd(-3, 3), bx: rnd(-3, 3), by: rnd(-3, 3), bz: rnd(-3, 3) }),
    viz: {
      eq: true, hint: '비스듬히 본 3D 그림이고, 초록색이 a × b입니다',
      b: v => { const ps = [[v.ax, v.ay, v.az], [v.bx, v.by, v.bz], [v.ay * v.bz - v.az * v.by, v.az * v.bx - v.ax * v.bz, v.ax * v.by - v.ay * v.bx], [2, 0, 0], [0, 2, 0], [0, 0, 2]].map(p3); return box2(ps.map(p => p[0]), ps.map(p => p[1]), .8, 4); },
      draw: (V, v, o) => { const a = [v.ax, v.ay, v.az], b = [v.bx, v.by, v.bz], cr = [o[0], o[1], o[2]]; axes3(V, 2); V.poly([[0, 0, 0], a, [a[0] + b[0], a[1] + b[1], a[2] + b[2]], b].map(p3), alpha(pal.r, .18), alpha(pal.r, .5), 1); vec(V, [0, 0], p3(a), pal.a, 'a', 3.5); vec(V, [0, 0], p3(b), pal.b, 'b', 3.5); vec(V, [0, 0], p3(cr), pal.yc, 'a × b', 4); V.label(`평행사변형의 넓이 ${fmt(o[3], 2)}`, pal.r); },
      at: (u, v) => { const [bx, by, bz] = swing([v.ax, v.ay, v.az], [v.bx, v.by, v.bz], smooth(u)); return { bx, by, bz }; },
    },
  },
  {
    id: 'vops-8', ch: 'vops', t: '세 점으로 만든 삼각형의 넓이', f: 'S = |(B − A) × (C − A)| ÷ 2',
    sym: [['A, B, C', '세 꼭짓점'], ['×', '2D 외적 u<sub>x</sub>·v<sub>y</sub> − u<sub>y</sub>·v<sub>x</sub>']],
    use: '메시의 겉넓이를 구하거나 클릭한 점이 삼각형 안에 있는지 확인합니다.',
    inp: [['ax', 'A의 x', 0], ['ay', 'A의 y', 0], ['bx', 'B의 x', 4], ['by', 'B의 y', 0], ['cx', 'C의 x', 0], ['cy', 'C의 y', 3]],
    run: ({ ax, ay, bx, by, cx, cy }) => { const ux = bx - ax, uy = by - ay, vx = cx - ax, vy = cy - ay, cr = ux * vy - uy * vx, S = Math.abs(cr) / 2; return { s: [`B − A = (${fmt(ux)}, ${fmt(uy)}), C − A = (${fmt(vx)}, ${fmt(vy)})`, `외적 = ${fmt(ux)} × ${PN(vy)} − ${PN(uy)} × ${PN(vx)} = ${fmt(cr)}`, `S = |${fmt(cr)}| ÷ 2 = ${big(S)}`, cr > 0 ? '외적이 양수라서 A, B, C가 반시계 방향' : cr < 0 ? '외적이 음수라서 A, B, C가 시계 방향' : '세 점이 한 직선 위에 있음'], o: [['넓이 S', S]] }; },
    gen: () => ({ ax: rnd(-3, 3), ay: rnd(-3, 3), bx: rnd(-3, 5), by: rnd(-3, 5), cx: rnd(-3, 5), cy: rnd(-3, 5) }),
    viz: {
      eq: true, hint: '세 꼭짓점을 끌 수 있고, 파란색이면 반시계 방향입니다',
      b: v => box2([v.ax, v.bx, v.cx], [v.ay, v.by, v.cy], 1, 4),
      draw: (V, v, [S]) => { const cr = (v.bx - v.ax) * (v.cy - v.ay) - (v.by - v.ay) * (v.cx - v.ax), col = cr >= 0 ? pal.a : pal.b; V.poly([[v.ax, v.ay], [v.bx, v.by], [v.cx, v.cy]], alpha(col, .2), col, 2.5); [['A', v.ax, v.ay], ['B', v.bx, v.by], ['C', v.cx, v.cy]].forEach(([n, x, y]) => { V.dot([x, y], pal.ink, 7); V.text([x, y], n, pal.ink, 8, -8, 13); }); V.text([(v.ax + v.bx + v.cx) / 3, (v.ay + v.by + v.cy) / 3], `S = ${fmt(S, 2)}`, col, -20, 4, 13); },
      from: v => ({ cx: (v.ax + v.bx) / 2, cy: (v.ay + v.by) / 2 }),
      drag: [['a', 'ax', 'ay'], ['b', 'bx', 'by'], ['c', 'cx', 'cy']].map(([, kx, ky]) => ({ at: v => [v[kx], v[ky]], set: (x, y) => ({ [kx]: r2(x), [ky]: r2(y) }) })),
    },
  },
  // ---------- 행렬의 기본 ----------
  {
    id: 'matrix-1', ch: 'matrix', t: '2×2 행렬의 곱', f: 'AB = [a·e + b·g   a·f + b·h;  c·e + d·g   c·f + d·h]',
    sym: [['한 칸의 값', '앞 행렬의 행과 뒤 행렬의 열을 내적한 값'], ['순서', 'AB를 벡터에 곱하면 B가 먼저 적용됨']],
    use: '변환 두 개를 하나로 합쳐 두면 꼭짓점마다 한 번만 곱하면 됩니다.',
    inp: [['a', 'A₁₁', 1], ['b', 'A₁₂', 2], ['c', 'A₂₁', 3], ['d', 'A₂₂', 4], ['e', 'B₁₁', 0], ['f', 'B₁₂', 1], ['g', 'B₂₁', 1], ['h', 'B₂₂', 0]],
    run: ({ a, b, c, d, e, f, g, h }) => { const r = [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h]; return { s: [`1행 1열 = ${fmt(a)}×${PN(e)} + ${PN(b)}×${PN(g)} = ${big(r[0])}`, `1행 2열 = ${fmt(a)}×${PN(f)} + ${PN(b)}×${PN(h)} = ${fmt(r[1])}`, `2행 1열 = ${fmt(c)}×${PN(e)} + ${PN(d)}×${PN(g)} = ${fmt(r[2])}`, `2행 2열 = ${fmt(c)}×${PN(f)} + ${PN(d)}×${PN(h)} = ${fmt(r[3])}`, `AB = [${fmt(r[0])}  ${fmt(r[1])};  ${fmt(r[2])}  ${fmt(r[3])}]`], o: [['1행 1열', r[0]], ['1행 2열', r[1]], ['2행 1열', r[2]], ['2행 2열', r[3]]] }; },
    gen: () => ({ a: rnd(-3, 4), b: rnd(-3, 4), c: rnd(-3, 4), d: rnd(-3, 4), e: rnd(-3, 4), f: rnd(-3, 4), g: rnd(-3, 4), h: rnd(-3, 4) }),
    viz: {
      eq: true, hint: '회색 정사각형에 B를 적용하면 주황색, 이어서 A를 적용하면 파란색입니다',
      b: v => { const B = [v.e, v.f, v.g, v.h], A = [v.a, v.b, v.c, v.d], M = [A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3], A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3]], pts = [[0, 0], [1, 0], [0, 1], [1, 1], [B[0], B[2]], [B[1], B[3]], [B[0] + B[1], B[2] + B[3]], [M[0], M[2]], [M[1], M[3]], [M[0] + M[1], M[2] + M[3]]]; return box2(pts.map(p => p[0]), pts.map(p => p[1]), .6, 3); },
      draw: (V, v, o) => { const sq = (i, j) => [[0, 0], i, [i[0] + j[0], i[1] + j[1]], j]; V.poly(sq([1, 0], [0, 1]), alpha(pal.muted, .15), pal.muted, 1.5); V.poly(sq([v.e, v.g], [v.f, v.h]), alpha(pal.b, .1), pal.b, 2, [5, 4]); V.poly(sq([o[0], o[2]], [o[1], o[3]]), alpha(pal.a, .18), pal.a, 2.5); vec(V, [0, 0], [o[0], o[2]], pal.xc, 'AB 1열', 3); vec(V, [0, 0], [o[1], o[3]], pal.yc, 'AB 2열', 3); },
      at: (u, v) => { const s = smooth(u * 2), r = smooth(u * 2 - 1); return { e: lp(1, v.e, s), f: v.f * s, g: v.g * s, h: lp(1, v.h, s), a: lp(1, v.a, r), b: v.b * r, c: v.c * r, d: lp(1, v.d, r) }; },
    },
  },
  // ---------- 행렬과 벡터의 곱 ----------
  {
    id: 'xform-1', ch: 'xform', t: '행렬로 점 옮기기', f: 'M·v = (a·x + b·y,  c·x + d·y)',
    sym: [['(a, c)', 'x축의 단위벡터가 옮겨 간 자리'], ['(b, d)', 'y축의 단위벡터가 옮겨 간 자리'], ['(x, y)', '옮길 점']],
    use: '스프라이트를 돌리거나 늘이고, 셰이더에서 mul(M, v)로 정점을 옮깁니다.',
    inp: [['a', 'a', 0], ['b', 'b', -1], ['c', 'c', 1], ['d', 'd', 0], ['x', 'x', 2], ['y', 'y', 1]],
    run: ({ a, b, c, d, x, y }) => { const X = a * x + b * y, Y = c * x + d * y; return { s: [`x′ = a·x + b·y = ${fmt(a)}×${PN(x)} + ${PN(b)}×${PN(y)} = ${big(X)}`, `y′ = c·x + d·y = ${fmt(c)}×${PN(x)} + ${PN(d)}×${PN(y)} = ${big(Y)}`], o: [["x′", X], ["y′", Y]] }; },
    gen: () => ({ a: rnd(-2, 3), b: rnd(-2, 3), c: rnd(-2, 3), d: rnd(-2, 3), x: rnd(-4, 4), y: rnd(-4, 4) }),
    viz: {
      eq: true, hint: '두 열의 끝과 회색 점 v를 끌어서 옮길 수 있습니다',
      b: v => { const pts = [[v.a, v.c], [v.b, v.d], [v.x, v.y], [v.a * v.x + v.b * v.y, v.c * v.x + v.d * v.y], [1, 1]]; return box2(pts.map(p => p[0]), pts.map(p => p[1]), .8, 4); },
      draw: (V, v, o) => { for (let k = -3; k <= 3; k++) { V.line([v.a * k - v.b * 4, v.c * k - v.d * 4], [v.a * k + v.b * 4, v.c * k + v.d * 4], alpha(pal.a, .18), 1); V.line([v.b * k - v.a * 4, v.d * k - v.c * 4], [v.b * k + v.a * 4, v.d * k + v.c * 4], alpha(pal.a, .18), 1); } V.poly([[0, 0], [v.a, v.c], [v.a + v.b, v.c + v.d], [v.b, v.d]], alpha(pal.a, .14)); vec(V, [0, 0], [v.a, v.c], pal.xc, '1열', 3); vec(V, [0, 0], [v.b, v.d], pal.yc, '2열', 3); V.dot([v.x, v.y], pal.muted, 7); V.text([v.x, v.y], 'v', pal.muted, 8, -6, 13); V.line([v.x, v.y], [o[0], o[1]], alpha(pal.muted, .6), 1.5, [4, 4]); V.dot([o[0], o[1]], pal.b, 9); V.text([o[0], o[1]], `M·v (${fmt(o[0], 2)}, ${fmt(o[1], 2)})`, pal.b, 10, -8, 12); },
      from: () => ({ a: 1, b: 0, c: 0, d: 1 }),
      drag: [{ at: v => [v.a, v.c], set: (x, y) => ({ a: r2(x), c: r2(y) }) }, { at: v => [v.b, v.d], set: (x, y) => ({ b: r2(x), d: r2(y) }) }, { at: v => [v.x, v.y], set: (x, y) => ({ x: r2(x), y: r2(y) }) }],
    },
  },
  {
    id: 'xform-2', ch: 'xform', t: '점을 θ만큼 돌리기', f: '(x′, y′) = (x·cos θ − y·sin θ,  x·sin θ + y·cos θ)',
    sym: [['θ', '반시계 방향으로 돌린 각도']],
    use: '물체를 원점 둘레로 돌리거나 산탄이 퍼지는 방향을 만듭니다.',
    inp: [['x', 'x', 2], ['y', 'y', 1], ['th', '각도 θ (도)', 90]],
    run: ({ x, y, th }) => { const a = th * D2R, c = Math.cos(a), s = Math.sin(a), X = x * c - y * s, Y = x * s + y * c; return { s: [`cos ${fmt(th)}° = ${fmt(c, 4)}, sin ${fmt(th)}° = ${fmt(s, 4)}`, `x′ = ${fmt(x)}×${PN(c, 4)} − ${PN(y)}×${PN(s, 4)} = ${big(X)}`, `y′ = ${fmt(x)}×${PN(s, 4)} + ${PN(y)}×${PN(c, 4)} = ${big(Y)}`, `원점까지의 거리는 ${fmt(hyp(X, Y))}로 그대로`], o: [["x′", X], ["y′", Y]] }; },
    gen: () => ({ x: rnd(-4, 4), y: rnd(-4, 4), th: pick([30, 45, 60, 90, 120, 180, 270]) }),
    viz: {
      eq: true, hint: '회색 점을 끌 수 있고, 작은 점이 0°에서 θ까지 돕니다',
      b: v => { const m = Math.ceil(Math.max(2, hyp(v.x, v.y)) * 1.3); return [-m, m, -m, m]; },
      draw: (V, v, o, T) => { const r = hyp(v.x, v.y), a0 = Math.atan2(v.y, v.x), u = T / 1.8 * v.th * D2R; V.poly(Array.from({ length: 97 }, (_, i) => [r * Math.cos(i / 96 * TAU), r * Math.sin(i / 96 * TAU)]), null, pal.grid2, 1.5, [4, 4]); vec(V, [0, 0], [v.x, v.y], pal.muted, '', 2.5); vec(V, [0, 0], [o[0], o[1]], pal.a, '', 3.5); V.arc(r * .35, a0, a0 + v.th * D2R, pal.r, `${fmt(v.th)}°`); V.dot([v.x, v.y], pal.muted, 8); V.dot([o[0], o[1]], pal.a, 8); V.text([o[0], o[1]], `(${fmt(o[0], 2)}, ${fmt(o[1], 2)})`, pal.a, 8, -8, 12); V.dot([r * Math.cos(a0 + u), r * Math.sin(a0 + u)], pal.b, 5); },
      sec: () => 1.8,
      drag: [{ at: v => [v.x, v.y], set: (x, y) => ({ x: r2(x), y: r2(y) }) }],
    },
  },
  {
    id: 'xform-3', ch: 'xform', t: '행렬식', f: 'det = a·d − b·c',
    sym: [['|det|', '넓이가 바뀐 배율'], ['det < 0', '뒤집힌 변환'], ['det = 0', '한 직선으로 눌려 되돌릴 수 없는 변환']],
    use: '음수 스케일로 뒤집힌 메시인지, 역행렬을 구할 수 있는 행렬인지 확인합니다.',
    inp: [['a', 'a', 2], ['b', 'b', 1], ['c', 'c', 0], ['d', 'd', 3]],
    run: ({ a, b, c, d }) => { const D = a * d - b * c; return { s: [`det = ${fmt(a)}×${PN(d)} − ${PN(b)}×${PN(c)} = ${fmt(a * d)} − ${PN(b * c)} = ${big(D)}`, Math.abs(D) < 1e-12 ? '0이라서 되돌릴 수 없는 변환' : `넓이가 ${fmt(Math.abs(D))}배가 됨${D < 0 ? ', 음수라서 뒤집힘' : ''}`], o: [['det', D]] }; },
    gen: () => ({ a: rnd(-3, 4), b: rnd(-3, 4), c: rnd(-3, 4), d: rnd(-3, 4) }),
    viz: {
      eq: true, hint: '두 열의 끝을 끌 수 있고, 뒤집히면 주황색으로 바뀝니다',
      b: v => { const pts = [[v.a, v.c], [v.b, v.d], [v.a + v.b, v.c + v.d], [1, 1]]; return box2(pts.map(p => p[0]), pts.map(p => p[1]), .8, 3); },
      draw: (V, v, [D]) => { const col = D < -1e-9 ? pal.b : Math.abs(D) < 1e-9 ? pal.bad : pal.a; V.poly([[0, 0], [1, 0], [1, 1], [0, 1]], alpha(pal.muted, .15), pal.muted, 1.5, [4, 4]); V.poly([[0, 0], [v.a, v.c], [v.a + v.b, v.c + v.d], [v.b, v.d]], alpha(col, .22), col, 2.5); vec(V, [0, 0], [v.a, v.c], pal.xc, '1열', 3); vec(V, [0, 0], [v.b, v.d], pal.yc, '2열', 3); V.text([(v.a + v.b) / 2, (v.c + v.d) / 2], `넓이 × ${fmt(D, 2)}`, col, -30, 4, 13); },
      from: () => ({ a: 1, b: 0, c: 0, d: 1 }),
      drag: [{ at: v => [v.a, v.c], set: (x, y) => ({ a: r2(x), c: r2(y) }) }, { at: v => [v.b, v.d], set: (x, y) => ({ b: r2(x), d: r2(y) }) }],
    },
  },
  // ---------- 기저와 좌표계 ----------
  {
    id: 'basis-1', ch: 'basis', t: '다른 기준에서 읽은 좌표', f: 'a = (P × v) ÷ (u × v),  b = (u × P) ÷ (u × v)',
    sym: [['u, v', '새 기준이 되는 두 벡터'], ['P', '원래 기준에서 적은 점'], ['a, b', 'P = a·u + b·v를 만족하는 두 수'], ['×', '2D 외적 u<sub>x</sub>·v<sub>y</sub> − u<sub>y</sub>·v<sub>x</sub>']],
    use: '기울어진 격자나 마름모 타일에서 마우스가 가리키는 칸을 찾습니다.',
    inp: [['ux', 'u<sub>x</sub>', 2], ['uy', 'u<sub>y</sub>', 1], ['vx', 'v<sub>x</sub>', -1], ['vy', 'v<sub>y</sub>', 2], ['px', 'P의 x', 3], ['py', 'P의 y', 4]],
    run: ({ ux, uy, vx, vy, px, py }) => {
      const D = ux * vy - uy * vx; if (Math.abs(D) < 1e-12) return { err: 'u와 v가 나란하면 좌표를 하나로 정할 수 없습니다.' };
      const p = px * vy - py * vx, q = ux * py - uy * px;
      return { s: [`u × v = ${fmt(ux)} × ${PN(vy)} − ${PN(uy)} × ${PN(vx)} = ${fmt(D)}`, `P × v = ${fmt(p)}, u × P = ${fmt(q)}`, `a = ${fmt(p)} ÷ ${PN(D)} = ${big(p / D)}`, `b = ${fmt(q)} ÷ ${PN(D)} = ${big(q / D)}`], o: [['a', p / D], ['b', q / D]] };
    },
    gen: () => { let v; do { v = { ux: rnd(-3, 3), uy: rnd(-3, 3), vx: rnd(-3, 3), vy: rnd(-3, 3), px: rnd(-5, 5), py: rnd(-5, 5) }; } while (v.ux * v.vy === v.uy * v.vx); return v; },
    viz: {
      eq: true, hint: 'u, v, P를 끌어서 옮길 수 있습니다',
      b: (v, [a]) => box2([v.ux, v.vx, v.px, (a || 0) * v.ux], [v.uy, v.vy, v.py, (a || 0) * v.uy], .8, 4),
      draw: (V, v, o) => {
        const m = [o[0] * v.ux, o[0] * v.uy];
        if (o.length) {
          for (let k = -12; k <= 12; k++) { V.line([k * v.ux - 12 * v.vx, k * v.uy - 12 * v.vy], [k * v.ux + 12 * v.vx, k * v.uy + 12 * v.vy], alpha(pal.a, .22), 1); V.line([k * v.vx - 12 * v.ux, k * v.vy - 12 * v.uy], [k * v.vx + 12 * v.ux, k * v.vy + 12 * v.uy], alpha(pal.a, .22), 1); }
          V.line([0, 0], m, alpha(pal.xc, .55), 7); V.line(m, [v.px, v.py], alpha(pal.yc, .55), 7);
        }
        vec(V, [0, 0], [v.ux, v.uy], pal.xc, 'u', 3); vec(V, [0, 0], [v.vx, v.vy], pal.yc, 'v', 3);
        V.dot([v.px, v.py], pal.b, 9); if (o.length) V.text([v.px, v.py], `P = ${fmt(o[0], 2)}u + ${PN(o[1], 2)}v`, pal.b, 10, -10, 13);
      },
      at: (u, v) => { const D = v.ux * v.vy - v.uy * v.vx, a = (v.px * v.vy - v.py * v.vx) / D * smooth(u * 2), b = (v.ux * v.py - v.uy * v.px) / D * smooth(u * 2 - 1); return { px: a * v.ux + b * v.vx, py: a * v.uy + b * v.vy }; },
      drag: [['ux', 'uy'], ['vx', 'vy'], ['px', 'py']].map(([kx, ky]) => ({ at: v => [v[kx], v[ky]], set: (x, y) => ({ [kx]: r2(x), [ky]: r2(y) }) })),
    },
  },
  {
    id: 'basis-2', ch: 'basis', t: '내 기준의 방향을 월드로', f: 'D = 앞·F + 오른쪽·R,  F = (cos θ, sin θ),  R = (−sin θ, cos θ)',
    sym: [['F, R', '내가 보는 앞과 오른쪽을 월드에서 적은 단위벡터'], ['θ', 'yaw. 위에서 볼 때 시계 방향이 양수'], ['D', '월드에서 적은 방향']],
    use: 'W와 D 키로 받은 입력을 카메라가 보는 방향에 맞춰 캐릭터가 움직일 방향으로 바꿉니다.',
    inp: [['f', '앞', 1], ['r', '오른쪽', 1], ['th', 'yaw θ (도)', 30]],
    run: ({ f, r, th }) => { const c = Math.cos(th * D2R), s = Math.sin(th * D2R), x = f * c - r * s, y = f * s + r * c; return { s: [`F = (${fmt(c, 4)}, ${fmt(s, 4)}), R = (${fmt(-s, 4)}, ${fmt(c, 4)})`, `D<sub>x</sub> = ${fmt(f)} × ${PN(c, 4)} + ${PN(r)} × ${PN(-s, 4)} = ${big(x)}`, `D<sub>y</sub> = ${fmt(f)} × ${PN(s, 4)} + ${PN(r)} × ${PN(c, 4)} = ${big(y)}`], o: [['D<sub>x</sub>', x], ['D<sub>y</sub>', y]] }; },
    gen: () => ({ f: pick([1, 2, -1]), r: pick([0, 1, -1, 2]), th: pick([30, 45, 60, 90, 120, -30, -90]) }),
    viz: {
      eq: true, xl: 'Y', yl: 'X', hint: '위에서 본 그림이라 X가 위쪽, Y가 오른쪽입니다. 파란 화살표 끝을 끌 수 있습니다',
      b: v => { const m = Math.max(1.5, hyp(v.f, v.r) * 1.3); return [-m, m, -m, m]; },
      draw: (V, v, o) => {
        const c = Math.cos(v.th * D2R), s = Math.sin(v.th * D2R), F = [c, s], m = [v.f * c, v.f * s], L = hyp(v.f, v.r);
        V.line([0, 0], top([L * 1.2, 0]), alpha(pal.muted, .7), 1.5, [5, 4]); V.arc(.4, Math.PI / 2, Math.PI / 2 - v.th * D2R, pal.r, `${fmt(v.th)}°`);
        V.line([0, 0], top(m), alpha(pal.xc, .5), 6); V.line(top(m), top(o), alpha(pal.yc, .5), 6);
        vec(V, [0, 0], top(F), pal.xc, 'F 앞', 3); vec(V, [0, 0], top([-s, c]), pal.yc, 'R 오른쪽', 3); vec(V, [0, 0], top(o), pal.a, 'D', 4); V.dot([0, 0], pal.ink, 6);
      },
      at: (u, v) => ({ th: (v.th || 360) * smooth(u) }),
      drag: [{ at: (v, o) => top(o), set: (y, x, v) => { const c = Math.cos(v.th * D2R), s = Math.sin(v.th * D2R); return { f: r2(x * c + y * s), r: r2(y * c - x * s) }; } }],
    },
  },
  // ---------- 역행렬 ----------
  {
    id: 'inverse-1', ch: 'inverse', t: '2×2 역행렬', f: 'A⁻¹ = [d  −b;  −c  a] ÷ (a·d − b·c)',
    sym: [['[a b; c d]', '되돌리려는 행렬 A'], ['a·d − b·c', 'A의 행렬식. 0이면 역행렬이 없음'], ['A⁻¹', 'A를 적용한 결과를 원래대로 되돌리는 행렬']],
    use: '월드 좌표를 액터 기준의 좌표로 바꾸거나 화면에서 누른 자리를 월드로 되돌릴 때 씁니다.',
    inp: [['a', 'a', 2], ['b', 'b', 1], ['c', 'c', 0], ['d', 'd', 2]],
    run: ({ a, b, c, d }) => {
      const D = a * d - b * c; if (Math.abs(D) < 1e-12) return { err: '행렬식이 0이라 역행렬이 없습니다.' };
      const r = [d / D, -b / D, -c / D, a / D];
      return { s: [`det = ${fmt(a)} × ${PN(d)} − ${PN(b)} × ${PN(c)} = ${fmt(D)}`, `1행 1열 = ${fmt(d)} ÷ ${PN(D)} = ${big(r[0])}`, `1행 2열 = ${fmt(-b)} ÷ ${PN(D)} = ${fmt(r[1])}`, `2행 1열 = ${fmt(-c)} ÷ ${PN(D)} = ${fmt(r[2])}`, `2행 2열 = ${fmt(a)} ÷ ${PN(D)} = ${fmt(r[3])}`], o: [['1행 1열', r[0]], ['1행 2열', r[1]], ['2행 1열', r[2]], ['2행 2열', r[3]]] };
    },
    gen: () => { let v; do { v = { a: rnd(-3, 4), b: rnd(-3, 4), c: rnd(-3, 4), d: rnd(-3, 4) }; } while (!v.d || v.a * v.d === v.b * v.c); return v; },
    viz: {
      eq: true, hint: '재생하면 회색 정사각형에 A를 적용한 다음 A⁻¹로 되돌립니다. A의 두 열을 끌 수 있습니다',
      b: (v, o) => box2([1, v.a, v.b, v.a + v.b, o[0] || 0, o[1] || 0], [1, v.c, v.d, v.c + v.d, o[2] || 0, o[3] || 0], .7, 3),
      draw: (V, v, o, t) => {
        const w = smooth(t / 1.5) - smooth(t / 1.5 - 1), i = [lp(1, v.a, w), lp(0, v.c, w)], j = [lp(0, v.b, w), lp(1, v.d, w)];
        V.poly(quad([1, 0], [0, 1]), alpha(pal.muted, .15), pal.muted, 1.5, [4, 4]); V.poly(quad([v.a, v.c], [v.b, v.d]), alpha(pal.a, .12), pal.a, 1.5, [5, 4]);
        if (o.length) { vec(V, [0, 0], [o[0], o[2]], alpha(pal.b, .9), 'A⁻¹ 1열', 2.5); vec(V, [0, 0], [o[1], o[3]], alpha(pal.b, .9), 'A⁻¹ 2열', 2.5); }
        vec(V, [0, 0], [v.a, v.c], pal.xc, 'A 1열', 3); vec(V, [0, 0], [v.b, v.d], pal.yc, 'A 2열', 3);
        if (o.length) V.poly(quad(i, j), alpha(pal.r, .22), pal.r, 2.5);
      },
      sec: () => 3,
      drag: [{ at: v => [v.a, v.c], set: (x, y) => ({ a: r2(x), c: r2(y) }) }, { at: v => [v.b, v.d], set: (x, y) => ({ b: r2(x), d: r2(y) }) }],
    },
  },
  {
    id: 'inverse-2', ch: 'inverse', t: '연립방정식의 해', f: 'x = (e·d − b·f) ÷ det,  y = (a·f − e·c) ÷ det',
    sym: [['a·x + b·y = e', '첫 번째 식'], ['c·x + d·y = f', '두 번째 식'], ['det', 'a·d − b·c. 0이면 해를 하나로 정할 수 없음']],
    use: '두 직선이 만나는 자리나 두 조건을 모두 만족하는 값을 구합니다.',
    inp: [['a', 'a', 2], ['b', 'b', 1], ['c', 'c', 1], ['d', 'd', -1], ['e', 'e', 5], ['f', 'f', 1]],
    run: ({ a, b, c, d, e, f }) => {
      const D = a * d - b * c; if (Math.abs(D) < 1e-12) return { err: 'det가 0이라 두 직선이 나란합니다. 해가 없거나 셀 수 없이 많습니다.' };
      const p = e * d - b * f, q = a * f - e * c;
      return { s: [`det = ${fmt(a)} × ${PN(d)} − ${PN(b)} × ${PN(c)} = ${fmt(D)}`, `x = (${fmt(e)} × ${PN(d)} − ${PN(b)} × ${PN(f)}) ÷ ${PN(D)} = ${big(p / D)}`, `y = (${fmt(a)} × ${PN(f)} − ${PN(e)} × ${PN(c)}) ÷ ${PN(D)} = ${big(q / D)}`], o: [['x', p / D], ['y', q / D]] };
    },
    gen: () => { let v; do { v = { a: rnd(-3, 4), b: rnd(-3, 4), c: rnd(-3, 4), d: rnd(-3, 4) }; } while (v.a * v.d === v.b * v.c); const x = rnd(-4, 4), y = rnd(-4, 4); return { ...v, e: v.a * x + v.b * y, f: v.c * x + v.d * y }; },
    viz: {
      eq: true, hint: '두 직선이 만나는 점이 해입니다. 점을 끌면 e와 f가 바뀝니다',
      b: (v, o) => { const m = Math.ceil(Math.max(3, Math.abs(o[0] || 0), Math.abs(o[1] || 0)) * 1.4); return [-m, m, -m, m]; },
      draw: (V, v, o) => {
        const ln = (p, q, k, col, name) => { const n = p * p + q * q; if (n < 1e-12) return; const c = [p * k / n, q * k / n], L = 60 / Math.sqrt(n); V.line([c[0] - q * L, c[1] + p * L], [c[0] + q * L, c[1] - p * L], col, 3); if (!o.length) return V.text(c, name, col, 8, -8, 12);
          // 이름은 만나는 점에서 떨어진, 화면 가운데에 가까운 쪽에 적는다
          const s = Math.max(3, Math.abs(o[0]), Math.abs(o[1])) * .7 / Math.sqrt(n), far = P => Math.max(Math.abs(P[0]), Math.abs(P[1]));
          V.text([[o[0] - q * s, o[1] + p * s], [o[0] + q * s, o[1] - p * s]].sort((A, B) => far(A) - far(B))[0], name, col, 10, 4, 12); };
        ln(v.a, v.b, v.e, pal.a, '첫 번째 식'); ln(v.c, v.d, v.f, pal.b, '두 번째 식');
        if (o.length) { V.line([o[0], 0], o, pal.muted, 1.5, [4, 4]); V.line([0, o[1]], o, pal.muted, 1.5, [4, 4]); V.dot(o, pal.r, 9); V.text(o, `(${fmt(o[0], 2)}, ${fmt(o[1], 2)})`, pal.r, 12, 18, 13); }
      },
      at: (u, v) => ({ e: v.e * smooth(u * 2), f: v.f * smooth(u * 2 - 1) }),
      drag: [{ at: (v, o) => o, set: (x, y, v) => ({ e: r2(v.a * x + v.b * y), f: r2(v.c * x + v.d * y) }) }],
    },
  },
  // ---------- 아핀 공간과 w ----------
  {
    id: 'affine-1', ch: 'affine', t: 'w가 있는 변환', f: '(x′, y′) = (x·cos θ − y·sin θ + T<sub>x</sub>·w,  x·sin θ + y·cos θ + T<sub>y</sub>·w)',
    sym: [['w', '점이면 1, 방향이면 0'], ['T', '옮길 거리'], ['θ', '돌릴 각도']],
    use: '위치는 옮기고 방향은 돌리기만 합니다. 언리얼에서는 TransformPosition과 TransformVector로 나뉘어 있습니다.',
    inp: [['x', 'x', 2], ['y', 'y', 1], ['w', 'w', 1], ['th', '각도 θ (도)', 90], ['tx', 'T<sub>x</sub>', 3], ['ty', 'T<sub>y</sub>', 1]],
    run: ({ x, y, w, th, tx, ty }) => { const c = Math.cos(th * D2R), s = Math.sin(th * D2R), p = x * c - y * s, q = x * s + y * c; return { s: [`돌린 값 (${fmt(p)}, ${fmt(q)})`, `x′ = ${fmt(p)} + ${PN(tx)} × ${PN(w)} = ${big(p + tx * w)}`, `y′ = ${fmt(q)} + ${PN(ty)} × ${PN(w)} = ${big(q + ty * w)}`].concat(w === 0 ? ['w가 0이라 T가 더해지지 않음'] : []), o: [['x′', p + tx * w], ['y′', q + ty * w]] }; },
    gen: () => ({ x: rnd(-4, 4), y: rnd(-4, 4), w: pick([0, 1, 1]), th: pick([0, 90, 180, -90, 45]), tx: rnd(-5, 5), ty: rnd(-5, 5) }),
    viz: {
      eq: true, hint: '회색 점을 끌 수 있고, w를 0으로 바꾸면 빨간 화살표가 사라집니다',
      b: (v, o) => { const r = hyp(v.x, v.y); return box2([-r, r, o[0] || 0], [-r, r, o[1] || 0], .5, 4); },
      draw: (V, v, o) => {
        const c = Math.cos(v.th * D2R), s = Math.sin(v.th * D2R), p = [v.x * c - v.y * s, v.x * s + v.y * c], a0 = Math.atan2(v.y, v.x), r = hyp(v.x, v.y);
        vec(V, [0, 0], [v.x, v.y], pal.muted, '', 2.5); V.dot([v.x, v.y], pal.muted, 8); V.arc(r * .4, a0, a0 + v.th * D2R, pal.yc, `${fmt(v.th)}°`);
        vec(V, [0, 0], p, pal.a, '', 3); vec(V, p, o, pal.r, v.w ? 'T·w' : '', 3); V.dot(o, pal.b, 9); V.text(o, `(${fmt(o[0], 2)}, ${fmt(o[1], 2)})`, pal.b, 10, -10, 13);
      },
      at: (u, v) => ({ th: v.th * smooth(u * 2), tx: v.tx * smooth(u * 2 - 1), ty: v.ty * smooth(u * 2 - 1) }),
      drag: [{ at: v => [v.x, v.y], set: (x, y) => ({ x: r2(x), y: r2(y) }) }],
    },
  },
  {
    id: 'affine-2', ch: 'affine', t: '무게중심 좌표', f: 'P = α·A + β·B + γ·C,  α + β + γ = 1',
    sym: [['α', '삼각형 PBC의 넓이 ÷ 삼각형 ABC의 넓이'], ['β', '삼각형 PCA의 넓이 ÷ 삼각형 ABC의 넓이'], ['γ', '삼각형 PAB의 넓이 ÷ 삼각형 ABC의 넓이']],
    use: '삼각형 안의 한 점에서 세 꼭짓점의 UV와 색을 섞고, 세 값이 모두 0 이상인지 보고 점이 삼각형 안에 있는지 확인합니다.',
    inp: [['ax', 'A의 x', 0], ['ay', 'A의 y', 0], ['bx', 'B의 x', 4], ['by', 'B의 y', 0], ['cx', 'C의 x', 0], ['cy', 'C의 y', 4], ['px', 'P의 x', 1], ['py', 'P의 y', 1]],
    run: ({ ax, ay, bx, by, cx, cy, px, py }) => {
      const D = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(D) < 1e-12) return { err: '세 점이 한 직선 위에 있어 좌표를 정할 수 없습니다.' };
      const a = (bx - px) * (cy - py) - (by - py) * (cx - px), b = (cx - px) * (ay - py) - (cy - py) * (ax - px), c = D - a - b, inside = Math.min(a / D, b / D, c / D) >= -1e-9;
      return { s: [`삼각형 ABC의 외적 = ${fmt(D)}`, `α = ${fmt(a)} ÷ ${PN(D)} = ${big(a / D)}`, `β = ${fmt(b)} ÷ ${PN(D)} = ${big(b / D)}`, `γ = 1 − ${PN(a / D)} − ${PN(b / D)} = ${big(c / D)}`, inside ? '세 값이 모두 0 이상이라 <b class="ok">삼각형 안</b>' : '음수가 있어서 <b class="bad">삼각형 밖</b>'], o: [['α', a / D], ['β', b / D], ['γ', c / D]] };
    },
    gen: () => { let v; do { v = { ax: rnd(-4, 0), ay: rnd(-4, 0), bx: rnd(1, 5), by: rnd(-3, 2), cx: rnd(-3, 3), cy: rnd(2, 5), px: rnd(-2, 2), py: rnd(-2, 2) }; } while ((v.bx - v.ax) * (v.cy - v.ay) === (v.by - v.ay) * (v.cx - v.ax)); return v; },
    viz: {
      eq: true, hint: '세 꼭짓점과 P를 끌 수 있고, 칠한 넓이의 비율이 좌표입니다',
      b: v => box2([v.ax, v.bx, v.cx, v.px], [v.ay, v.by, v.cy, v.py], .8, 4),
      draw: (V, v, o) => {
        const A = [v.ax, v.ay], B = [v.bx, v.by], C = [v.cx, v.cy], P = [v.px, v.py];
        if (o.length) [[P, B, C, pal.a, 'α', 0], [P, C, A, pal.b, 'β', 1], [P, A, B, pal.r, 'γ', 2]].forEach(([p, q, r, col, n, i]) => { V.poly([p, q, r], alpha(col, .22)); V.text([(p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3], `${n} ${fmt(o[i], 2)}`, col, 0, 5, 13, 'center'); });
        V.poly([A, B, C], null, pal.ink, 2.5); [A, B, C].forEach((p, i) => { V.line(P, p, alpha(pal.muted, .7), 1.5, [4, 4]); V.dot(p, [pal.a, pal.b, pal.r][i], 8); V.text(p, 'ABC'[i], pal.ink, 9, -9, 14); }); V.dot(P, pal.ink, 8); V.text(P, 'P', pal.ink, 9, -9, 14);
      },
      from: v => ({ px: v.ax, py: v.ay }),
      drag: ['a', 'b', 'c', 'p'].map(k => ({ at: v => [v[k + 'x'], v[k + 'y']], set: (x, y) => ({ [k + 'x']: r2(x), [k + 'y']: r2(y) }) })),
    },
  },
  // ---------- 복소수와 오일러 공식 ----------
  {
    id: 'cplx-1', ch: 'cplx', t: '복소수의 곱', f: '(a + b·i)·(c + d·i) = (a·c − b·d) + (a·d + b·c)·i',
    sym: [['a + b·i', '처음 복소수'], ['c + d·i', '곱하는 복소수'], ['i', '제곱하면 −1이 되는 수']],
    use: '크기는 곱해지고 각도는 더해져서, 크기가 1인 복소수를 곱하면 2D 벡터가 그 각도만큼 돕니다.',
    inp: [['a', 'a', 2], ['b', 'b', 1], ['c', 'c', 0], ['d', 'd', 1]],
    run: ({ a, b, c, d }) => { const x = a * c - b * d, y = a * d + b * c; return { s: [`실수 부분 = ${fmt(a)} × ${PN(c)} − ${PN(b)} × ${PN(d)} = ${big(x)}`, `허수 부분 = ${fmt(a)} × ${PN(d)} + ${PN(b)} × ${PN(c)} = ${big(y)}`, `크기는 ${fmt(hyp(a, b))} × ${fmt(hyp(c, d))} = ${fmt(hyp(x, y))}`], o: [['실수 부분', x], ['허수 부분', y]] }; },
    gen: () => ({ a: rnd(-3, 4), b: rnd(-3, 4), c: rnd(-2, 3), d: rnd(-2, 3) }),
    viz: {
      eq: true, xl: '실수', yl: '허수', hint: '두 복소수를 끌 수 있고, 주황색이 곱한 결과입니다',
      b: (v, o) => { const m = Math.ceil(Math.max(2, hyp(v.a, v.b), hyp(v.c, v.d), hyp(o[0] || 0, o[1] || 0)) * 1.2); return [-m, m, -m, m]; },
      draw: (V, v, o) => { const a0 = Math.atan2(v.b, v.a), t = Math.atan2(v.d, v.c), r = hyp(v.a, v.b); if (r > 1e-9 && hyp(v.c, v.d) > 1e-9) V.arc(Math.max(.5, r * .5), a0, a0 + t, pal.r, `${fmt(t / D2R, 1)}°`, 3); vec(V, [0, 0], [v.a, v.b], pal.a, 'a + bi', 3); vec(V, [0, 0], [v.c, v.d], pal.yc, 'c + di', 3); vec(V, [0, 0], o, pal.b, `${fmt(o[0], 2)} + ${PN(o[1], 2)}i`, 4); },
      at: (u, v) => { const r = lp(1, hyp(v.c, v.d), smooth(u)), t = Math.atan2(v.d, v.c) * smooth(u); return { c: r * Math.cos(t), d: r * Math.sin(t) }; },
      drag: [{ at: v => [v.a, v.b], set: (x, y) => ({ a: r2(x), b: r2(y) }) }, { at: v => [v.c, v.d], set: (x, y) => ({ c: r2(x), d: r2(y) }) }],
    },
  },
  {
    id: 'cplx-2', ch: 'cplx', t: '크기와 각도로 바꾸기', f: 'a + b·i = r·e<sup>iθ</sup>,  r = √(a² + b²),  θ = atan2(b, a)',
    sym: [['r', '0에서 떨어진 거리'], ['θ', '실수축에서 반시계 방향으로 잰 각도'], ['e<sup>iθ</sup>', 'cos θ + i·sin θ. 크기가 1인 복소수']],
    use: '곱셈과 거듭제곱을 크기의 곱과 각도의 합으로 바꿔 계산합니다.',
    inp: [['a', 'a', 1], ['b', 'b', 1.732]],
    run: ({ a, b }) => { const r = hyp(a, b); if (r < 1e-12) return { err: '0은 각도를 정할 수 없습니다.' }; const t = Math.atan2(b, a); return { s: [`r = √(${PN(a)}² + ${PN(b)}²) = ${big(r)}`, `θ = atan2(${fmt(b)}, ${fmt(a)}) = ${fmt(t, 4)} rad = ${big(t / D2R, 2)}°`, `되돌리면 ${fmt(r)} × (cos ${fmt(t / D2R, 1)}° + i·sin ${fmt(t / D2R, 1)}°)`], o: [['r', r], ['θ (도)', t / D2R]] }; },
    ask: 1, gen: () => { let a, b; do { a = rnd(-5, 5); b = rnd(-5, 5); } while (!a && !b); return { a, b }; },
    viz: {
      eq: true, xl: '실수', yl: '허수', hint: '화살표 끝을 끌 수 있고, 점선은 크기가 1인 원입니다',
      b: v => { const m = Math.max(1.5, hyp(v.a, v.b) * 1.25); return [-m, m, -m, m]; },
      draw: (V, v, o) => { V.poly(ring(1), null, pal.grid2, 2, [4, 4]); if (!o.length) return; const [r, d] = o, t = d * D2R; V.poly(ring(r), null, alpha(pal.a, .35), 1.5); V.arc(Math.min(.6, r * .4), 0, t, pal.r, `${fmt(d, 1)}°`, 3); vec(V, [0, 0], [v.a, v.b], pal.a, `r = ${fmt(r, 2)}`, 3.5); vec(V, [0, 0], [Math.cos(t), Math.sin(t)], pal.b, '', 3); },
      at: (u, v) => { const r = hyp(v.a, v.b), t = (Math.atan2(v.b, v.a) || TAU) * smooth(u); return { a: r * Math.cos(t), b: r * Math.sin(t) }; },
      drag: [{ at: v => [v.a, v.b], set: (x, y) => ({ a: r2(x), b: r2(y) }) }],
    },
  },
  // ---------- 3D 회전과 오일러 각 ----------
  {
    id: 'eangle-1', ch: 'eangle', t: 'yaw와 pitch로 구하는 앞 방향', f: 'F = (cos p·cos y,  cos p·sin y,  sin p)',
    sym: [['y', 'yaw. 위에서 볼 때 시계 방향이 양수'], ['p', 'pitch. 위를 보면 양수'], ['F', '바라보는 방향의 단위벡터']],
    use: '회전값으로 총알이 나갈 방향을 구합니다. 언리얼에서는 FRotator::Vector입니다.',
    inp: [['y', 'yaw (도)', 45], ['p', 'pitch (도)', 30]],
    run: ({ y, p }) => { const cp = Math.cos(p * D2R), sp = Math.sin(p * D2R), cy = Math.cos(y * D2R), sy = Math.sin(y * D2R); return { s: [`cos p = ${fmt(cp, 4)}, sin p = ${fmt(sp, 4)}`, `F<sub>x</sub> = ${fmt(cp, 4)} × ${PN(cy, 4)} = ${big(cp * cy, 4)}`, `F<sub>y</sub> = ${fmt(cp, 4)} × ${PN(sy, 4)} = ${big(cp * sy, 4)}`, `F<sub>z</sub> = ${big(sp, 4)}`], o: [['F<sub>x</sub>', cp * cy], ['F<sub>y</sub>', cp * sy], ['F<sub>z</sub>', sp]] }; },
    gen: () => ({ y: pick([0, 30, 45, 60, 90, 120, 180, -45, -90]), p: pick([0, 30, 45, 60, -30, -45]) }),
    viz: {
      eq: true, labels: false, xl: '', yl: '', hint: '비스듬히 본 3D 그림이고, 점선은 F를 바닥에 내린 자리입니다',
      b: () => [-1.5, 1.9, -1.25, 1.35],
      draw: (V, v, o) => { axesU(V, 1.2); V.poly(ring(1).map(([x, y]) => u3([x, y, 0])), null, pal.grid2, 1.5, [4, 4]); const g = [o[0], o[1], 0]; V.line([0, 0], u3(g), pal.muted, 2, [5, 4]); V.line(u3(g), u3(o), pal.muted, 2, [5, 4]); vec(V, [0, 0], u3(o), pal.b, 'F', 4); V.label(`F = (${o.map(x => fmt(x, 2)).join(', ')})`, pal.b); },
      at: (u, v) => ({ y: (v.y || (v.p ? 0 : 360)) * smooth(u * 2), p: v.p * smooth(u * 2 - 1) }),
    },
  },
  {
    id: 'eangle-2', ch: 'eangle', t: '두 각도의 가장 짧은 차이', f: 'Δ = 목표 − 현재,  −180° ≤ Δ ≤ 180°가 되도록 360°를 더하거나 뺌',
    sym: [['Δ', '돌아야 하는 각도'], ['양수', '시계 방향으로 돎 (위에서 본 yaw)'], ['음수', '반시계 방향으로 돎']],
    use: '350°에서 10°로 돌 때 340°를 거꾸로 돌지 않고 20°만 돌게 합니다. 언리얼에서는 FMath::FindDeltaAngleDegrees입니다.',
    inp: [['a', '현재 (도)', 350], ['b', '목표 (도)', 10]],
    run: ({ a, b }) => { const d = b - a; let D = d % 360; if (D > 180) D -= 360; if (D < -180) D += 360; return { s: [`${fmt(b)} − ${PN(a)} = ${fmt(d)}°`, Math.abs(D - d) < 1e-9 ? `이미 범위 안이라 Δ = ${big(D)}°` : `${fmt(d)} ${D > d ? '+' : '−'} ${fmt(Math.abs(D - d))} = ${big(D)}°`, D > 0 ? '양수라서 시계 방향으로 돎' : D < 0 ? '음수라서 반시계 방향으로 돎' : '이미 목표를 보고 있음'], o: [['Δ (도)', D]] }; },
    gen: () => ({ a: 10 * rnd(-17, 36), b: 10 * rnd(-17, 36) }),
    viz: {
      eq: true, xl: 'Y', yl: 'X', labels: false, hint: '위에서 본 그림이고, 재생하면 짧은 쪽으로 돕니다. 두 화살표를 끌 수 있습니다',
      b: () => [-1.5, 1.5, -1.4, 1.4],
      draw: (V, v, [D], t) => { const S = d => Math.PI / 2 - d * D2R, P = (d, r = 1) => [r * Math.cos(S(d)), r * Math.sin(S(d))]; V.poly(ring(1), null, pal.grid2, 2); V.arc(.62, S(v.a), S(v.a + D), pal.r, `${fmt(D)}°`, 5); vec(V, [0, 0], P(v.a), pal.a, '현재', 3.5); vec(V, [0, 0], P(v.b), pal.b, '목표', 3.5); V.dot(P(v.a + D * smooth(t / 2)), pal.r, 9); V.dot([0, 0], pal.ink, 6); },
      sec: () => 2,
      drag: ['a', 'b'].map(k => ({ at: v => [Math.sin(v[k] * D2R), Math.cos(v[k] * D2R)], set: (x, y) => ({ [k]: Math.round(((Math.atan2(x, y) / D2R) + 360) % 360) }) })),
    },
  },
  // ---------- 사원수 ----------
  {
    id: 'quat-1', ch: 'quat', t: '축과 각도로 만드는 사원수', f: 'q = (n·sin(θ ÷ 2),  cos(θ ÷ 2))',
    sym: [['n', '회전축. 길이를 1로 맞춰 씀'], ['θ', '돌릴 각도'], ['q', '순서는 X, Y, Z, W']],
    use: '한 축을 중심으로 도는 회전을 만듭니다. 언리얼에서는 FQuat(Axis, AngleRad)입니다.',
    inp: [['x', '축의 x', 0], ['y', '축의 y', 0], ['z', '축의 z', 1], ['th', '각도 θ (도)', 90]],
    run: ({ x, y, z, th }) => { const l = hyp(x, y, z); if (l < 1e-12) return { err: '축의 길이가 0보다 커야 합니다.' }; const h = th / 2 * D2R, s = Math.sin(h), w = Math.cos(h), q = [x, y, z].map(k => k / l * s); return { s: [`θ ÷ 2 = ${fmt(th / 2)}°, sin = ${fmt(s, 4)}, cos = ${fmt(w, 4)}`, `n = (${[x, y, z].map(k => fmt(k / l, 4)).join(', ')})`, `X = ${big(q[0], 4)}, Y = ${big(q[1], 4)}`, `Z = ${big(q[2], 4)}, W = ${big(w, 4)}`], o: [['X', q[0]], ['Y', q[1]], ['Z', q[2]], ['W', w]] }; },
    ask: 3, gen: () => { const [x, y, z] = pick([[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 1, 1]]); return { x, y, z, th: pick([30, 60, 90, 120, 180, 270]) }; },
    viz: {
      eq: true, xl: 'W', yl: 'XYZ의 길이', hint: '회색이 실제 회전 각도 θ이고, 사원수에는 그 절반이 들어갑니다. 주황색 점을 끌 수 있습니다',
      b: () => [-1.5, 1.5, -1.4, 1.4],
      draw: (V, v, o) => { const h = v.th / 2 * D2R, p = [Math.cos(h), Math.sin(h)], g = [Math.cos(2 * h), Math.sin(2 * h)]; V.poly(ring(1), null, pal.grid2, 2); V.arc(.75, 0, 2 * h, alpha(pal.muted, .8), '', 3); V.line([0, 0], g, pal.muted, 2, [5, 4]); V.text(g, `θ ${fmt(v.th)}°`, pal.muted, 8, -8, 13); if (!o.length) return; V.arc(.4, 0, h, pal.b, '', 4); V.line([0, 0], [p[0], 0], pal.xc, 4); V.line([p[0], 0], p, pal.yc, 4); vec(V, [0, 0], p, pal.b, '', 3); V.dot(p, pal.b, 8); V.text(p, `θ ÷ 2 = ${fmt(v.th / 2)}°`, pal.b, 10, 18, 13); V.label(`W = ${fmt(p[0], 3)}, XYZ의 길이 ${fmt(Math.abs(p[1]), 3)}`, pal.b); },
      at: (u, v) => ({ th: (v.th || 360) * smooth(u) }),
      drag: [{ at: v => [Math.cos(v.th / 2 * D2R), Math.sin(v.th / 2 * D2R)], set: (x, y) => { const a = Math.atan2(y, x) / D2R; return { th: Math.round((a < 0 ? a + 360 : a) * 2) }; } }],
    },
  },
  {
    id: 'quat-2', ch: 'quat', t: '두 회전 사이의 각도', f: 'θ = 2·acos(|a·b|)',
    sym: [['a, b', '길이가 1인 두 사원수'], ['a·b', '네 성분끼리 곱해서 더한 값'], ['| |', 'q와 −q가 같은 회전이라서 절댓값을 씀']],
    use: '목표 회전까지 몇 도가 남았는지 확인합니다. 언리얼에서는 FQuat::AngularDistance이고 라디안으로 나옵니다.',
    inp: [['ax', 'a의 X', 0], ['ay', 'a의 Y', 0], ['az', 'a의 Z', 0], ['aw', 'a의 W', 1], ['bx', 'b의 X', 0], ['by', 'b의 Y', 0], ['bz', 'b의 Z', .7071], ['bw', 'b의 W', .7071]],
    run: v => { const a = [v.ax, v.ay, v.az, v.aw], b = [v.bx, v.by, v.bz, v.bw], k = hyp(...a) * hyp(...b); if (k < 1e-12) return { err: '두 사원수 모두 길이가 0보다 커야 합니다.' }; const d = clamp(a.reduce((s, x, i) => s + x * b[i], 0) / k, -1, 1), t = 2 * Math.acos(Math.abs(d)) / D2R; return { s: [`길이를 1로 맞춘 a·b = ${fmt(d, 4)}`, `acos(${fmt(Math.abs(d), 4)}) = ${fmt(t / 2, 2)}°`, `θ = 2 × ${fmt(t / 2, 2)}° = ${big(t, 2)}°`], o: [['θ (도)', t]] }; },
    gen: () => { const ax = rnd(0, 2), q = d => [0, 1, 2].map(i => r4(i === ax ? Math.sin(d / 2 * D2R) : 0)).concat(r4(Math.cos(d / 2 * D2R))), p = pick([0, 30, 60]), a = q(p), b = q(p + pick([30, 45, 60, 90, 120, 150])); return { ax: a[0], ay: a[1], az: a[2], aw: a[3], bx: b[0], by: b[1], bz: b[2], bw: b[3] }; },
    viz: {
      eq: true, labels: false, xl: '', yl: '', hint: '두 사원수가 이루는 각의 두 배가 회전 각도입니다',
      b: () => [-1.45, 1.45, -.45, 1.5],
      draw: (V, v, o) => { V.poly(ring(1), null, pal.grid2, 2); if (!o.length) return; const h = o[0] / 2 * D2R, p = [Math.cos(h), Math.sin(h)], g = [Math.cos(2 * h), Math.sin(2 * h)]; V.arc(.8, 0, 2 * h, pal.r, '', 4); V.line([0, 0], g, pal.r, 2, [5, 4]); V.text(g, `θ ${fmt(o[0], 1)}°`, pal.r, 8, -10, 13); vec(V, [0, 0], [1, 0], pal.a, 'a', 3.5); vec(V, [0, 0], p, pal.b, 'b', 3.5); V.arc(.4, 0, h, pal.ink, `${fmt(o[0] / 2, 1)}°`, 3); },
      at: (u, v) => { const a = [v.ax, v.ay, v.az, v.aw]; let b = [v.bx, v.by, v.bz, v.bw]; if (a.reduce((s, x, i) => s + x * b[i], 0) < 0) b = b.map(x => -x); const q = swing(a, b, smooth(u)); return { bx: q[0], by: q[1], bz: q[2], bw: q[3] }; },
    },
  },
  // ---------- 카메라와 뷰 행렬 ----------
  {
    id: 'view-1', ch: 'view', t: '카메라 기준의 좌표', f: '앞 = D·F,  오른쪽 = D·R,  D = 목표 − 카메라',
    sym: [['D', '카메라에서 목표로 가는 벡터'], ['F, R', '카메라의 앞과 오른쪽 단위벡터'], ['앞', '음수면 목표가 카메라 뒤에 있음']],
    use: '화면에 찍힐 자리를 구하기 전에 월드 좌표를 카메라가 보는 좌표로 바꿉니다.',
    inp: [['cx', '카메라 x', 0], ['cy', '카메라 y', 0], ['th', '카메라 yaw (도)', 30], ['tx', '목표 x', 5], ['ty', '목표 y', 1]],
    run: ({ cx, cy, th, tx, ty }) => { const c = Math.cos(th * D2R), s = Math.sin(th * D2R), x = tx - cx, y = ty - cy, f = x * c + y * s, r = y * c - x * s; return { s: [`D = (${fmt(x)}, ${fmt(y)})`, `F = (${fmt(c, 4)}, ${fmt(s, 4)}), R = (${fmt(-s, 4)}, ${fmt(c, 4)})`, `앞 = ${fmt(x)} × ${PN(c, 4)} + ${PN(y)} × ${PN(s, 4)} = ${big(f)}`, `오른쪽 = ${fmt(x)} × ${PN(-s, 4)} + ${PN(y)} × ${PN(c, 4)} = ${big(r)}`, f > 0 ? `카메라 앞, ${r > 1e-9 ? '오른쪽' : r < -1e-9 ? '왼쪽' : '가운데'}에 있음` : '앞이 0 이하라서 화면에 나오지 않음'], o: [['앞', f], ['오른쪽', r]] }; },
    gen: () => ({ cx: rnd(-3, 3), cy: rnd(-3, 3), th: pick([0, 30, 45, 60, 90, 180, -45, -90]), tx: rnd(-6, 6), ty: rnd(-6, 6) }),
    viz: {
      eq: true, xl: 'Y', yl: 'X', hint: '위에서 본 그림이라 X가 위쪽, Y가 오른쪽입니다. 카메라와 목표를 끌 수 있습니다',
      b: v => box2([v.cy, v.ty], [v.cx, v.tx], 1.4, 5),
      draw: (V, v, o) => {
        const c = Math.cos(v.th * D2R), s = Math.sin(v.th * D2R), C = [v.cx, v.cy], at = (f, r) => top([C[0] + f * c - r * s, C[1] + f * s + r * c]), T = [v.ty, v.tx];
        V.poly([at(0, 0), at(30, -30), at(30, 30)], alpha(pal.a, .1)); V.line(at(0, 0), T, pal.muted, 1.5, [4, 4]);
        V.line(at(0, 0), at(o[0], 0), alpha(pal.xc, .55), 7); V.line(at(o[0], 0), T, alpha(pal.yc, .55), 7);
        V.text(at(o[0] / 2, 0), `앞 ${fmt(o[0], 2)}`, pal.xc, 10, 4, 13); V.text(at(o[0], o[1] / 2), `오른쪽 ${fmt(o[1], 2)}`, pal.yc, 0, -10, 13, 'center');
        vec(V, at(0, 0), at(1, 0), pal.xc, '', 3); vec(V, at(0, 0), at(0, 1), pal.yc, '', 3); V.dot(at(0, 0), pal.ink, 8); V.text(at(0, 0), '카메라', pal.ink, -20, 24, 13); V.dot(T, o[0] > 0 ? pal.ok : pal.bad, 10); V.text(T, '목표', pal.ink, 12, -10, 13);
      },
      at: (u, v) => { const d = swing([Math.cos(v.th * D2R), Math.sin(v.th * D2R)], [v.tx - v.cx, v.ty - v.cy], smooth(u)); return { tx: v.cx + d[0], ty: v.cy + d[1] }; },
      drag: [{ at: v => [v.ty, v.tx], set: (y, x) => ({ tx: r2(x), ty: r2(y) }) }, { at: v => [v.cy, v.cx], set: (y, x) => ({ cx: r2(x), cy: r2(y) }) }],
    },
  },
  {
    id: 'view-2', ch: 'view', t: '목표를 바라보는 각도', f: 'yaw = atan2(D<sub>y</sub>, D<sub>x</sub>),  pitch = atan2(D<sub>z</sub>, √(D<sub>x</sub>² + D<sub>y</sub>²))',
    sym: [['D', '목표의 위치에서 내 위치를 뺀 벡터'], ['yaw', '좌우로 돌릴 각도'], ['pitch', '위아래로 올리거나 내릴 각도']],
    use: '카메라나 포탑이 목표를 보게 돌립니다. 언리얼에서는 FindLookAtRotation과 FVector::Rotation이 이 값을 돌려줍니다.',
    inp: [['x', 'D<sub>x</sub>', 3], ['y', 'D<sub>y</sub>', 3], ['z', 'D<sub>z</sub>', 2]],
    run: ({ x, y, z }) => { if (isZero(x, y, z)) return { err: '목표와 내 위치가 같으면 방향이 없습니다.' }; const l = hyp(x, y), a = Math.atan2(y, x) / D2R, p = Math.atan2(z, l) / D2R; return { s: [`yaw = atan2(${fmt(y)}, ${fmt(x)}) = ${big(a, 2)}°`, `바닥에서 잰 거리 = √(${PN(x)}² + ${PN(y)}²) = ${fmt(l)}`, `pitch = atan2(${fmt(z)}, ${fmt(l)}) = ${big(p, 2)}°`], o: [['yaw (도)', a], ['pitch (도)', p]] }; },
    gen: () => { let v; do { v = { x: rnd(-5, 5), y: rnd(-5, 5), z: rnd(-4, 4) }; } while (!v.x && !v.y); return v; }, ask: 1,
    viz: {
      eq: true, labels: false, xl: '', yl: '', hint: '비스듬히 본 3D 그림이고, 바닥의 각도가 yaw, 세운 각도가 pitch입니다',
      b: v => { const L = Math.max(1, hyp(v.x, v.y, v.z)) * .8, ps = [[v.x, v.y, v.z], [v.x, v.y, 0], [L, 0, 0], [0, L, 0], [0, 0, L]].map(u3); return box2(ps.map(p => p[0]), ps.map(p => p[1]), 1, 2); },
      draw: (V, v, o) => {
        if (!o.length) return; const L = Math.max(1, hyp(v.x, v.y, v.z)) * .8, l = hyp(v.x, v.y), a = o[0] * D2R, p = o[1] * D2R, k = L * .45, on = f => Array.from({ length: 25 }, (_, i) => u3(f(i / 24)));
        axesU(V, L); const arc = (pts, col) => pts.forEach((q, i) => i && V.line(pts[i - 1], q, col, 3));
        V.line([0, 0], u3([v.x, v.y, 0]), pal.muted, 2, [5, 4]); V.line(u3([v.x, v.y, 0]), u3([v.x, v.y, v.z]), pal.muted, 2, [5, 4]);
        arc(on(t => [k * Math.cos(a * t), k * Math.sin(a * t), 0]), pal.a); arc(on(t => [k * Math.cos(p * t) * Math.cos(a), k * Math.cos(p * t) * Math.sin(a), k * Math.sin(p * t)]), pal.r);
        vec(V, [0, 0], u3([v.x, v.y, v.z]), pal.b, 'D', 4); V.dot([0, 0], pal.ink, 7); V.label(`yaw ${fmt(o[0], 1)}°, pitch ${fmt(o[1], 1)}°${l < 1e-9 ? ', 바로 위나 아래' : ''}`, pal.b);
      },
      at: (u, v) => { const l = hyp(v.x, v.y), L = hyp(v.x, v.y, v.z), a = Math.atan2(v.y, v.x) * smooth(u * 2), p = Math.atan2(v.z, l) * smooth(u * 2 - 1); return { x: L * Math.cos(p) * Math.cos(a), y: L * Math.cos(p) * Math.sin(a), z: L * Math.sin(p) }; },
    },
  },
  // ---------- 투영과 절두체 ----------
  {
    id: 'proj-1', ch: 'proj', t: '화면에 찍히는 자리', f: '화면 x = W ÷ 2 + k·오른쪽 ÷ 앞,  화면 y = H ÷ 2 − k·위 ÷ 앞,  k = W ÷ (2·tan(시야각 ÷ 2))',
    sym: [['앞, 오른쪽, 위', '카메라 기준의 좌표'], ['W, H', '화면의 가로와 세로 픽셀 수'], ['시야각', '가로 방향으로 보이는 각도'], ['k', '거리 1에서 길이 1이 차지하는 픽셀 수']],
    use: '캐릭터의 머리 위에 이름표나 체력 막대를 띄울 자리를 구합니다. 언리얼에서는 ProjectWorldLocationToScreen입니다.',
    inp: [['f', '앞', 500], ['r', '오른쪽', 200], ['u', '위', 100], ['fov', '시야각 (도)', 90], ['W', '화면 가로 W', 1920], ['H', '화면 세로 H', 1080]],
    run: ({ f, r, u, fov, W, H }) => {
      if (f <= 0) return { err: '앞이 0 이하이면 카메라 뒤에 있어 화면에 나오지 않습니다.' }; if (fov <= 0 || fov >= 180) return { err: '시야각은 0°와 180° 사이여야 합니다.' }; if (W <= 0 || H <= 0) return { err: '화면의 크기는 0보다 커야 합니다.' };
      const k = W / (2 * Math.tan(fov / 2 * D2R)), x = W / 2 + k * r / f, y = H / 2 - k * u / f, inside = x >= 0 && x <= W && y >= 0 && y <= H;
      return { s: [`k = ${fmt(W)} ÷ (2 × ${fmt(Math.tan(fov / 2 * D2R), 4)}) = ${fmt(k, 2)}`, `화면 x = ${fmt(W / 2)} + ${fmt(k, 2)} × ${PN(r)} ÷ ${fmt(f)} = ${big(x, 2)}`, `화면 y = ${fmt(H / 2)} − ${fmt(k, 2)} × ${PN(u)} ÷ ${fmt(f)} = ${big(y, 2)}`, inside ? '<b class="ok">화면 안</b>' : '<b class="bad">화면 밖</b>'], o: [['화면 x', x], ['화면 y', y]] };
    },
    gen: () => ({ f: pick([200, 400, 500, 800]), r: 50 * rnd(-4, 4), u: 50 * rnd(-2, 3), fov: 90, W: 1920, H: 1080 }),
    viz: {
      eq: true, labels: false, xl: '', yl: '', hint: '재생하면 물체가 멀리서 다가오면서 가운데에서 바깥으로 움직입니다. 점을 끌 수 있습니다',
      b: v => { const w = Math.max(1, v.W), h = Math.max(1, v.H); return [-.12 * w, 1.12 * w, -.16 * h, 1.16 * h]; },
      draw: (V, v, o) => { V.poly([[0, 0], [v.W, 0], [v.W, v.H], [0, v.H]], alpha(pal.a, .1), pal.a, 2.5); V.line([v.W / 2, 0], [v.W / 2, v.H], pal.grid2, 1.5, [5, 4]); V.line([0, v.H / 2], [v.W, v.H / 2], pal.grid2, 1.5, [5, 4]); V.text([0, v.H], '(0, 0)', pal.muted, 4, -8, 12); V.text([v.W, 0], `(${fmt(v.W)}, ${fmt(v.H)})`, pal.muted, -10, 20, 12, 'right'); if (!o.length) return; const p = [o[0], v.H - o[1]], c = [v.W / 2, v.H / 2]; V.line(c, p, pal.muted, 2, [4, 4]); V.dot(p, pal.b, clamp(4000 / v.f, 6, 22)); V.text(p, `(${fmt(o[0], 0)}, ${fmt(o[1], 0)})`, pal.b, 16, -16, 14); },
      at: (u, v) => ({ f: v.f > 0 ? v.f / lp(.15, 1, smooth(u)) : v.f }),
      drag: [{ at: (v, o) => [o[0], v.H - o[1]], set: (x, y, v) => { const k = v.W / (2 * Math.tan(v.fov / 2 * D2R)); return { r: r2((x - v.W / 2) * v.f / k), u: r2((y - v.H / 2) * v.f / k) }; } }],
    },
  },
  {
    id: 'proj-2', ch: 'proj', t: '가로 시야각으로 구하는 세로 시야각', f: '세로 = 2·atan(tan(가로 ÷ 2) × H ÷ W)',
    sym: [['가로', '가로 방향의 시야각'], ['W, H', '화면의 가로와 세로']],
    use: '가로 시야각을 고정하면 화면이 넓을수록 위아래가 잘립니다. 모니터의 비율이 달라질 때 얼마나 보이는지 확인합니다.',
    inp: [['fov', '가로 시야각 (도)', 90], ['W', '화면 가로 W', 16], ['H', '화면 세로 H', 9]],
    run: ({ fov, W, H }) => { if (fov <= 0 || fov >= 180) return { err: '시야각은 0°와 180° 사이여야 합니다.' }; if (W <= 0 || H <= 0) return { err: '화면의 크기는 0보다 커야 합니다.' }; const t = Math.tan(fov / 2 * D2R), k = t * H / W, a = 2 * Math.atan(k) / D2R; return { s: [`tan(${fmt(fov)}° ÷ 2) = ${fmt(t, 4)}`, `${fmt(t, 4)} × ${fmt(H)} ÷ ${fmt(W)} = ${fmt(k, 4)}`, `세로 = 2 × atan(${fmt(k, 4)}) = ${big(a, 2)}°`], o: [['세로 시야각 (도)', a]] }; },
    gen: () => { const [W, H] = pick([[16, 9], [21, 9], [4, 3], [16, 10]]); return { fov: pick([60, 80, 90, 100, 110]), W, H }; },
    viz: {
      eq: true, labels: false, xl: '', yl: '', hint: '거리 1에서 화면에 들어오는 크기입니다. 파란 부채꼴이 가로, 빨간 부채꼴이 세로입니다',
      b: v => { const w = Math.tan(clamp(v.fov, 1, 170) / 2 * D2R); return box2([0, 1], [-w, w], .7, 2); },
      draw: (V, v, o) => { if (!o.length) return; const w = Math.tan(v.fov / 2 * D2R), h = Math.tan(o[0] / 2 * D2R), a = v.fov / 2 * D2R, b = o[0] / 2 * D2R; V.poly([[0, 0], [1, w], [1, -w]], alpha(pal.a, .14), pal.a, 2); V.poly([[0, 0], [1, h], [1, -h]], alpha(pal.r, .22), pal.r, 2.5); V.arc(.22, -a, a, pal.a, '', 3); V.arc(.36, -b, b, pal.r, '', 3); V.text([1, w], `가로 ${fmt(v.fov)}°`, pal.a, 8, 14, 14); V.text([1, 0], `세로 ${fmt(o[0], 1)}°`, pal.r, 8, 5, 14); V.dot([0, 0], pal.ink, 7); V.text([0, 0], '카메라', pal.ink, -20, 24, 13); },
      from: () => ({ fov: 10 }),
      drag: [{ at: v => [1, Math.tan(v.fov / 2 * D2R)], set: (x, y) => ({ fov: r2(clamp(2 * Math.atan(Math.abs(y)) / D2R, 5, 170)) }) }],
    },
  },
  {
    id: 'proj-3', ch: 'proj', t: '뒤집은 깊이', f: 'd = n ÷ z',
    sym: [['n', '가까운 평면까지의 거리'], ['z', '카메라에서 앞으로 잰 거리'], ['d', '깊이 버퍼의 값. 가까운 평면에서 1, 멀어질수록 0에 가까워짐']],
    use: '부동소수점은 0에 가까울수록 촘촘해서, 먼 곳에 작은 값을 주면 멀리 있는 두 면이 겹쳐 깜빡이는 일이 줄어듭니다.',
    inp: [['n', '가까운 평면 n', 10], ['z', '거리 z', 50]],
    run: ({ n, z }) => { if (n <= 0) return { err: 'n은 0보다 커야 합니다.' }; if (z < n) return { err: 'z가 n보다 작으면 가까운 평면에 잘려 그려지지 않습니다.' }; const d = n / z; return { s: [`d = ${fmt(n)} ÷ ${fmt(z)} = ${big(d, 4)}`, `되돌리면 z = ${fmt(n)} ÷ ${fmt(d, 4)} = ${fmt(z)}`], o: [['d', d]] }; },
    gen: () => ({ n: pick([1, 5, 10, 20]), z: pick([40, 50, 80, 100, 200]) }),
    viz: {
      eq: false, xl: '거리 z', yl: '깊이 d', hint: '점을 좌우로 끌면 z가 바뀝니다',
      b: v => { const m = Math.max(v.z, v.n * 4) * 1.15; return [-.04 * m, m, -.08, 1.15]; },
      draw: (V, v, o) => { if (v.n <= 0) return; V.curve(z => v.n / z, pal.a, 3, v.n); V.line([v.n, 0], [v.n, 1], pal.muted, 1.5, [4, 4]); V.text([v.n, 0], '가까운 평면', pal.muted, 6, -8, 12); if (!o.length) return; V.line([v.z, 0], [v.z, o[0]], pal.muted, 1.5, [4, 4]); V.line([0, o[0]], [v.z, o[0]], pal.muted, 1.5, [4, 4]); V.dot([v.z, o[0]], pal.b, 8); V.text([v.z, o[0]], `d = ${fmt(o[0], 4)}`, pal.b, 10, -10, 13); },
      from: v => ({ z: v.z > v.n ? v.n : v.n * 4 }),
      drag: [{ at: (v, o) => [v.z, o[0]], set: (x, y, v) => ({ z: r2(Math.max(v.n, x)) }) }],
    },
  },
  // ---------- 미분 ----------
  {
    id: 'diff-1', ch: 'diff', t: '평균 변화율', f: '(f(x + h) − f(x)) ÷ h,   f(x) = x²',
    sym: [['h', '두 점의 간격. 0에 가까울수록 미분값에 가까워짐'], ['f′(x)', 'h를 0에 가깝게 보냈을 때의 값. x²에서는 2x']],
    use: '식으로 미분하기 어려운 커브의 기울기나 지형의 기울기를 구합니다.',
    inp: [['x', 'x', 3], ['h', 'h', .1]],
    run: ({ x, h }) => { if (Math.abs(h) < 1e-12) return { err: 'h가 0이면 0으로 나누게 되어 계산할 수 없습니다.' }; const a = x * x, b = (x + h) ** 2, r = (b - a) / h; return { s: [`f(x) = ${PN(x)}² = ${fmt(a, 4)}`, `f(x + h) = ${PN(x + h, 4)}² = ${fmt(b, 4)}`, `(${fmt(b, 4)} − ${fmt(a, 4)}) ÷ ${fmt(h)} = ${big(r, 4)}`, `미분값은 2x = ${fmt(2 * x)}이고 차이는 ${fmt(r - 2 * x, 4)}`], o: [['평균 변화율', r]] }; },
    gen: () => ({ x: rnd(-3, 5), h: pick([1, .5, .1, .01]) }),
    viz: {
      eq: false, hint: '두 점을 끌 수 있고, h를 줄이면 직선이 접선(점선)에 가까워집니다',
      b: v => { const xs = [v.x - 2, v.x + v.h + 1.5]; return box2(xs, xs.map(x => x * x).concat([v.x * v.x, 0]), .8, 4); },
      draw: (V, v, o) => { V.curve(x => x * x, pal.a, 3); const p = [v.x, v.x * v.x], q = [v.x + v.h, (v.x + v.h) ** 2]; V.curve(x => 2 * v.x * (x - v.x) + v.x * v.x, alpha(pal.r, .9), 2, undefined, undefined, [6, 4]); if (o.length) V.curve(x => o[0] * (x - v.x) + p[1], pal.b, 2.5); V.dot(p, pal.ink, 8); V.dot(q, pal.b, 8); V.text(q, 'x + h', pal.b, 8, -8, 12); V.label(`평균 변화율 ${o.length ? fmt(o[0], 3) : '-'}, 접선의 기울기 ${fmt(2 * v.x)}`, pal.b); },
      from: v => ({ h: Math.abs(v.h) < 1.5 ? 2 : 4 }),
      drag: [{ at: v => [v.x, v.x * v.x], set: x => ({ x: r2(x) }) }, { at: v => [v.x + v.h, (v.x + v.h) ** 2], set: (x, y, v) => ({ h: r2(x - v.x) || .01 }) }],
    },
  },
  {
    id: 'diff-2', ch: 'diff', t: '거듭제곱 함수의 미분', f: 'f(x) = a·xⁿ일 때 f′(x) = n·a·xⁿ⁻¹',
    sym: [['n', '지수. 앞으로 나와 곱해지고 1 줄어듦'], ['f′(x)', '그 점에서의 기울기']],
    use: '위치가 a·t²이면 속도는 2a·t입니다. 커브로 움직이는 물체의 속도를 구할 때 씁니다.',
    inp: [['a', 'a', 2], ['n', 'n', 3], ['x', 'x', 2]],
    run: ({ a, n, x }) => { const r = n * a * x ** (n - 1); if (!isFinite(r)) return { err: '이 x에서는 계산할 수 없습니다.' }; return { s: [`f′(x) = ${fmt(n)} × ${fmt(a)} × x^${fmt(n - 1)} = ${fmt(n * a)}·x^${fmt(n - 1)}`, `x가 ${fmt(x)}이면 ${fmt(n * a)} × ${PN(x)}^${fmt(n - 1)} = ${fmt(n * a)} × ${fmt(x ** (n - 1), 4)} = ${big(r)}`], o: [["f′(x)", r]] }; },
    gen: () => ({ a: rnd(1, 4), n: rnd(2, 4), x: rnd(-3, 3) }),
    viz: {
      eq: false, hint: '점을 끌면 x가 바뀌고, 주황색 직선의 기울기가 f′(x)입니다',
      b: v => { const f = x => v.a * x ** v.n, xs = [Math.min(-2.5, v.x - 1), Math.max(2.5, v.x + 1)], ys = []; for (let i = 0; i <= 20; i++) { const x = xs[0] + (xs[1] - xs[0]) * i / 20, y = f(x); if (isFinite(y)) ys.push(y); } return [...span(xs[0], xs[1], .3, 3), ...span(Math.min(...ys), Math.max(...ys), .5, 4)]; },
      draw: (V, v, o) => { const f = x => v.a * x ** v.n; V.curve(f, pal.a, 3); if (!o.length) return; const y = f(v.x); V.curve(x => o[0] * (x - v.x) + y, pal.b, 2.5); V.dot([v.x, y], pal.b, 8); V.label(`f′(${fmt(v.x)}) = ${fmt(o[0], 3)}`, pal.b); },
      from: v => ({ x: v.x > 0 ? -2 : 2 }),
      drag: [{ at: v => [v.x, v.a * v.x ** v.n], set: x => ({ x: r2(x) }) }],
    },
  },
  // ---------- 적분 ----------
  {
    id: 'int-1', ch: 'int', t: '거듭제곱 함수의 적분', f: '∫ₐᵇ xⁿ dx = (bⁿ⁺¹ − aⁿ⁺¹) ÷ (n + 1)',
    sym: [['a, b', '구간의 시작과 끝'], ['n', '지수. −1일 때는 쓸 수 없음']],
    use: '속도가 시간의 거듭제곱으로 변할 때 움직인 거리를 구합니다.',
    inp: [['a', 'a', 0], ['b', 'b', 2], ['n', 'n', 2]],
    run: ({ a, b, n }) => { if (Math.abs(n + 1) < 1e-12) return { err: 'n이 −1이면 이 공식을 쓸 수 없습니다.' }; const F = x => x ** (n + 1) / (n + 1), Fb = F(b), Fa = F(a), r = Fb - Fa; if (!isFinite(r)) return { err: '이 구간에서는 계산할 수 없습니다.' }; return { s: [`미분해서 xⁿ이 되는 함수 F(x) = x^${fmt(n + 1)} ÷ ${fmt(n + 1)}`, `F(b) = ${PN(b)}^${fmt(n + 1)} ÷ ${fmt(n + 1)} = ${fmt(Fb, 4)}`, `F(a) = ${PN(a)}^${fmt(n + 1)} ÷ ${fmt(n + 1)} = ${fmt(Fa, 4)}`, `넓이 = F(b) − F(a) = ${big(r, 4)}`], o: [['넓이', r]] }; },
    gen: () => { const a = rnd(0, 2); return { a, b: a + rnd(1, 3), n: rnd(1, 3) }; },
    viz: {
      eq: false, hint: '가로축의 a와 b를 끌어 구간을 바꿀 수 있습니다',
      b: v => { const f = x => x ** v.n, xs = [Math.min(v.a, v.b) - 1, Math.max(v.a, v.b) + 1], ys = [f(xs[0]), f(xs[1]), f(v.a), f(v.b)].filter(isFinite); return [...span(xs[0], xs[1], .2, 3), ...span(Math.min(...ys, 0), Math.max(...ys), .5, 3)]; },
      draw: (V, v, o) => { const f = x => x ** v.n, lo = Math.min(v.a, v.b), hi = Math.max(v.a, v.b), pts = [[lo, 0]]; for (let i = 0; i <= 60; i++) { const x = lo + (hi - lo) * i / 60, y = f(x); if (isFinite(y)) pts.push([x, y]); } pts.push([hi, 0]); V.poly(pts, alpha(pal.r, .3)); V.curve(f, pal.a, 3); V.dot([v.a, 0], pal.ink, 7); V.dot([v.b, 0], pal.ink, 7); V.text([v.a, 0], 'a', pal.ink, -4, 18, 13); V.text([v.b, 0], 'b', pal.ink, -4, 18, 13); if (o.length) V.label(`넓이 = ${fmt(o[0], 4)}`, pal.r); },
      from: v => ({ b: v.a }),
      drag: [{ at: v => [v.a, 0], set: x => ({ a: r2(x) }) }, { at: v => [v.b, 0], set: x => ({ b: r2(x) }) }],
    },
  },
  {
    id: 'int-2', ch: 'int', t: '왼쪽 직사각형으로 어림한 넓이', f: 'Σ f(xᵢ)·Δx,   Δx = (b − a) ÷ n,   f(x) = x²',
    sym: [['n', '조각의 수'], ['xᵢ', '조각마다 왼쪽 끝의 x'], ['Δx', '조각의 폭. 게임에서는 프레임 시간']],
    use: 'Position += Velocity * DeltaTime이 이 계산이라서, 프레임 시간이 길수록 오차가 커집니다.',
    inp: [['a', 'a', 0], ['b', 'b', 2], ['n', '조각 수 n', 4]],
    run: ({ a, b, n }) => { if (!Number.isInteger(n) || n < 1 || n > 1000) return { err: '조각 수 n에는 1부터 1000까지의 정수를 넣습니다.' }; const dx = (b - a) / n, hs = Array.from({ length: n }, (_, i) => (a + i * dx) ** 2), sum = hs.reduce((p, q) => p + q, 0), S = sum * dx, ex = (b ** 3 - a ** 3) / 3; return { s: [`Δx = (${fmt(b)} − ${PN(a)}) ÷ ${n} = ${fmt(dx, 4)}`, `높이의 합 = ${hs.slice(0, 6).map(h => fmt(h, 3)).join(' + ')}${n > 6 ? ' + …' : ''} = ${fmt(sum, 4)}`, `높이의 합 × Δx = ${fmt(sum, 4)} × ${fmt(dx, 4)} = ${big(S, 4)}`, `정확한 값은 ${fmt(ex, 4)}이고 오차는 ${fmt(S - ex, 4)}`], o: [['어림한 넓이', S]] }; },
    gen: () => ({ a: 0, b: rnd(1, 3), n: rnd(2, 4) }),
    viz: {
      eq: false, hint: '가로축의 b를 끌거나 조각 수를 바꿀 수 있습니다',
      b: v => { const hi = Math.max(v.a, v.b); return [...span(Math.min(v.a, v.b) - .3, hi + .5, .1, 2), ...span(0, hi * hi, .3, 2)]; },
      draw: (V, v, o) => { const n = Math.round(v.n); if (n < 1 || n > 1000) return; const dx = (v.b - v.a) / n; for (let i = 0; i < n; i++) { const x = v.a + i * dx, h = x * x; V.poly([[x, 0], [x + dx, 0], [x + dx, h], [x, h]], alpha(pal.b, .25), n <= 60 ? pal.b : null, 1); } const pts = [[v.a, 0]]; for (let i = 0; i <= 60; i++) { const x = v.a + (v.b - v.a) * i / 60; pts.push([x, x * x]); } pts.push([v.b, 0]); V.curve(x => x * x, pal.a, 3); V.dot([v.b, 0], pal.ink, 7); V.text([v.b, 0], 'b', pal.ink, -4, 18, 13); if (o.length) V.label(`직사각형의 합 ${fmt(o[0], 4)}, 정확한 넓이 ${fmt((v.b ** 3 - v.a ** 3) / 3, 4)}`, pal.b); },
      at: (u, v) => ({ n: Math.round(lp(v.n > 2 ? 1 : 30, v.n, smooth(u))) }),
      drag: [{ at: v => [v.b, 0], set: x => ({ b: r2(x) }) }],
    },
  },
  // ---------- 운동 ----------
  {
    id: 'motion-1', ch: 'motion', t: '힘으로 구하는 가속도', f: 'a = F ÷ m',
    sym: [['F', '힘 (N)'], ['m', '질량 (kg)'], ['a', '가속도 (m/s²)']],
    use: '같은 힘으로 밀어도 무거운 물체는 천천히 빨라집니다. 언리얼에서는 AddForce가 이 계산을 합니다.',
    inp: [['F', '힘 F', 20], ['m', '질량 m', 4]],
    run: ({ F, m }) => { if (m <= 0) return { err: '질량은 0보다 커야 합니다.' }; const a = F / m; return { s: [`a = ${fmt(F)} ÷ ${fmt(m)} = ${big(a)} m/s²`, `1초마다 속도가 ${fmt(a)}m/s씩 바뀜`], o: [['가속도 a', a]] }; },
    gen: () => ({ F: pick([10, 20, 30, 50, 100]), m: pick([2, 4, 5, 8, 10]) }),
    viz: {
      eq: false, xl: '거리', yl: '', hint: '위쪽이 이 상자이고 아래쪽 회색은 질량이 1인 상자입니다',
      b: () => [-.5, 12, -1.5, 3.6],
      draw: (V, v, o, T) => { if (!o.length) return; const u = T, s = Math.min(.5 * o[0] * u * u, 11.5), s1 = Math.min(.5 * v.F * u * u, 11.5), w = .3 + .15 * Math.cbrt(Math.max(v.m, .1)); V.poly([[s, 1], [s + w * 2, 1], [s + w * 2, 1 + w * 2], [s, 1 + w * 2]], alpha(pal.a, .5), pal.a, 2); vec(V, [s - 1.4, 1 + w], [s, 1 + w], pal.b, 'F', 3); V.text([s, 1 + 2 * w], `m = ${fmt(v.m)}`, pal.a, 0, -6, 11); V.poly([[s1, -.8], [s1 + .5, -.8], [s1 + .5, -.3], [s1, -.3]], alpha(pal.muted, .4)); V.text([s1, -.3], '질량 1', pal.muted, 0, -6, 11); V.label(`a = ${fmt(o[0], 2)}m/s², ${fmt(u, 1)}초`, pal.a); },
      sec: () => 2,
    },
  },
  {
    id: 'motion-2', ch: 'motion', t: '가속도가 일정할 때의 거리와 속도', f: 's = v₀·t + a·t² ÷ 2,   v = v₀ + a·t',
    sym: [['v₀', '처음 속도'], ['a', '일정한 가속도'], ['t', '걸린 시간']],
    use: '대시하는 동안 움직인 거리나 브레이크를 밟고 멈출 때까지의 거리를 구합니다.',
    inp: [['v0', '처음 속도 v₀', 2], ['a', '가속도 a', 3], ['t', '시간 t', 4]],
    run: ({ v0, a, t }) => { const s = v0 * t + .5 * a * t * t, v = v0 + a * t; return { s: [`s = ${fmt(v0)} × ${PN(t)} + ${PN(a)} × ${PN(t)}² ÷ 2`, `= ${fmt(v0 * t)} + ${PN(.5 * a * t * t)} = ${big(s)}`, `v = ${fmt(v0)} + ${PN(a)} × ${PN(t)} = ${fmt(v)}`], o: [['이동 거리 s', s], ['나중 속도 v', v]] }; },
    gen: () => ({ v0: rnd(0, 6), a: pick([-2, 1, 2, 3, 4]), t: rnd(1, 5) }),
    viz: {
      eq: false, xl: 't', yl: 'v', hint: '칠한 넓이가 움직인 거리이고, 점을 끌면 시간이 바뀝니다',
      b: v => { const ve = v.v0 + v.a * v.t; return [...span(0, v.t + .5, .2, 2), ...span(Math.min(v.v0, ve), Math.max(v.v0, ve), .6, 3)]; },
      draw: (V, v, o) => { const ve = v.v0 + v.a * v.t; V.poly([[0, 0], [0, v.v0], [v.t, ve], [v.t, 0]], alpha(pal.r, .3)); V.curve(x => v.v0 + v.a * x, pal.a, 3); V.dot([v.t, ve], pal.b, 8); V.text([v.t / 2, (v.v0 + ve) / 4], `s = ${fmt(o[0], 2)}`, pal.r, -20, 4, 13); V.text([v.t, ve], `v = ${fmt(ve, 2)}`, pal.b, 8, -8, 12); },
      from: () => ({ t: 0 }),
      drag: [{ at: v => [v.t, v.v0 + v.a * v.t], set: x => ({ t: r2(Math.max(0, x)) }) }],
    },
  },
  {
    id: 'motion-3', ch: 'motion', t: '점프 높이로 구하는 처음 속도', f: 'v₀ = √(2·g·h)',
    sym: [['g', '중력 가속도. 9.81m/s², 언리얼에서는 980cm/s²'], ['h', '원하는 최고 높이']],
    use: '점프 높이를 먼저 정한 다음 캐릭터의 JumpZVelocity를 구합니다.',
    inp: [['g', '중력 g', 9.81], ['h', '높이 h', 1.5]],
    run: ({ g, h }) => { if (g <= 0 || h < 0) return { err: 'g는 0보다 크고 h는 0 이상이어야 합니다.' }; const v = Math.sqrt(2 * g * h); return { s: [`v₀ = √(2 × ${fmt(g)} × ${fmt(h)}) = √${fmt(2 * g * h, 4)} = ${big(v)}`, `최고점까지 ${fmt(v / g)}초, 착지까지 ${fmt(2 * v / g)}초`, `높이의 단위가 m이면 언리얼의 JumpZVelocity는 약 ${fmt(Math.sqrt(2 * 980 * h * 100), 1)}`], o: [['처음 속도 v₀', v]] }; },
    gen: () => ({ g: 9.81, h: pick([.5, 1, 1.5, 2, 3]) }),
    viz: {
      eq: false, xl: 't (초)', yl: '높이', hint: '계산한 속도로 뛰면 점선 높이에서 속도가 0이 됩니다',
      b: v => { const v0 = Math.sqrt(2 * v.g * Math.max(v.h, 0)), T = 2 * v0 / v.g; return [-.05, (T || 1) * 1.15 + .05, -.1 * (v.h || 1), (v.h || 1) * 1.35]; },
      draw: (V, v, o, T) => { if (!o.length) return; const v0 = o[0], Tf = 2 * v0 / v.g, y = t => v0 * t - .5 * v.g * t * t; V.curve(y, pal.a, 3, 0, Tf); V.line([0, v.h], [Tf, v.h], pal.b, 1.5, [6, 4]); V.text([Tf, v.h], `목표 높이 ${fmt(v.h)}`, pal.b, -96, -6, 12); const tt = Math.min(T, Tf); V.dot([tt, y(tt)], pal.r, 10); V.label(`v₀ = ${fmt(v0, 2)}, 떠 있는 시간 ${fmt(Tf, 2)}초`, pal.a); },
      sec: (v, [v0]) => 2 * v0 / v.g,
    },
  },
  {
    id: 'motion-4', ch: 'motion', t: '던진 물체의 사거리와 최고 높이', f: 'R = v₀²·sin 2θ ÷ g,   H = (v₀·sin θ)² ÷ 2g',
    sym: [['v₀', '던지는 속력'], ['θ', '던지는 각도'], ['R', '같은 높이로 떨어질 때까지의 수평 거리'], ['H', '최고 높이']],
    use: '수류탄이나 화살이 떨어질 자리를 미리 구합니다. 45°일 때 가장 멀리 갑니다.',
    inp: [['v0', '속력 v₀', 20], ['th', '각도 θ (도)', 45], ['g', '중력 g', 9.81]],
    run: ({ v0, th, g }) => { if (g <= 0) return { err: 'g는 0보다 커야 합니다.' }; const a = th * D2R, vx = v0 * Math.cos(a), vy = v0 * Math.sin(a), T = 2 * vy / g, H = vy * vy / (2 * g), R = v0 * v0 * Math.sin(2 * a) / g; return { s: [`v₀<sub>x</sub> = ${fmt(v0)} × cos ${fmt(th)}° = ${fmt(vx)}, v₀<sub>y</sub> = ${fmt(v0)} × sin ${fmt(th)}° = ${fmt(vy)}`, `떠 있는 시간 T = 2·v₀<sub>y</sub> ÷ g = ${fmt(T)}초`, `최고 높이 H = ${fmt(vy)}² ÷ (2 × ${fmt(g)}) = ${fmt(H)}`, `사거리 R = ${fmt(v0)}² × sin ${fmt(2 * th)}° ÷ ${fmt(g)} = ${big(R)}`], o: [['사거리 R', R], ['최고 높이 H', H], ['떠 있는 시간 T', T]] }; },
    gen: () => ({ v0: pick([10, 15, 20, 30]), th: pick([15, 30, 45, 60, 75]), g: 9.81 }),
    viz: {
      eq: true, xl: '거리', yl: '높이', hint: '각도를 45°로 바꿔 사거리를 비교해 볼 수 있습니다',
      b: v => { const a = v.th * D2R, R = v.v0 * v.v0 * Math.sin(2 * a) / v.g, H = (v.v0 * Math.sin(a)) ** 2 / (2 * v.g); return box2([0, R], [0, H], .6, 2); },
      draw: (V, v, o, T) => { if (!o.length) return; const [R, H, Tf] = o, a = v.th * D2R, vx = v.v0 * Math.cos(a), vy = v.v0 * Math.sin(a), y = x => vx ? vy * (x / vx) - .5 * v.g * (x / vx) ** 2 : 0; V.curve(y, pal.a, 3, 0, R); V.line([R / 2, 0], [R / 2, H], pal.b, 1.5, [5, 4]); V.text([R / 2, H], `H = ${fmt(H, 2)}`, pal.b, 6, -6, 12); V.text([R, 0], `R = ${fmt(R, 2)}`, pal.r, -30, 18, 12); vec(V, [0, 0], [vx * .15, vy * .15], pal.ink, '', 2.5); const tt = Math.min(T, Tf); V.dot([vx * tt, vy * tt - .5 * v.g * tt * tt], pal.r, 9); },
      sec: (v, o) => o[2],
    },
  },
  {
    id: 'motion-5', ch: 'motion', t: '한 프레임의 물리 계산 (반암시적 오일러)', f: 'v ← v + a·dt,   p ← p + v·dt',
    sym: [['dt', '한 프레임의 시간. 60프레임이면 약 0.0167초'], ['순서', '속도를 먼저 바꾸고, 바뀐 속도로 위치를 옮김']],
    use: '게임의 물리 계산에서 가장 많이 쓰는 순서입니다.',
    inp: [['p', '위치 p', 0], ['v', '속도 v', 5], ['a', '가속도 a', -9.81], ['dt', 'dt', .1]],
    run: ({ p, v, a, dt }) => { const v2 = v + a * dt, p2 = p + v2 * dt; return { s: [`v ← ${fmt(v)} + ${PN(a)} × ${fmt(dt)} = ${big(v2, 4)}`, `p ← ${fmt(p)} + ${PN(v2, 4)} × ${fmt(dt)} = ${big(p2, 4)}`, `위치를 먼저 옮기는 오일러 방법이면 p = ${fmt(p + v * dt, 4)}`], o: [['새 위치 p', p2], ['새 속도 v', v2]] }; },
    gen: () => ({ p: rnd(0, 10), v: rnd(-5, 10), a: pick([-9.81, -10, 2]), dt: pick([.1, .05, .02]) }),
    viz: {
      eq: false, xl: 't', yl: 'p', hint: '파란 선이 정확한 값이고 주황색 점이 dt마다 계산한 값입니다',
      b: v => { const n = 8, tEnd = v.dt * n, ys = []; for (let i = 0; i <= n; i++) { const t = v.dt * i; ys.push(v.p + v.v * t + .5 * v.a * t * t); } let p = v.p, vv = v.v; for (let i = 0; i < n; i++) { vv += v.a * v.dt; p += vv * v.dt; ys.push(p); } return [...span(0, tEnd, .3, v.dt * 2), ...span(Math.min(...ys), Math.max(...ys), .5, 1)]; },
      draw: (V, v, o, T) => { const n = 8, k = Math.min(n, Math.floor(T / .3 + 1e-6)); V.curve(t => v.p + v.v * t + .5 * v.a * t * t, pal.a, 2.5, 0, v.dt * n); let p = v.p, vv = v.v; V.dot([0, p], pal.b, 6); for (let i = 1; i <= k; i++) { vv += v.a * v.dt; const q = p + vv * v.dt; V.line([(i - 1) * v.dt, p], [i * v.dt, q], alpha(pal.b, .7), 2); p = q; V.dot([i * v.dt, p], i === 1 ? pal.r : pal.b, i === 1 ? 8 : 5); } V.text([v.dt, o[0]], '한 프레임 뒤', pal.r, 8, -8, 12); },
      sec: () => 2.4,
    },
  },
  // ---------- 질량과 회전 ----------
  {
    id: 'rot-1', ch: 'rot', t: '무게중심', f: 'x̄ = Σ(mᵢ·xᵢ) ÷ Σmᵢ',
    sym: [['mᵢ', '각 부분의 질량'], ['xᵢ', '각 부분의 위치'], ['x̄', '질량을 비중으로 둔 평균 위치']],
    use: '차량의 무게중심을 낮추거나 무기를 쥐는 자리를 정할 때 확인합니다.',
    inp: [['m1', 'm₁', 2], ['x1', 'x₁', 0], ['m2', 'm₂', 1], ['x2', 'x₂', 3], ['m3', 'm₃', 1], ['x3', 'x₃', 5]],
    run: ({ m1, x1, m2, x2, m3, x3 }) => { const M = m1 + m2 + m3; if (M <= 0) return { err: '질량의 합은 0보다 커야 합니다.' }; const mx = m1 * x1 + m2 * x2 + m3 * x3, c = mx / M; return { s: [`Σ m·x = ${fmt(m1)}×${PN(x1)} + ${fmt(m2)}×${PN(x2)} + ${fmt(m3)}×${PN(x3)} = ${fmt(mx)}`, `Σ m = ${fmt(M)}`, `x̄ = ${fmt(mx)} ÷ ${fmt(M)} = ${big(c)}`, `질량을 빼고 위치만 평균하면 ${fmt((x1 + x2 + x3) / 3)}`], o: [['무게중심 x̄', c]] }; },
    gen: () => ({ m1: rnd(1, 5), x1: rnd(-3, 2), m2: rnd(1, 5), x2: rnd(0, 4), m3: rnd(1, 5), x3: rnd(2, 8) }),
    viz: {
      eq: false, xl: 'x', yl: '', hint: '공을 좌우로 끌 수 있고, 삼각형이 무게중심을 받칩니다',
      b: v => [...span(Math.min(v.x1, v.x2, v.x3), Math.max(v.x1, v.x2, v.x3), 1, 4), -1.2, 1.6],
      draw: (V, v, o) => { const xs = [v.x1, v.x2, v.x3], ms = [v.m1, v.m2, v.m3], lo = Math.min(...xs), hi = Math.max(...xs); V.line([lo - .3, 0], [hi + .3, 0], pal.ink, 4); xs.forEach((x, i) => { V.dot([x, .45], [pal.a, pal.b, pal.r][i], 6 + 5 * Math.sqrt(Math.max(ms[i], 0))); V.text([x, .45], `m ${fmt(ms[i])}`, pal.ink, -14, -14 - 5 * Math.sqrt(Math.max(ms[i], 0)), 11); }); if (o.length) { V.poly([[o[0], 0], [o[0] - .3, -.75], [o[0] + .3, -.75]], alpha(pal.ok, .8)); V.text([o[0], -.75], `x̄ = ${fmt(o[0], 2)}`, pal.ok, -24, 16, 12); } },
      from: () => ({ m2: 0, m3: 0 }),
      drag: [1, 2, 3].map(i => ({ at: v => [v['x' + i], .45], set: x => ({ ['x' + i]: r2(x) }) })),
    },
  },
  {
    id: 'rot-2', ch: 'rot', t: '관성 모멘트', f: 'I = Σ mᵢ·rᵢ²',
    sym: [['mᵢ', '각 부분의 질량'], ['rᵢ', '회전축까지의 거리. 2배면 I가 4배']],
    use: '문이나 레버가 얼마나 빨리 반응하는지, 끝이 무거운 무기가 얼마나 천천히 도는지 정합니다.',
    inp: [['m1', 'm₁', 2], ['r1', 'r₁', 1], ['m2', 'm₂', 1], ['r2', 'r₂', 3]],
    run: ({ m1, r1, m2, r2 }) => { const a = m1 * r1 * r1, b = m2 * r2 * r2, I = a + b; return { s: [`I = ${fmt(m1)}×${PN(r1)}² + ${fmt(m2)}×${PN(r2)}²`, `= ${fmt(a)} + ${fmt(b)} = ${big(I)}`, `거리를 제곱하지 않고 계산하면 ${fmt(m1 * r1 + m2 * r2)} (틀린 값)`], o: [['관성 모멘트 I', I]] }; },
    gen: () => ({ m1: rnd(1, 5), r1: rnd(1, 4), m2: rnd(1, 5), r2: rnd(1, 4) }),
    viz: {
      eq: true, hint: '두 공을 끌 수 있고, I가 클수록 천천히 돕니다',
      b: v => { const m = Math.ceil(Math.max(Math.abs(v.r1), Math.abs(v.r2), 1.5) * 1.3); return [-m, m, -m, m]; },
      draw: (V, v, o, T) => { if (!o.length) return; const w = 6 / Math.max(o[0], .3), a = T * w, c = Math.cos(a), s = Math.sin(a), p1 = [v.r1 * c, v.r1 * s], p2 = [-v.r2 * c, -v.r2 * s]; V.line(p1, p2, pal.ink, 3); V.dot(p1, pal.a, 6 + 4 * Math.sqrt(Math.max(v.m1, 0))); V.dot(p2, pal.b, 6 + 4 * Math.sqrt(Math.max(v.m2, 0))); V.dot([0, 0], pal.ink, 6); V.label(`I = ${fmt(o[0], 2)}`, pal.a); },
      sec: () => 6,
      drag: [1, -1].map(sg => ({ at: (v, o, T) => { if (!o.length) return null; const a = T * 6 / Math.max(o[0], .3), r = sg > 0 ? v.r1 : -v.r2; return [r * Math.cos(a), r * Math.sin(a)]; }, set: (x, y) => ({ [sg > 0 ? 'r1' : 'r2']: r2(Math.max(.2, hyp(x, y))) }) })),
    },
  },
  {
    id: 'rot-3', ch: 'rot', t: '평행축 정리', f: 'I = I₀ + M·d²',
    sym: [['I₀', '무게중심을 지나는 축의 관성 모멘트'], ['M', '전체 질량'], ['d', '축을 나란히 옮긴 거리']],
    use: '경첩이 가장자리에 있는 문처럼 회전축이 무게중심에서 떨어져 있을 때 씁니다.',
    inp: [['Icm', 'I₀', 2], ['M', '질량 M', 3], ['d', '거리 d', 1.5]],
    run: ({ Icm, M, d }) => { const add = M * d * d, I = Icm + add; return { s: [`M·d² = ${fmt(M)} × ${PN(d)}² = ${fmt(add)}`, `I = ${fmt(Icm)} + ${fmt(add)} = ${big(I)}`], o: [['I', I]] }; },
    gen: () => ({ Icm: rnd(1, 6), M: rnd(1, 5), d: pick([.5, 1, 1.5, 2, 3]) }),
    viz: {
      eq: true, hint: '아래 막대가 I₀와 M·d²의 합입니다',
      b: v => { const m = Math.ceil(Math.max(Math.abs(v.d), 1) * 1.6 + 1); return [-m, m, -m, m]; },
      draw: (V, v, o, T) => { const a = T / 4 * TAU, p = [v.d * Math.cos(a), v.d * Math.sin(a)], rad = .5 + .15 * Math.sqrt(Math.max(v.M, 0)); V.poly(Array.from({ length: 61 }, (_, i) => [v.d * Math.cos(i / 60 * TAU), v.d * Math.sin(i / 60 * TAU)]), null, pal.grid2, 1.5, [4, 4]); V.line([0, 0], p, pal.muted, 1.5); V.poly(Array.from({ length: 33 }, (_, i) => [p[0] + rad * Math.cos(i / 32 * TAU), p[1] + rad * Math.sin(i / 32 * TAU)]), alpha(pal.a, .45), pal.a, 2); V.dot([0, 0], pal.ink, 7); const [x0, x1, y0] = V.ext(), W = (x1 - x0) * .8, tot = Math.max(o[0], 1e-9), yb = y0 + (V.ext()[3] - y0) * .06; V.line([x0 + .1 * (x1 - x0), yb], [x0 + .1 * (x1 - x0) + W * v.Icm / tot, yb], pal.r, 10); V.line([x0 + .1 * (x1 - x0) + W * v.Icm / tot, yb], [x0 + .1 * (x1 - x0) + W, yb], pal.b, 10); V.label(`I₀ ${fmt(v.Icm, 2)} + M·d² ${fmt(v.M * v.d * v.d, 2)} = ${fmt(o[0], 2)}`, pal.ink); },
      sec: () => 4,
    },
  },
  {
    id: 'rot-4', ch: 'rot', t: '토크로 구하는 각가속도', f: 'α = τ ÷ I',
    sym: [['τ', '토크. 물체를 돌리는 힘'], ['I', '관성 모멘트'], ['α', '각가속도 (rad/s²)']],
    use: '언리얼에서 AddTorqueInRadians로 토크를 줬을 때 얼마나 빨리 돌기 시작하는지 구합니다.',
    inp: [['tau', '토크 τ', 10], ['I', '관성 모멘트 I', 2.5]],
    run: ({ tau, I }) => { if (I <= 0) return { err: '관성 I는 0보다 커야 합니다.' }; const a = tau / I; return { s: [`α = ${fmt(tau)} ÷ ${fmt(I)} = ${big(a)} rad/s²`, `1초 뒤에는 1초에 ${fmt(a / D2R, 1)}°씩 돎`], o: [['각가속도 α', a]] }; },
    gen: () => ({ tau: pick([5, 10, 12, 20, 30]), I: pick([1, 2, 2.5, 4, 5]) }),
    viz: {
      eq: true, hint: '재생하면 멈춰 있던 바퀴가 3초 동안 빨라집니다',
      b: () => [-1.6, 1.6, -1.6, 1.6],
      draw: (V, v, o, T) => { if (!o.length) return; const a = .5 * o[0] * T * T; V.poly(Array.from({ length: 65 }, (_, i) => [Math.cos(i / 64 * TAU), Math.sin(i / 64 * TAU)]), alpha(pal.a, .1), pal.a, 3); for (let k = 0; k < 4; k++) V.line([0, 0], [Math.cos(a + k * Math.PI / 2), Math.sin(a + k * Math.PI / 2)], k ? pal.muted : pal.b, k ? 2 : 4); V.dot([0, 0], pal.ink, 6); V.label(`${fmt(T, 1)}초, 각속도 ${fmt(o[0] * T, 1)}rad/s`, pal.b); },
      sec: () => 3,
    },
  },
  // ---------- 메시 부피와 원가 ----------
  {
    id: 'mesh-1', ch: 'mesh', t: '사면체의 부피', f: 'V = A·(B × C) ÷ 6',
    sym: [['A, B, C', '삼각형의 세 꼭짓점. 원점과 함께 사면체를 이룸'], ['부호', '바깥에서 볼 때 반시계 방향이면 양수']],
    use: '메시의 삼각형마다 이 값을 구해 모두 더하면 메시의 부피가 됩니다.',
    inp: [['ax', 'A의 x', 1], ['ay', 'A의 y', 0], ['az', 'A의 z', 0], ['bx', 'B의 x', 0], ['by', 'B의 y', 1], ['bz', 'B의 z', 0], ['cx', 'C의 x', 0], ['cy', 'C의 y', 0], ['cz', 'C의 z', 1]],
    run: ({ ax, ay, az, bx, by, bz, cx, cy, cz }) => { const x = by * cz - bz * cy, y = bz * cx - bx * cz, z = bx * cy - by * cx, tp = ax * x + ay * y + az * z, V = tp / 6; return { s: [`B × C = (${fmt(x)}, ${fmt(y)}, ${fmt(z)})`, `A·(B × C) = ${fmt(ax)}×${PN(x)} + ${PN(ay)}×${PN(y)} + ${PN(az)}×${PN(z)} = ${fmt(tp)}`, `V = ${fmt(tp)} ÷ 6 = ${big(V, 4)}`, V > 0 ? '양수라서 면이 원점의 바깥쪽을 향함' : V < 0 ? '음수라서 면이 원점 쪽을 향함' : '0이라서 세 점과 원점이 한 평면에 있음'], o: [['부피 V', V]] }; },
    gen: () => ({ ax: rnd(-2, 3), ay: rnd(-2, 3), az: rnd(-2, 3), bx: rnd(-2, 3), by: rnd(-2, 3), bz: rnd(-2, 3), cx: rnd(-2, 3), cy: rnd(-2, 3), cz: rnd(-2, 3) }),
    viz: {
      eq: true, hint: '원점과 삼각형 ABC로 만든 사면체를 비스듬히 본 그림입니다',
      b: v => { const ps = [[0, 0, 0], [v.ax, v.ay, v.az], [v.bx, v.by, v.bz], [v.cx, v.cy, v.cz], [1.5, 0, 0], [0, 1.5, 0], [0, 0, 1.5]].map(p3); return box2(ps.map(p => p[0]), ps.map(p => p[1]), .6, 2); },
      draw: (V, v, o) => { const A = [v.ax, v.ay, v.az], B = [v.bx, v.by, v.bz], C = [v.cx, v.cy, v.cz], col = o[0] >= 0 ? pal.a : pal.b; axes3(V, 1.5); V.poly([A, B, C].map(p3), alpha(col, .3), col, 2.5); [A, B, C].forEach((p, i) => { V.line([0, 0], p3(p), alpha(pal.muted, .8), 1.5, [4, 3]); V.dot(p3(p), pal.ink, 6); V.text(p3(p), 'ABC'[i], pal.ink, 6, -6, 13); }); V.dot([0, 0], pal.muted, 5); V.label(`V = ${fmt(o[0], 4)}`, col); },
      at: (u, v) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x * smooth(u)])),
    },
  },
  {
    id: 'mesh-2', ch: 'mesh', t: '스케일을 적용한 부피', f: 'V′ = V·sx·sy·sz',
    sym: [['sx, sy, sz', '세 축의 배율'], ['음수 배율', '메시가 뒤집혀 부피의 부호가 바뀜']],
    use: '레벨에 놓인 액터의 실제 부피를 구합니다.',
    inp: [['V', '원래 부피 V', 1000], ['sx', 'sx', 2], ['sy', 'sy', 1], ['sz', 'sz', 1]],
    run: ({ V, sx, sy, sz }) => { const k = sx * sy * sz, r = V * k; return { s: [`배율 = ${fmt(sx)} × ${PN(sy)} × ${PN(sz)} = ${fmt(k)}`, `V′ = ${fmt(V)} × ${PN(k)} = ${big(r)}`].concat(k < 0 ? ['음수라서 메시가 뒤집혀 있음'] : []), o: [["V′", r]] }; },
    gen: () => ({ V: pick([100, 1000, 8000]), sx: pick([.5, 1, 2, 3]), sy: pick([1, 2, .5]), sz: pick([1, 2, 4]) }),
    viz: {
      eq: true, hint: '모서리를 끌면 sx와 sy가 바뀌고, sz는 숫자로 넣습니다',
      b: v => box2([0, v.sx, 1], [0, v.sy, 1], .6, 2.5),
      draw: (V, v, o) => { const col = o[0] < 0 ? pal.b : pal.a; V.poly([[0, 0], [1, 0], [1, 1], [0, 1]], alpha(pal.muted, .2), pal.muted, 1.5, [4, 4]); V.poly([[0, 0], [v.sx, 0], [v.sx, v.sy], [0, v.sy]], alpha(col, .2), col, 2.5); V.dot([v.sx, v.sy], pal.b, 8); V.label(`부피 배율 ${fmt(v.sx * v.sy * v.sz, 3)}${o[0] < 0 ? ', 뒤집힘' : ''}`, col); },
      from: () => ({ sx: 1, sy: 1, sz: 1 }),
      drag: [{ at: v => [v.sx, v.sy], set: (x, y) => ({ sx: r2(x), sy: r2(y) }) }],
    },
  },
  {
    id: 'mesh-3', ch: 'mesh', t: '무게와 원가', f: '무게(kg) = V × ρ ÷ 1000,   원가 = 무게 × 단가',
    sym: [['V', '부피 (cm³)'], ['ρ', '밀도 (g/cm³). 강철 7.85, 알루미늄 2.7'], ['단가', '1kg의 가격']],
    use: '부품의 부피로 무게와 재료비를 구합니다. 반올림은 마지막에 한 번만 합니다.',
    inp: [['V', '부피 V (cm³)', 1000000], ['rho', '밀도 ρ', 7.85], ['price', '단가 (원/kg)', 1200]],
    run: ({ V, rho, price }) => { const g = V * rho, kg = g / 1000, cost = kg * price; return { s: [`${num(V, 0)} × ${fmt(rho)} = ${num(g, 1)}g`, `1000으로 나누면 ${big(kg, 3)}kg`, `원가 = ${fmt(kg, 3)} kg × ${won(price)}원 = <b class="big">${won(cost)}원</b>`], o: [['무게 (kg)', kg], ['원가 (원)', cost]] }; },
    gen: () => ({ V: pick([1000, 8000, 125000, 1000000]), rho: pick([1.05, 2.7, 7.85, .9]), price: pick([800, 1200, 3500]) }),
    viz: {
      eq: false, labels: false, xl: '부피', yl: '원가', hint: '점을 좌우로 끌면 부피가 바뀝니다',
      b: v => [0, Math.max(v.V, 1) * 2, 0, Math.max(v.V * v.rho / 1000 * v.price, 1) * 2.2],
      draw: (V, v, o) => { if (!o.length) return; const k = v.rho / 1000 * v.price; V.curve(x => k * x, pal.a, 3); V.line([v.V, 0], [v.V, o[1]], pal.muted, 1.5, [4, 4]); V.dot([v.V, o[1]], pal.b, 8); V.line([0, o[1]], [v.V, o[1]], pal.muted, 1.5, [4, 4]); V.text([v.V, 0], `${num(v.V, 0)} cm³`, pal.xc, -30, -8, 12); V.text([0, o[1]], `${won(o[1])}원`, pal.b, 6, -6, 12); V.text([v.V, o[1]], `${num(o[0], 2)} kg`, pal.ink, 10, 16, 12); V.label(`1cm³마다 ${fmt(k, 4)}원`, pal.a); },
      from: () => ({ V: 0 }),
      drag: [{ at: (v, o) => [v.V, o[1]], set: x => ({ V: Math.max(1, Math.round(x)) }) }],
    },
  },
];
