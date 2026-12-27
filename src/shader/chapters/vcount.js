// 꼭짓점의 수에 따라 버텍스 셰이더로 만들 수 있는 모양이 달라지는 것을 본다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal, alpha, clamp } from '../../lab/engine.js';
import { example } from '../example.js';
import { sheet } from '../mesh.js';
import vs from '../code/vcount.vert?raw';
import fs from '../code/vcount.frag?raw';

const N = { one: 1, two: 2, eight: 8, many: 48 }, W = 1.7;
const lift = (S, x, y) => { const t = clamp(Math.hypot(x, y) / S.radius, 0, 1); return 1 - t * t * (3 - 2 * t); };
const hits = S => { const n = N[S.shape]; let k = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) k += lift(S, (i / n * 2 - 1) * W, (j / n * 2 - 1) * W) > 0; return k; };

export default example({
  id: 'vcount',
  short: '꼭짓점의 수',
  title: '꼭짓점의 수',
  lead: `버텍스 셰이더는 있는 꼭짓점만 옮깁니다. 같은 코드도 꼭짓점이 적은 메시에서는 모양이 나오지 않습니다.`,
  terms: ['Height', 'Radius', 'lift', 'd', 'smoothstep', 'length', 'VSMain'],
  pics: [['out', '가운데를 위로 올린 판']],
  shapes: [['one', '1칸', sheet(1)], ['two', '2칸', sheet(2)], ['eight', '8칸', sheet(8)], ['many', '48칸', sheet(48)]],
  params: [['height', '올리는 높이', 0, 1.4, .01], ['radius', '올릴 반지름', .2, 1.7, .01]],
  checks: [['grid', '꼭짓점 보기']],
  passes: [{ vs, fs }],
  uniforms: S => ({ Height: S.height, Radius: S.radius }),
  mark(O, S) {
    const n = N[S.shape], P = (i, j) => { const x = (i / n * 2 - 1) * W, y = (j / n * 2 - 1) * W; return [x, y, S.height * lift(S, x, y) + .004]; }; if (S.grid !== 'on') return;
    const segs = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { if (i < n) segs.push([P(i, j), P(i + 1, j)]); if (j < n) segs.push([P(i, j), P(i, j + 1)]); }
    O.lines(segs, alpha(pal.ink, n > 20 ? .16 : .45), 1);
    if (n < 20) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const p = P(i, j); O.dot(p, p[2] > .01 ? pal.a : pal.muted, n > 4 ? 3.5 : 6); }
  },
  view: { dist: 6, yaw: -58, pitch: 30 },
  ground: -.5,
  play: () => ({ ms: 4000, lin: true, at: (u, v) => ({ height: v.height * (.5 + .5 * Math.cos(6.283 * u)) }) }),
  state: { shape: 'eight', height: .9, radius: 1.3, grid: 'on' },
  story: [
    { h: '가운데 올리기', t: `판의 가운데에서 떨어진 거리로 원을 만들었던 것처럼, 이번에는 거리로 높이를 정합니다. 가운데에 가까운 꼭짓점일수록 높이 올립니다.`, to: { shape: 'many', height: 0, radius: 1.3, grid: 'on' }, then: { height: .9 } },
    { h: '1칸이면', t: `같은 코드인데 아무 일도 일어나지 않습니다. 이 판의 꼭짓점은 네 귀퉁이에만 있고, 귀퉁이는 가운데에서 멀어서 올라가지 않습니다. 가운데에는 옮길 꼭짓점이 없습니다.`, to: { shape: 'one', height: .9, radius: 1.3, grid: 'on' } },
    { h: '조금 늘리면', t: `2칸이면 한가운데에 꼭짓점이 하나 생겨서 뾰족한 천막이 됩니다. 8칸이면 언덕처럼 보이지만 아직 각이 져 있습니다.`, to: { shape: 'two', height: .9, radius: 1.3, grid: 'on' } },
    { h: '알맞은 수', t: `48칸이면 부드럽습니다. 꼭짓점은 2401개이고, 버텍스 셰이더도 그만큼 실행됩니다. 모양이 매끈해 보이는 가장 적은 수를 고릅니다.`, to: { shape: 'many', height: .9, radius: 1.3, grid: 'on' } },
  ],
  why: [
    ['꼭짓점 사이가 평평한 이유', `삼각형은 언제나 평평합니다. 꼭짓점을 옮기면 삼각형이 기울기만 하고 휘지 않습니다. 굽은 면은 작은 삼각형을 많이 이어서 흉내 냅니다.`],
    ['멀리 있으면 줄이기', `멀리 있는 물체는 화면에서 작아서 꼭짓점이 많아도 티가 나지 않습니다. 거리에 따라 꼭짓점이 적은 메시로 바꾸는 방법을 LOD라고 합니다.`],
    ['작은 울퉁불퉁함', `벽돌의 작은 홈까지 꼭짓점으로 만들면 수가 너무 많아집니다. 이런 것은 모양을 두고 노멀맵으로 빛만 바꿉니다.`],
  ],
  uses: [
    ['지형', '높이 값을 적은 그림을 읽어 격자의 꼭짓점을 올립니다.'],
    ['발자국과 눈', '발이 닿은 곳의 꼭짓점을 내립니다.'],
    ['물결', '판의 꼭짓점을 sin으로 올리고 내립니다.'],
  ],
  mistakes: [
    '큰 바닥 하나를 꼭짓점 네 개로 만들고 물결을 넣습니다. 귀퉁이만 움직입니다.',
    '모든 메시의 꼭짓점을 늘립니다. 움직이지 않는 물체에서는 비용만 늘어납니다.',
    '올릴 폭을 칸보다 좁게 잡습니다. 그 안에 꼭짓점이 들어오지 않아 모양이 빠집니다.',
  ],
  missions: [
    { t: '2칸에서 올릴 반지름을 줄여 가운데만 올라오게 두기', c: S => S.shape === 'two' && S.radius < 1 },
    { t: '8칸에서 꼭짓점이 하나만 올라오게 반지름 줄이기', c: S => S.shape === 'eight' && hits(S) === 1 },
    { t: '48칸에서 꼭짓점 보기를 끄고 높이를 1 이상으로 올리기', c: S => S.shape === 'many' && S.grid === 'off' && S.height >= 1 },
  ],
  now: S => ({ Height: fmt(S.height, 2), Radius: fmt(S.radius, 2) }),
  calc: S => { const n = N[S.shape], v = (n + 1) ** 2; return `<div>꼭짓점 (${n} + 1) × (${n} + 1) = <b>${v}개</b></div><div>삼각형 ${n} × ${n} × 2 = ${n * n * 2}개</div><div>올라간 꼭짓점 <b>${hits(S)}개</b></div>`; },
});
