// 3D 회전 계산과 그리기 도우미. 언리얼처럼 X가 앞, Y가 오른쪽, Z가 위이고 왼손 좌표계를 쓴다.
// 사원수는 [x, y, z, w] 순서이고 mul(A, B) 는 B를 먼저, A를 나중에 적용한 회전이다.
import { D2R, clamp, cross3, dot3, hyp, pal, alpha } from './engine.js';

export const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
export const scale = (a, k) => a.map(x => x * k);
export const norm = a => { const l = hyp(...a); return l > 1e-12 ? a.map(x => x / l) : a.slice(); };

export const axisQuat = (n, deg) => { const s = Math.sin(deg * D2R / 2); return [...norm(n).map(x => x * s), Math.cos(deg * D2R / 2)]; };
export const mul = (A, B) => { const a = A.slice(0, 3), b = B.slice(0, 3), c = cross3(a, b); return [...[0, 1, 2].map(i => A[3] * b[i] + B[3] * a[i] + c[i]), A[3] * B[3] - dot3(a, b)]; };
export const conj = q => [-q[0], -q[1], -q[2], q[3]];
/** 벡터 v 를 사원수 q 로 돌린다. q v q* 를 풀어 쓴 식이다. */
export const turn = (q, v) => { const u = q.slice(0, 3), t = scale(cross3(u, v), 2), c = cross3(u, t); return v.map((x, i) => x + q[3] * t[i] + c[i]); };
export const dotQ = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
export const lerpQ = (a, b, t) => norm(a.map((x, i) => x + (b[i] - x) * t));
/** full 이 참이면 부호를 맞추지 않아 먼 길로 돌 수 있다. */
export const slerp = (a, b, t, full = false) => {
  let d = dotQ(a, b); if (d < 0 && !full) { b = b.map(x => -x); d = -d; }
  if (d > .9995) return lerpQ(a, b, t);
  const w = Math.acos(clamp(d, -1, 1)), s = Math.sin(w); if (s < 1e-6) return lerpQ(a, b, t);
  return a.map((x, i) => (Math.sin((1 - t) * w) * x + Math.sin(t * w) * b[i]) / s);
};
/** FRotator::Quaternion 과 같은 식 */
export const eulerQuat = (roll, pitch, yaw) => {
  const [SR, SP, SY] = [roll, pitch, yaw].map(x => Math.sin(x * D2R / 2)), [CR, CP, CY] = [roll, pitch, yaw].map(x => Math.cos(x * D2R / 2));
  return [CR * SP * SY - SR * CP * CY, -CR * SP * CY - SR * CP * SY, CR * CP * SY - SR * SP * CY, CR * CP * CY + SR * SP * SY];
};
/** FRotationMatrix 의 세 축. 앞, 오른쪽, 위 */
export const eulerAxes = (roll, pitch, yaw) => {
  const [SR, SP, SY] = [roll, pitch, yaw].map(x => Math.sin(x * D2R)), [CR, CP, CY] = [roll, pitch, yaw].map(x => Math.cos(x * D2R));
  return [[CP * CY, CP * SY, SP], [SR * SP * CY - CR * SY, SR * SP * SY + CR * CY, -SR * CP], [-(CR * SP * CY + SR * SY), CY * SR - CR * SP * SY, CR * CP]];
};
/** 사원수에서 회전축과 각도(도). 각도는 0 이상 180 이하로 맞춘다. */
export const quatAxis = q => { if (q[3] < 0) q = q.map(x => -x); const s = hyp(q[0], q[1], q[2]); return s < 1e-9 ? [[0, 0, 1], 0] : [scale(q.slice(0, 3), 1 / s), 2 * Math.atan2(s, q[3]) / D2R]; };

// ---------- 그리기 ----------
export function floor(O, n = 3, step = 1, z = 0) { for (let i = -n; i <= n; i++) { O.line([i * step, -n * step, z], [i * step, n * step, z], pal.grid2, 1); O.line([-n * step, i * step, z], [n * step, i * step, z], pal.grid2, 1); } }
/** 회전한 방향이 잘 보이는 비행기 모양. f(v) 는 로컬 좌표를 월드 좌표로 바꾼다. */
export function plane(O, f, col, k = 1, fill = .3) {
  const P = [[1.25, 0, 0], [-.85, -.95, 0], [-.45, 0, 0], [-.85, .95, 0], [-.85, 0, .62], [-.3, 0, .06]].map(p => f(p.map(x => x * k)));
  O.poly([P[0], P[1], P[2]], alpha(col, fill), col, 2); O.poly([P[0], P[2], P[3]], alpha(col, fill), col, 2); O.poly([P[5], P[2], P[4]], alpha(col, Math.min(1, fill * 2)), col, 2);
}
/** 중심이 원점이고 축 n 에 수직인 고리 */
export function ring(O, n, r, col, w = 2, dash) {
  n = norm(n); const a = norm(cross3(n, Math.abs(n[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), b = cross3(n, a), p = [];
  for (let i = 0; i <= 72; i++) { const t = i / 72 * Math.PI * 2; p.push(add(scale(a, Math.cos(t) * r), scale(b, Math.sin(t) * r))); }
  O.path(p, col, w, dash);
}
export function box(O, c, h, col, w = 1.5, fill = 0) {
  const P = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [c[0] + x * h[0], c[1] + y * h[1], c[2] + z * h[2]])));
  if (fill) for (const q of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) O.poly(q.map(i => P[i]), alpha(col, fill));
  O.lines([[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].map(([i, j]) => [P[i], P[j]]), col, w);
}
