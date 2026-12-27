// 셰이더로 그릴 모양과 행렬. 언리얼처럼 X가 앞, Y가 오른쪽, Z가 위인 왼손 좌표계이고, 행렬은 열을 먼저 적는 16칸이다.
import { D2R, cross3, dot3 } from '../lab/engine.js';
import { add, scale, norm } from '../lab/math3.js';

const at3 = (a, i) => a.slice(i * 3, i * 3 + 3);
/** 삼각형이 모두 같은 방향으로 돌게 맞춘다. 앞면과 뒷면을 가려 그릴 때 필요하다. */
function orient(m) {
  for (let i = 0; i < m.idx.length; i += 3) {
    const [a, b, c] = m.idx.slice(i, i + 3), A = at3(m.pos, a), n = cross3(add(at3(m.pos, b), A, -1), add(at3(m.pos, c), A, -1));
    if (dot3(n, add(add(at3(m.nor, a), at3(m.nor, b)), at3(m.nor, c))) < 0) { m.idx[i + 1] = c; m.idx[i + 2] = b; }
  }
  return m;
}
/** 평평한 면을 이어 붙인다. 면마다 꼭짓점을 따로 두어서 모서리에서 노멀이 섞이지 않는다. */
function flat(faces) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const f of faces) {
    let n = norm(cross3(add(f[1], f[0], -1), add(f[2], f[0], -1)));
    if (dot3(n, scale(f.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / f.length)) < 0) n = scale(n, -1); // 바깥을 보게 한다
    const at = pos.length / 3; f.forEach((p, i) => { pos.push(...p); nor.push(...n); uv.push(...[[0, 0], [1, 0], [1, 1], [0, 1]][i]); });
    for (let i = 2; i < f.length; i++) idx.push(at, at + i - 1, at + i);
  }
  return orient({ pos, nor, uv, idx });
}
const quad = (a, b, c, d) => [a, b, c, d];

export const box = () => {
  const P = (x, y, z) => [x, y, z], F = [];
  for (const s of [-1, 1]) F.push(quad(P(s, -1, -1), P(s, 1, -1), P(s, 1, 1), P(s, -1, 1)), quad(P(-1, s, -1), P(1, s, -1), P(1, s, 1), P(-1, s, 1)), quad(P(-1, -1, s), P(1, -1, s), P(1, 1, s), P(-1, 1, s)));
  return flat(F);
};
/** +X 쪽이 45° 로 깎인 모양. 비스듬한 면의 노멀이 (0.71, 0, 0.71) 이다. */
export const slope = () => flat([
  quad([1, -1, -1], [1, 1, -1], [-1, 1, 1], [-1, -1, 1]),
  quad([-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]),
  quad([-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]),
  [[-1, -1, -1], [1, -1, -1], [-1, -1, 1]], [[-1, 1, -1], [1, 1, -1], [-1, 1, 1]],
]);
/** +X 를 보는 네모난 판. UV 는 보는 사람의 왼쪽 위가 (0, 0) 이다. */
export const board = () => orient({ pos: [0, 1, 1, 0, -1, 1, 0, -1, -1, 0, 1, -1], nor: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], uv: [0, 0, 1, 0, 1, 1, 0, 1], idx: [0, 1, 2, 0, 2, 3] });
/** board 를 가로와 세로로 n 칸씩 나눈 판. 꼭짓점이 (n + 1)² 개이다. */
export const panel = n => {
  const pos = [], nor = [], uv = [], idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { pos.push(0, 1 - 2 * i / n, 1 - 2 * j / n); nor.push(1, 0, 0); uv.push(i / n, j / n); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  return orient({ pos, nor, uv, idx });
};
/** 면마다 바깥에서 볼 때 왼쪽 위가 (0, 0) 인 상자. 윗면과 아랫면은 +X 쪽을 위로 본다. */
export const crate = () => {
  const m = box();
  for (let i = 0; i < m.pos.length / 3; i++) { const p = at3(m.pos, i), n = at3(m.nor, i), up = n[2] ? [1, 0, 0] : [0, 0, 1], right = cross3(up, scale(n, -1)); m.uv[i * 2] = (1 + dot3(p, right)) / 2; m.uv[i * 2 + 1] = (1 - dot3(p, up)) / 2; }
  return m;
};
/** 노멀맵에 쓰는 탄젠트(그림의 가로 방향)를 넣는다. 세로 방향은 노멀 × 탄젠트이다. */
export const tangents = m => {
  m.tan = Array(m.pos.length);
  for (let i = 0; i < m.idx.length; i += 3) {
    const t = m.idx.slice(i, i + 3), [A, B, C] = t.map(k => at3(m.pos, k)), [a, b, c] = t.map(k => m.uv.slice(k * 2, k * 2 + 2)), p = b[1] - a[1], q = c[1] - a[1];
    const T = norm(scale(add(scale(add(B, A, -1), q), add(C, A, -1), -p), (b[0] - a[0]) * q - (c[0] - a[0]) * p));
    t.forEach(k => { for (let j = 0; j < 3; j++) m.tan[k * 3 + j] = T[j]; });
  }
  return m;
};
/** 모양을 늘리고 옮긴다. 축에 나란한 면만 있는 모양에 쓴다. */
export const put = (m, size, at) => ({ ...m, pos: m.pos.map((x, i) => x * size[i % 3] + at[i % 3]) });
/** 모양 여러 개를 하나로 합친다. */
export const join = list => list.reduce((s, m) => { const n = s.pos.length / 3; return { pos: [...s.pos, ...m.pos], nor: [...s.nor, ...m.nor], uv: [...s.uv, ...m.uv], idx: [...s.idx, ...m.idx.map(k => k + n)] }; }, { pos: [], nor: [], uv: [], idx: [] });
/** 면마다 n x n 칸으로 나눈 상자. size 는 가운데에서 면까지의 거리이다. */
export const cube = (n = 12, size = [1, 1, 1]) => {
  const pos = [], nor = [], uv = [], idx = [];
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, at = pos.length / 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const p = [0, 0, 0], q = [0, 0, 0]; p[a] = s * size[a]; p[b] = (i / n * 2 - 1) * size[b]; p[c] = (j / n * 2 - 1) * size[c]; q[a] = s; pos.push(...p); nor.push(...q); uv.push(i / n, j / n); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = at + j * (n + 1) + i, l = k + n + 1; idx.push(k, k + 1, l, k + 1, l + 1, l); }
  }
  return orient({ pos, nor, uv, idx });
};
/** +X 를 보고 서 있는 풀잎. 뿌리가 z = -1 이고 v 가 1, 끝이 v 0 이다. 한 포기를 여섯 칸으로 나눠서 휘어질 수 있다. */
export const lawn = (n = 6) => {
  const pos = [], nor = [], uv = [], idx = [];
  for (let r = 0; r < 4; r++) for (let k = -7; k <= 7; k++) {
    const x = .7 - r * .45, y = k * .24 + (r % 2) * .12, tall = r ? 1.25 + .3 * ((k * 7 + r * 5 + 70) % 5) / 4 : 1.6, at = pos.length / 3;
    for (let j = 0; j <= n; j++) for (const s of [-1, 1]) { const h = j / n; pos.push(x, y + s * .055 * (1 - h * .9), -1 + tall * h); nor.push(1, 0, 0); uv.push((s + 1) / 2, 1 - h); }
    for (let j = 0; j < n; j++) { const a = at + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  return orient({ pos, nor, uv, idx });
};
/** 바닥 위에 높이가 다른 기둥이 늘어선 모양. 바닥의 윗면이 z = -1 이다. */
export const town = () => join([put(box(), [3.2, 2.2, .06], [0, 0, -1.06]), ...[-2.4, -.8, .8, 2.4].flatMap((x, i) => [-1.4, 0, 1.4].map((y, j) => { const h = [.55, 1.15, .8, 1.35, .7][(i * 2 + j) % 5]; return put(box(), [.3, .3, h], [x, y, h - 1]); }))]);
/** +X 를 보는 삼각형. 노멀 자리에 꼭짓점의 색(빨강, 초록, 파랑)을 넣었다. */
export const triangle = () => ({ pos: TRI.flat(), nor: IDENTITY3, idx: [0, 1, 2] });
export const TRI = [[0, 0, 1], [0, 1.15, -.95], [0, -1.15, -.95]];
const IDENTITY3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const ball = (nu = 64, nv = 32) => {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * 2 * Math.PI, b = j / nv * Math.PI; pos.push(Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)); uv.push(1 - i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  return orient({ pos, nor: pos.slice(), uv, idx });
};

/** 곡선을 따라가는 관. path(t) 는 0~1 에서 닫힌 곡선이다. */
function tube(path, r, nu, nv) {
  const pos = [], nor = [], idx = [], w = nv + 1;
  for (let i = 0; i <= nu; i++) {
    const P = path(i / nu), T = norm(add(path(i / nu + 1e-3), path(i / nu - 1e-3), -1)), A = norm(add(P, T, -dot3(P, T))), B = cross3(T, A);
    for (let j = 0; j <= nv; j++) { const a = j / nv * 2 * Math.PI, n = add(scale(A, Math.cos(a)), B, Math.sin(a)); nor.push(...n); pos.push(...add(P, n, r)); }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, b = a + w; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  return orient({ pos, nor, idx });
}
export const torus = () => tube(t => { const a = t * 2 * Math.PI; return [.82 * Math.cos(a), 0, .82 * Math.sin(a)]; }, .36, 72, 28);
export const knot = () => tube(t => { const a = t * 4 * Math.PI, r = .72 + .3 * Math.cos(1.5 * a); return [r * Math.cos(a), .42 * Math.sin(1.5 * a), r * Math.sin(a)]; }, .23, 220, 20);
/** 위를 보는 평평한 판. 버텍스가 많아야 물결이 부드럽다. */
export const sheet = (n = 72, s = 1.7) => {
  const pos = [], nor = [], idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { pos.push((i / n * 2 - 1) * s, (j / n * 2 - 1) * s, 0); nor.push(0, 0, 1); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  return orient({ pos, nor, idx });
};

// ---------- 행렬 ----------
/** x 쪽으로 sx 배 늘리고, x축으로 tilt 도 기울이고, z축으로 yaw 도 돌린 다음 y 쪽으로 my 만큼 옮기는 World */
export const world = (yaw, sx, tilt = 0, my = 0) => {
  const [c, s, C, T] = [Math.cos(yaw * D2R), Math.sin(yaw * D2R), Math.cos(tilt * D2R), Math.sin(tilt * D2R)];
  return [c * sx, s * sx, 0, 0, -s * C, c * C, T, 0, s * T, -c * T, C, 0, 0, my, 0, 1];
};
export const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** 왼쪽 위 3×3 의 역행렬을 전치한 것. 열이 a, b, c 이면 결과의 열은 b×c, c×a, a×b 를 행렬식으로 나눈 값이다. */
export const normalMatrix = M => {
  const a = M.slice(0, 3), b = M.slice(4, 7), c = M.slice(8, 11), k = 1 / dot3(a, cross3(b, c));
  return [...scale(cross3(b, c), k), 0, ...scale(cross3(c, a), k), 0, ...scale(cross3(a, b), k), 0, 0, 0, 0, 1];
};
/** 방향을 옮긴다. 이동은 더하지 않는다. */
export const dir = (M, v) => [0, 1, 2].map(i => M[i] * v[0] + M[4 + i] * v[1] + M[8 + i] * v[2]);
export const point = (M, v) => dir(M, v).map((x, i) => x + M[12 + i]);
/** 3×3 부분의 역행렬. 역행렬의 전치를 한 번 더 전치한다. */
export const inverse3 = M => { const n = normalMatrix(M); return [n[0], n[4], n[8], 0, n[1], n[5], n[9], 0, n[2], n[6], n[10], 0, 0, 0, 0, 1]; };

/** 화면의 점 (x, y) 를 눌렀을 때 닿는 곳. 물체 기준의 위치와 노멀을 돌려주고, 빗나가면 null 이다. */
export function hit(O, x, y, mesh, M) {
  const { pos, right, up, fwd } = O.cam, k = (x - O.w / 2) / O.f, l = (O.h / 2 - y) / O.f, inv = inverse3(M), flip = v => [v[0], O.lh ? -v[1] : v[1], v[2]];
  const o = dir(inv, flip(pos)), d = dir(inv, flip(fwd.map((f, i) => f + right[i] * k + up[i] * l))); let best = null, near = Infinity;
  const at = (a, i) => a.slice(i * 3, i * 3 + 3);
  for (let i = 0; i < mesh.idx.length; i += 3) {
    const t = mesh.idx.slice(i, i + 3), A = at(mesh.pos, t[0]), e1 = add(at(mesh.pos, t[1]), A, -1), e2 = add(at(mesh.pos, t[2]), A, -1), p = cross3(d, e2), det = dot3(e1, p);
    if (Math.abs(det) < 1e-9) continue;
    const s = add(o, A, -1), u = dot3(s, p) / det, q = cross3(s, e1), v = dot3(d, q) / det, w = dot3(e2, q) / det;
    if (u < 0 || v < 0 || u + v > 1 || w <= 0 || w >= near) continue;
    near = w; best = { pos: add(o, d, w), nor: norm([0, 1, 2].map(j => (1 - u - v) * mesh.nor[t[0] * 3 + j] + u * mesh.nor[t[1] * 3 + j] + v * mesh.nor[t[2] * 3 + j])) };
  }
  return best;
}
