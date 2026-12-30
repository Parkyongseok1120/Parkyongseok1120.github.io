// 빛 받기의 픽셀 풀이. 누른 픽셀의 색을 code/diffuse.hlsl 의 PSMain 과 같은 순서로 계산한다. 칸의 설명은 ../../lab/work.js 에 있다.
// scripts/check_work.mjs 가 Node 에서 바로 읽으므로 셰이더 파일을 불러오지 않는다.
import { fmt, pick, dot3 } from '../../lab/engine.js';
import { spotOf } from '../spot.js';
import { RGB, lamp, lightSteps, pairEnd, to, vec } from '../lines.js';

export const BASE = [.94, .62, .4];
/** 그림을 누르기 전에 고른 것으로 치는 자리 */
export const SPOTS = { ball: { pos: [.6, 0, .8], nor: [.6, 0, .8] }, box: { pos: [1, .2, .2], nor: [1, 0, 0] }, knot: null };

/** 노멀 n 인 픽셀의 [dot, 자른 값, 밝기, 색] */
export const shade = v => { const d = dot3(v.n, lamp(v)), l = Math.min(1, Math.max(0, d)), k = v.amb + (1 - v.amb) * l; return [d, l, k, BASE.map(b => b * k)]; };
const COLOR = 'float3 color = BaseColor * lerp(Ambient, 1, light);';

export const work = [{
  id: 'pixel', t: '누른 픽셀의 색 구하기',
  note: 'N은 누른 자리의 표면이 보는 방향이고 길이가 1입니다. LightDir은 표면에서 빛으로 가는 방향입니다.',
  given: [['N', v => vec(v.n)], ['LightDir', v => vec(lamp(v))], ['Ambient', v => fmt(v.amb, 2)], ['BaseColor', () => vec(BASE)]],
  vals: S => ({ n: spotOf(S, SPOTS).nor.map(x => to(x, 3)), around: S.around, up: S.up, amb: to(S.ambient, 2) }),
  on: (S, ch) => ch.show?.('lit'),
  put: (S, v) => Object.assign(S, { shape: 'ball', around: v.around, up: v.up, ambient: v.amb, spot: { shape: 'ball', pos: v.n, nor: v.n } }),
  gen: () => ({ n: pick([[.6, 0, .8], [0, .6, .8], [.8, 0, .6], [0, .8, .6], [.48, .64, .6], [.64, .48, .6], [.36, .48, .8], [.8, .6, 0]]), around: pick([-60, 0, 0, 30, 60, 90, 120, 180]), up: pick([0, 30, 40, 60]), amb: pick([0, .1, .2, .3, .4, .5]) }),
  guess: v => { const [d] = shade(v); return Math.abs(d) < .05 ? null : { q: '그림의 화살표를 보세요. 이 픽셀은 빛을 받을까요?', a: d > 0, why: d > 0 ? 'N과 LightDir이 이루는 각이 90°보다 작습니다. 그래서 dot이 0보다 큽니다.' : 'N과 LightDir이 이루는 각이 90°보다 큽니다. 빛을 등지고 있어서 dot이 음수입니다.' }; },
  steps: v => {
    const L = lamp(v), [, l, k, c] = shade(v), A = v.amb, tol = .001;
    return [
      ...lightSteps(v.n, L),
      { say: '1과 Ambient의 차이에 light를 곱한다', f: '(1 − Ambient) × light', put: `(1 − ${A}) × {5}`, n: (1 - A) * l, tol, code: COLOR, why: 'lerp(a, b, t)는 a + (b − a) × t입니다. a가 Ambient, b가 1이고 t가 light입니다.', trap: [[l, '1에서 Ambient를 뺀 값을 곱하지 않았습니다.'], [A * l, 'Ambient를 곱했습니다. 1에서 Ambient를 뺀 값을 곱합니다.'], [1 - A * l, '곱셈을 먼저 했습니다. 괄호 안의 뺄셈을 먼저 합니다.']] },
      { say: 'Ambient를 더한다', f: 'lerp(Ambient, 1, light)', put: `${A} + {6}`, n: k, tol, code: COLOR, why: 'light가 0이면 Ambient, 1이면 1이 나옵니다. 그래서 가장 어두운 곳의 밝기가 Ambient입니다.', trap: [[A + l, 'light를 그대로 더했습니다. 6번 줄의 값을 더합니다. 그래야 1을 넘지 않습니다.'], [A * (1 - A) * l, '곱했습니다. Ambient는 더합니다.']] },
      ...RGB.map((name, i) => ({
        say: `${name}에 밝기를 곱한다`, f: `BaseColor.${'rgb'[i]} × 밝기`, put: `${BASE[i]} × {7}`, n: c[i], tol, code: COLOR,
        why: ['색은 빨강, 초록, 파랑을 따로 계산합니다. 세 값에 같은 밝기를 곱해야 색은 그대로이고 어두워지기만 합니다.', '7번 줄의 밝기를 똑같이 곱합니다.', '7번 줄의 밝기를 똑같이 곱합니다.'][i],
        trap: [[BASE[i] + k, '더했습니다. 색에 밝기를 곱합니다.'], [BASE[i] * l, 'Ambient를 넣기 전의 light를 곱했습니다. 7번 줄의 값을 곱합니다.']],
      })),
    ];
  },
  end: (v, ch) => pairEnd(shade(v)[3], ch),
  // dot 을 다른 방법으로 구한다: (|N + L|² − |N − L|²) ÷ 4
  goal: v => { const L = lamp(v), len = s => v.n.reduce((t, x, i) => t + (x + s * L[i]) ** 2, 0), l = Math.min(1, Math.max(0, (len(1) - len(-1)) / 4)); return BASE[2] * (l + v.amb * (1 - l)); },
}];
