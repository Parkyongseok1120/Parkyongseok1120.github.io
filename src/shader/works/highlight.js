// 하이라이트의 픽셀 풀이. code/highlight.hlsl 의 PSMain 한 줄이 풀이 하나이다. 칸의 설명은 ../../lab/work.js 에 있다.
import { fmt, pick, dot3 } from '../../lab/engine.js';
import { norm } from '../../lab/math3.js';
import { n4 } from '../../lab/work.js';
import { light } from '../spot.js';
import { to, vec, sat, lamp, dotSteps, satStep, lightSteps, viewWork, halfWork, halfOf, mixSteps, colorOf, pairEnd, spotVals, ballSpot, eyeOf, putSpot } from '../lines.js';

export const BASE = [.62, .22, .28];
/** 그림을 누르기 전에 고른 것으로 치는 자리 */
export const SPOTS = { ball: { pos: [.6, .36, .7144], nor: [.6, .36, .7144] }, box: { pos: [1, .2, .2], nor: [1, 0, 0] }, knot: null };
const SHINE = 'float shine = pow(saturate(dot(N, H)), Sharpness);', STEP = 'shine *= step(0.0001, light);', COLOR = 'float3 color = BaseColor * (0.15 + 0.85 * light) + shine * ShineStrength;';

const lit = v => sat(dot3(v.n, lamp(v)));
/** [dot(N, H), 하이라이트] */
export const shineOf = v => { const d = dot3(v.n, halfOf(v)); return [d, lit(v) >= .0001 ? sat(d) ** v.sharp : 0]; };

const same = {
  vals: S => ({ ...spotVals(S, SPOTS), sharp: Math.round(S.sharp), str: to(S.strength, 2) }),
  on: (S, ch) => ch.show?.('spec'),
  put: (S, v, ch) => { Object.assign(S, { sharp: v.sharp, strength: v.str }); putSpot(S, v, ch); },
  gen: S => {
    const eye = eyeOf(S), around = pick([-20, 0, 35, 60, 90, 120]), up = pick([10, 30, 40, 60]), L = light(around, up), n = Math.random() < .75 ? ballSpot(eye, norm(L.map((x, i) => x + norm(eye)[i])), .3) : ballSpot(eye, norm(eye), 1.2);
    return { n, pos: n, eye, around, up, sharp: pick([2, 4, 8, 16, 24, 32]), str: pick([.5, .8, 1]) };
  },
};

export const work = [
  { ...viewWork, ...same },
  { ...halfWork, ...same },
  {
    id: 'light', t: '빛의 밝기 light 구하기', show: ['N', 'LightDir'], ...same,
    note: '§diffuse에서 한 것과 같은 계산입니다.',
    given: [['N', v => vec(v.n)], ['LightDir', v => vec(lamp(v))]],
    steps: v => lightSteps(v.n, lamp(v)),
    goal: v => { const L = lamp(v), len = s => v.n.reduce((t, x, i) => t + (x + s * L[i]) ** 2, 0); return sat((len(1) - len(-1)) / 4); },
  },
  {
    id: 'shine', t: '하이라이트 shine 구하기', show: ['N', 'H'], ...same,
    note: 'N과 H가 가까울수록 밝습니다. H와 light는 위의 풀이에서 구한 값입니다.',
    given: [['N', v => vec(v.n)], ['H', v => vec(halfOf(v))], ['Sharpness', v => v.sharp], ['light', v => n4(lit(v))]],
    guess: v => { const [, s] = shineOf(v); return s > .2 && s < .4 ? null : { q: '이 픽셀은 밝은 점 안에 있을까요? N과 H의 화살표를 비교해 보세요.', a: s >= .4, why: s >= .4 ? '두 방향이 가까워서 dot이 1에 가깝습니다. 거듭 곱해도 많이 줄지 않습니다.' : '두 방향이 벌어져 있거나 빛이 닿지 않는 면입니다. 거듭 곱하면 0에 가까워집니다.' }; },
    steps: v => {
      const H = halfOf(v), d = dot3(v.n, H), s = sat(d), p = s ** v.sharp, on = lit(v) >= .0001;
      return [
        ...dotSteps(v.n, H, 'N', 'H', SHINE), satStep(d, SHINE, '음수를 거듭 곱하면 부호가 오락가락하므로 먼저 0으로 자릅니다.'),
        { say: `같은 수를 ${v.sharp}번 곱한다`, f: 'pow(5번, Sharpness)', put: `{5}<sup>${v.sharp}</sup>`, n: p, tool: true, tol: .002, code: SHINE, why: '1보다 조금만 작아도 여러 번 곱하면 0에 가까워집니다. 0.99를 40번 곱하면 0.669, 0.9를 40번 곱하면 0.0148입니다.', trap: [[s * v.sharp, '한 번만 곱했습니다. pow는 같은 수를 Sharpness번 곱합니다.'], [s, '거듭 곱하지 않았습니다.']] },
        { say: '빛이 닿으면 1, 닿지 않으면 0을 곱한다', f: '6번 × step(0.0001, light)', put: `{6} × ${+on}`, n: on ? p : 0, tol: .002, code: STEP, why: `step(a, b)는 b가 a 이상이면 1입니다. light가 ${n4(lit(v))}이므로 ${+on}을 곱합니다.`, trap: [[p, '빛이 닿지 않는 면입니다. 0을 곱해 하이라이트를 지웁니다.'], [0, '빛이 닿는 면입니다. 1을 곱하므로 6번 줄의 값이 그대로 남습니다.']] },
      ];
    },
    goal: v => { if (lit(v) < .0001) return 0; const H = halfOf(v), len = s => v.n.reduce((t, x, i) => t + (x + s * H[i]) ** 2, 0); return sat((len(1) - len(-1)) / 4) ** v.sharp; },
  },
  {
    id: 'pixel', t: '누른 픽셀의 색 구하기', show: ['N', 'LightDir'], ...same,
    note: '표면의 색에 하이라이트를 더합니다. light와 shine은 위의 풀이에서 구한 값입니다.',
    given: [['light', v => n4(lit(v))], ['shine', v => n4(to(shineOf(v)[1], 4))], ['ShineStrength', v => fmt(v.str, 2)], ['BaseColor', () => vec(BASE)]],
    steps: v => {
      const l = to(lit(v), 4), s = to(shineOf(v)[1], 4), tol = .001;
      return mixSteps([
        { say: 'light에 0.85를 곱한다', f: '0.85 × light', put: `0.85 × ${l}`, n: .85 * l, tol, code: COLOR, why: '곱셈이 덧셈보다 먼저입니다. 0.15와 0.85를 더하면 1이라서 가장 밝은 곳이 1이 됩니다.', trap: [[(.15 + .85) * l, '덧셈을 먼저 했습니다. 곱셈을 먼저 합니다.']] },
        { say: '빛이 없는 곳의 밝기를 더한다', f: '밝기 = 0.15 + 1번', put: '0.15 + {1}', n: .15 + .85 * l, tol, code: COLOR, why: 'light가 0이어도 0.15만큼은 보입니다.', trap: [[.15 + l, '0.85를 곱하지 않은 light를 더했습니다.']] },
        { say: '하이라이트에 세기를 곱한다', f: 'shine × ShineStrength', put: `${s} × ${v.str}`, n: s * v.str, tol, code: COLOR, trap: [[s + v.str, '더했습니다. 세기는 곱합니다.']] },
      ], COLOR, { base: BASE, k: 2, more: 3, add: '하이라이트를 더한다' });
    },
    end(v, ch) { return pairEnd(colorOf(this.steps(v)), ch, v.eye, '모서리에서는 옆의 색과 섞이고, 밝은 점의 둘레에서는 자리가 조금만 달라도 색이 바뀝니다.'); },
    goal: v => Math.min(1, BASE[2] * .15 + BASE[2] * .85 * to(lit(v), 4) + v.str * to(shineOf(v)[1], 4)),
  },
];
