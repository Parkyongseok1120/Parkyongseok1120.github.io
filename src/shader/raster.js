// GPU가 삼각형을 그리는 순서를 자바스크립트로 그대로 따라 한다. 파이프라인 장에서 꼭짓점, 버려진 삼각형, 칸의 수를 실제로 세어 보여 준다.
// 순서는 옮기기(project), 화면 밖과 뒷면 버리기(project 의 state), 칸 찾기와 깊이 비교(raster)이다.
import { D2R, pal, alpha, dot3 } from '../lab/engine.js';
import { point, dir, normalMatrix } from './mesh.js';

const at3 = (a, i) => a.slice(i * 3, i * 3 + 3), DOWN = 14 * D2R, ZOOM = 1.55;
export const ASPECT = 16 / 9;
/** 이 장들이 함께 쓰는 카메라. +X 를 보고 조금 아래로 기울였다. */
export const EYE = [-5, 0, 1.55];
const FWD = [Math.cos(DOWN), 0, -Math.sin(DOWN)], UP = [Math.sin(DOWN), 0, Math.cos(DOWN)];

/** 월드의 점을 [화면 가로, 화면 세로, 카메라에서 앞쪽으로 잰 거리]로 바꾼다. 화면은 -1 ~ 1 이고 위가 +1 이다. */
export function toScreen(p) {
  const d = p.map((x, i) => x - EYE[i]), z = dot3(d, FWD);
  return [ZOOM * d[1] / z, ZOOM * ASPECT * dot3(d, UP) / z, z];
}
/** 화면의 자리 (x, y) 를 z 만큼 앞으로 보낸 월드의 점. 카메라가 보는 범위를 그릴 때 쓴다. */
export const toWorld = (x, y, z) => EYE.map((e, i) => e + FWD[i] * z + (i === 1 ? x * z / ZOOM : 0) + UP[i] * y * z / ZOOM / ASPECT);

/** 삼각형을 화면의 네모로 자른다. 남은 모양의 꼭짓점을 돌려준다. */
export function clip(pts) {
  let s = pts.map(p => p.slice(0, 2));
  for (const [k, g] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
    const r = [], d = p => 1 - g * p[k];
    s.forEach((a, i) => { const b = s[(i + 1) % s.length], x = d(a), y = d(b); if (x >= 0) r.push(a); if (x * y < 0) r.push(a.map((v, j) => v + (b[j] - v) * x / (x - y))); });
    if (!(s = r).length) break;
  }
  return s;
}

/**
 * things 는 [{ mesh, W, color, flip }]. 삼각형마다 { thing, p: 화면의 세 점, w: 월드의 세 점, nor, back, state } 를 만든다.
 * state 는 'out'(화면 밖), 'back'(뒷면), 'cut'(화면에 걸침), 'in' 이다. both 가 참이면 뒷면도 남긴다.
 */
export function project(things, both = false) {
  return things.flatMap((thing, k) => {
    const { mesh: m, W } = thing, N = normalMatrix(W), list = [];
    for (let i = 0; i < m.idx.length; i += 3) {
      const t = m.idx.slice(i, i + 3), w = t.map(j => point(W, at3(m.pos, j))), p = w.map(toScreen), n = dir(N, at3(m.nor, t[0])), l = Math.hypot(...n);
      const turn = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]), back = turn >= 0; // 화면에서 시계 방향으로 돌면 앞면이다
      const inside = p.every(q => Math.abs(q[0]) <= 1 && Math.abs(q[1]) <= 1), left = inside ? p : clip(p);
      list.push({ thing: k, p, w, nor: n.map(x => x / l), back, state: left.length < 3 ? 'out' : back && !both ? 'back' : inside ? 'in' : 'cut' });
    }
    return list;
  });
}

const L = [-.55, -.45, .7].map(x => x / Math.hypot(.55, .45, .7));
/** 픽셀 셰이더가 하는 계산. 빛을 마주 볼수록 밝다. */
export const shade = (color, nor) => { const k = .3 + .7 * Math.max(0, dot3(nor, L)); return color.map(x => x * k); };

/**
 * w x h 칸에 삼각형을 차례로 그린다. 칸마다 { color, z } 가 남는다. steps 가 있으면 거리를 그 단계로 끊어서 적는다.
 * ran 은 픽셀 셰이더가 실행된 횟수, cover 는 삼각형이 덮은 칸의 수, log(칸) 은 그 칸에서 있었던 비교이다.
 */
export function raster(tris, things, w, h, { test = true, steps = 0, watch = -1 } = {}) {
  const color = Array(w * h).fill(null), z = new Float64Array(w * h).fill(Infinity), log = []; let ran = 0, cover = 0;
  const cut = steps ? d => Math.floor(d * steps) / steps : d => d;
  for (const t of tris) {
    if (t.state === 'out' || t.state === 'back') continue;
    const s = t.p.map(([x, y]) => [(x + 1) / 2 * w, (1 - y) / 2 * h]), [a, b, c] = s, area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (!area) continue;
    const xs = s.map(q => q[0]), ys = s.map(q => q[1]), col = shade(things[t.thing].color, t.back ? t.nor.map(x => -x) : t.nor);
    // 이웃한 삼각형이 같은 칸을 두 번 칠하지 않게, 정확히 변 위에 놓인 칸은 왼쪽 변이나 위쪽 변일 때만 넣는다
    const edge = (p, q, x, y) => { const v = ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / area, dy = (q[1] - p[1]) * area, dx = (q[0] - p[0]) * area; return [v, v > 0 || v === 0 && (dy < 0 || dy === 0 && dx > 0)]; };
    for (let j = Math.max(0, Math.floor(Math.min(...ys))); j < Math.min(h, Math.ceil(Math.max(...ys))); j++) for (let i = Math.max(0, Math.floor(Math.min(...xs))); i < Math.min(w, Math.ceil(Math.max(...xs))); i++) {
      const x = i + .5, y = j + .5, e = [edge(b, c, x, y), edge(c, a, x, y), edge(a, b, x, y)]; if (!e.every(q => q[1])) continue;
      const far = 1 / e.reduce((sum, q, k) => sum + q[0] / t.p[k][2], 0), d = cut(far), n = j * w + i, near = d < z[n];
      cover++;
      if (n === watch) log.push({ thing: t.thing, d, old: z[n], keep: !test || near });
      if (test && !near) continue;
      ran++; color[n] = col; z[n] = d;
    }
  }
  return { w, h, color, z, ran, cover, log };
}

export const css = c => `rgb(${c.map(x => Math.round(Math.min(1, Math.max(0, x)) * 255))})`;

/** 그림 위에 화면의 네모를 놓는다. room 이 크면 화면 밖이 많이 보인다. at 은 화면의 자리를 그림의 점으로 바꾼다. */
export function sheet(O, room = 0) {
  const w = Math.min(O.w - 12 - room * O.w, (O.h - 12 - room * O.h) * ASPECT), h = w / ASPECT, x = (O.w - w) / 2, y = (O.h - h) / 2, c = O.c;
  const at = ([a, b]) => [x + (a + 1) / 2 * w, y + (1 - b) / 2 * h];
  const trace = pts => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...at(p))); c.closePath(); };
  return {
    x, y, w, h, at,
    edge() { c.strokeStyle = pal.ink; c.lineWidth = 2; c.strokeRect(x, y, w, h); },
    grid(n, m) { if (w / n < 7) return; c.strokeStyle = pal.grid; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < n; i++) { c.moveTo(x + i * w / n, y); c.lineTo(x + i * w / n, y + h); } for (let j = 1; j < m; j++) { c.moveTo(x, y + j * h / m); c.lineTo(x + w, y + j * h / m); } c.stroke(); },
    /** 칸마다 paint(번호) 가 준 색을 칠한다. null 이면 비워 둔다. */
    cells(n, m, paint) { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const f = paint(j * n + i); if (!f) continue; c.fillStyle = f; const a = Math.floor(x + i * w / n), b = Math.floor(y + j * h / m); c.fillRect(a, b, Math.floor(x + (i + 1) * w / n) - a, Math.floor(y + (j + 1) * h / m) - b); } },
    pick(n, m, k) { if (k < 0) return; c.strokeStyle = pal.halo; c.lineWidth = 5; const r = [x + k % n * w / n, y + Math.floor(k / n) * h / m, w / n, h / m]; c.strokeRect(...r); c.strokeStyle = pal.b; c.lineWidth = 2.5; c.strokeRect(...r); },
    poly(pts, fill, line, wide = 1.5, dash = []) { if (pts.length < 2) return; trace(pts); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = wide; c.setLineDash(dash); c.stroke(); c.setLineDash([]); } },
    dot(p, col, r = 5) { c.fillStyle = col; c.beginPath(); c.arc(...at(p), r, 0, 7); c.fill(); c.strokeStyle = pal.halo; c.lineWidth = 1.5; c.stroke(); },
    text(px, py, t, col = pal.ink, size = 14, align = 'left') { c.font = `700 ${size}px ${pal.font}`; c.textAlign = align; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = pal.halo; c.strokeText(t, px, py); c.fillStyle = col; c.fillText(t, px, py); c.textAlign = 'left'; },
  };
}

/** 밖에서 본 그림에 카메라와 카메라가 보는 범위를 그린다. */
export function eyeLines(O, far = 9) {
  const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => toWorld(x, y, far)), near = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => toWorld(x, y, 1.6));
  q.forEach(p => O.line(EYE, p, alpha(pal.ink, .35), 1)); O.path([...near, near[0]], alpha(pal.ink, .7), 1.5);
  O.dot(EYE, pal.b, 7); O.text(EYE, '카메라', pal.b);
}
/** 화면 좌표 (x, y) 가 네모의 몇 번째 칸인지. 밖이면 -1 이다. */
export const cellAt = (O, x, y, n, m, room = 0) => { const s = sheet(O, room), i = Math.floor((x - s.x) / s.w * n), j = Math.floor((y - s.y) / s.h * m); return i < 0 || j < 0 || i >= n || j >= m ? null : [i, j]; };
