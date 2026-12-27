// 점과 선으로 된 그림(트리, 그래프)을 그리는 부품
export const RAD = .46;
/** 점 하나. on 은 색의 이름(pad.js)이다 */
export function node(p, [x, y], t, { on = '', r = RAD, size = .34, dim } = {}) {
  p.ring(x, y, r, { col: 'halo', w: 0, fill: 1 }); p.ring(x, y, r, { col: on || 'grid2', w: on ? 3 : 1.5, fill: on ? .3 : .06 });
  p.text(x, y, t, { size, col: dim ? 'muted' : 'ink', max: r * 1.8 });
}
/** 두 점을 잇는 선. to 가 참이면 점의 가장자리까지 화살표로 긋는다 */
export function link(p, a, b, { to = false, r = RAD, col = 'muted', w = 1.5, dash, a: al = .7 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, s = [a[0] + ux * r, a[1] + uy * r], e = [b[0] - ux * (r + (to ? .06 : 0)), b[1] - uy * (r + (to ? .06 : 0))];
  if (to) p.arrow(s, e, { col, w, dash }); else p.line([s, e], { col, w, dash, a: al });
}
export const hit = (spots, x, y, r = .6) => spots.findIndex(q => Math.hypot(q[0] - x, q[1] - y) < r);
/** 점에서 점으로 끌어서 선을 잇거나 끊는다. 선은 '01 12' 처럼 두 글자씩 적는다. both 면 방향이 없다 */
export function dragger(spots, key, both) {
  let from = -1;
  return (S, x, y, first, pick) => {
    const i = hit(spots, x, y); if (first) { from = i; if (i >= 0) pick?.(i); return; }
    if (i < 0 || from < 0 || i === from) return;
    const L = S[key].split(' ').filter(Boolean), had = L.findIndex(e => e === `${from}${i}` || (both && e === `${i}${from}`)); if (had >= 0) L.splice(had, 1); else L.push(`${from}${i}`);
    S[key] = L.join(' '); from = -1;
  };
}
export const pairs = s => s.split(' ').filter(Boolean).map(e => [+e[0], +e[1]]);
