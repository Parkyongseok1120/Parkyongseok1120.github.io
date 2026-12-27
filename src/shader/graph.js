// 판(board) 자리에 함수 그래프를 그린다. 옆 그림의 가로 자리와 그래프의 가로가 같아서 나란히 비교할 수 있다.
import { pal } from '../lab/engine.js';

/**
 * f(x) 는 x 가 0~1 일 때의 값. lo, hi 는 세로로 보일 범위이고 0 과 1 에 점선을 긋는다.
 * x, y 는 축의 이름, at 은 표시할 자리, more 는 [[함수, 색]] 으로 함께 그릴 선이다.
 */
export function graph(O, f, { lo = -.2, hi = 1.2, x = '', y = '', at, col = pal.a, more = [], ends = ['0', '1'] } = {}) {
  const P = (u, v) => [0, 1 - 2 * u, (v - lo) / (hi - lo) * 2 - 1];
  O.poly([[0, 1, 1], [0, -1, 1], [0, -1, -1], [0, 1, -1]], null, pal.grid, 1.5);
  for (const v of [0, 1]) { O.line(P(0, v), P(1, v), pal.muted, 1.5, [5, 5]); O.text(P(0, v), String(v), pal.muted); }
  const curve = (g, c, w) => { let last = null; for (let i = 0; i <= 200; i++) { const u = i / 200, v = g(u), p = v >= lo - 1e-9 && v <= hi + 1e-9 ? P(u, v) : null; if (p && last) O.line(last, p, c, w); last = p; } };
  more.forEach(([g, c]) => curve(g, c, 2)); curve(f, col, 4);
  const s = [O.pt([0, 1, -1]), O.pt([0, -1, -1])], c = O.c; if (!s[0] || !s[1]) return;
  c.font = `700 14px ${pal.font}`; c.fillStyle = pal.ink; c.textAlign = 'left'; c.fillText(ends[0], s[0][0], s[0][1] + 20);
  c.textAlign = 'right'; c.fillText(ends[1], s[1][0], s[1][1] + 20); c.textAlign = 'center'; c.fillText(x, (s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2 + 20); c.textAlign = 'left';
  if (y) O.text([0, 1, 1], y, pal.ink);
  if (at !== undefined) { const v = f(at); if (v >= lo && v <= hi) O.dot(P(at, v), col, 7); }
}
