// 림 라이트의 픽셀 풀이. code/rim.hlsl 의 PSMain 한 줄이 풀이 하나이다. 칸의 설명은 ../../lab/work.js 에 있다.
import { fmt, pick, dot3 } from '../../lab/engine.js';
import { norm } from '../../lab/math3.js';
import { n4 } from '../../lab/work.js';
import { to, vec, sat, lamp, dotSteps, satStep, lightSteps, viewWork, toEye, mixSteps, colorOf, pairEnd, spotVals, ballSpot, eyeOf, putSpot } from '../lines.js';

export const BASE = [.36, .3, .56], TINT = [.45, .85, 1];
/** 그림을 누르기 전에 고른 것으로 치는 자리 */
export const SPOTS = { ball: { pos: [.8, -.36, .48], nor: [.8, -.36, .48] }, box: { pos: [1, .2, .2], nor: [1, 0, 0] }, knot: null };
const RIM = 'float rim = pow(1 - saturate(dot(N, V)), RimPower);', SIDE = 'rim *= lerp(1, light, LitSideOnly);', COLOR = 'float3 color = BaseColor * (0.25 + 0.75 * light) + RimColor * rim * RimStrength;';

const lit = v => to(sat(dot3(v.n, lamp(v))), 4);
/** 1에서 빼고 거듭 곱한 테두리 값 */
export const rimOf = v => (1 - sat(dot3(v.n, toEye(v)))) ** v.pow;
const kept = v => to(rimOf(v), 4) * (1 + (lit(v) - 1) * v.side);

const same = {
  vals: S => ({ ...spotVals(S, SPOTS), pow: to(S.power, 1), str: to(S.strength, 2), side: S.lit === 'on' ? 1 : 0 }),
  on: (S, ch) => ch.show?.('on'),
  put: (S, v, ch) => { Object.assign(S, { power: v.pow, strength: v.str, lit: v.side ? 'on' : 'off' }); putSpot(S, v, ch); },
  gen: S => { const eye = eyeOf(S), n = ballSpot(eye, norm(eye), 1.3); return { n, pos: n, eye, around: pick([-60, 0, 35, 60, 120, -128]), up: pick([10, 30, 40, 60]), pow: pick([1, 2, 3, 4]), str: pick([.5, 1, 1.2, 1.5]), side: pick([0, 0, 1]) }; },
};

export const work = [
  { ...viewWork, ...same },
  {
    id: 'rim', t: '테두리 값 rim 구하기', show: ['N'], ...same,
    note: '표면이 카메라를 볼수록 0, 옆으로 누울수록 1에 가깝습니다. V는 위의 풀이에서 구한 값입니다.',
    given: [['N', v => vec(v.n)], ['V', v => vec(toEye(v))], ['RimPower', v => fmt(v.pow, 1)]],
    guess: v => { const d = dot3(v.n, toEye(v)); return d > .35 && d < .65 ? null : { q: '이 픽셀은 물체의 가장자리에 가까울까요? 가까우면 rim이 큽니다.', a: d <= .35, why: d <= .35 ? '표면이 옆으로 누워 있습니다. N과 V의 dot이 작아서 1에서 빼면 큰 값이 남습니다.' : '표면이 카메라 쪽을 보고 있습니다. N과 V의 dot이 커서 1에서 빼면 작은 값이 남습니다.' }; },
    steps: v => {
      const V = toEye(v), d = dot3(v.n, V), s = sat(d), r = 1 - s;
      return [
        ...dotSteps(v.n, V, 'N', 'V', RIM), satStep(d, RIM, '꼭짓점 사이에서 섞은 노멀은 가장자리에서 카메라를 살짝 등질 수 있습니다. 그때 나오는 음수를 0으로 바꿉니다.'),
        { say: '1에서 뺀다', f: '1 − 5번', put: '1 − {5}', n: r, tol: .001, code: RIM, why: 'dot은 가운데가 크고 가장자리가 작습니다. 1에서 빼면 반대로 가장자리가 커집니다.', trap: [[s, '1에서 빼지 않았습니다. 이대로면 가장자리가 아니라 가운데가 밝아집니다.'], [s - 1, '순서가 바뀌었습니다. 1에서 5번 줄의 값을 뺍니다.']] },
        { say: v.pow === 1 ? 'RimPower가 1이라서 한 번만 쓴다' : `RimPower만큼 거듭 곱한다`, f: 'pow(6번, RimPower)', put: `{6}<sup>${v.pow}</sup>`, n: r ** v.pow, tool: v.pow % 1 !== 0 || v.pow > 2, tol: .001, code: RIM, why: '1에 가까운 값은 거의 그대로이고 작은 값은 금방 0이 됩니다. 그래서 RimPower가 클수록 테두리가 얇아집니다.', trap: [[r * v.pow, '한 번만 곱했습니다. pow는 같은 수를 거듭 곱합니다.'], [r, '거듭 곱하지 않았습니다.'], [s ** v.pow, '1에서 빼기 전의 값을 거듭 곱했습니다.']] },
      ];
    },
    goal: v => { const V = toEye(v), len = s => v.n.reduce((t, x, i) => t + (x + s * V[i]) ** 2, 0); return (1 - sat((len(1) - len(-1)) / 4)) ** v.pow; },
  },
  {
    id: 'light', t: '빛의 밝기 light 구하기', show: ['N', 'LightDir'], ...same,
    note: '§diffuse에서 한 것과 같은 계산입니다.',
    given: [['N', v => vec(v.n)], ['LightDir', v => vec(lamp(v))]],
    steps: v => lightSteps(v.n, lamp(v)),
    goal: v => { const L = lamp(v), len = s => v.n.reduce((t, x, i) => t + (x + s * L[i]) ** 2, 0); return sat((len(1) - len(-1)) / 4); },
  },
  {
    id: 'side', t: '빛을 받는 쪽만 남기기', show: ['N', 'LightDir'], ...same,
    note: 'LitSideOnly는 "빛을 받는 쪽만"을 켜면 1, 끄면 0입니다. lerp(a, b, t)는 a + (b − a) × t로 계산합니다.',
    given: [['rim', v => n4(to(rimOf(v), 4))], ['light', v => n4(lit(v))], ['LitSideOnly', v => v.side]],
    steps: v => {
      const r = to(rimOf(v), 4), l = lit(v), t = (l - 1) * v.side + 0, tol = .001;
      return [
        { say: 'light와 1의 차이에 LitSideOnly를 곱한다', f: '(light − 1) × LitSideOnly', put: `(${l} − 1) × ${v.side}`, n: t, tol, code: SIDE, why: 'a가 1, b가 light이고 t가 LitSideOnly입니다. 꺼 두면 0을 곱해서 없어집니다.', trap: [[(1 - l) * v.side, '순서가 바뀌었습니다. light에서 1을 뺍니다.'], [l * v.side, '1을 빼지 않았습니다.'], [l - 1, 'LitSideOnly를 곱하지 않았습니다.']] },
        { say: '1을 더한다', f: 'lerp(1, light, LitSideOnly)', put: '1 + {1}', n: 1 + t, tol, code: SIDE, why: '꺼 두면 1, 켜면 light가 됩니다.', trap: [[1 - t, '뺐습니다. 1번 줄의 값은 0이거나 음수이고, 그대로 더합니다.']] },
        { say: 'rim에 곱한다', f: 'rim × 2번', put: `${r} × {2}`, n: r * (1 + t), tol, code: SIDE, why: '1을 곱하면 테두리가 그대로이고, light를 곱하면 빛을 등진 쪽의 테두리가 없어집니다.', trap: [[r + 1 + t, '더했습니다. rim에 곱합니다.']] },
      ];
    },
    goal: v => to(rimOf(v), 4) * (v.side ? lit(v) : 1),
  },
  {
    id: 'pixel', t: '누른 픽셀의 색 구하기', show: ['N', 'LightDir'], ...same,
    note: '표면의 색에 테두리의 색을 더합니다. light와 rim은 위의 풀이에서 구한 값입니다.',
    given: [['light', v => n4(lit(v))], ['rim', v => n4(to(kept(v), 4))], ['RimStrength', v => fmt(v.str, 2)], ['BaseColor', () => vec(BASE)], ['RimColor', () => vec(TINT)]],
    steps: v => {
      const l = lit(v), r = to(kept(v), 4), tol = .001;
      return mixSteps([
        { say: 'light에 0.75를 곱한다', f: '0.75 × light', put: `0.75 × ${l}`, n: .75 * l, tol, code: COLOR, why: '곱셈이 덧셈보다 먼저입니다. 0.25와 0.75를 더하면 1이라서 가장 밝은 곳이 1이 됩니다.', trap: [[(.25 + .75) * l, '덧셈을 먼저 했습니다. 곱셈을 먼저 합니다.']] },
        { say: '빛이 없는 곳의 밝기를 더한다', f: '밝기 = 0.25 + 1번', put: '0.25 + {1}', n: .25 + .75 * l, tol, code: COLOR, why: 'light가 0이어도 0.25만큼은 보입니다.', trap: [[.25 + l, '0.75를 곱하지 않은 light를 더했습니다.']] },
        { say: '테두리에 세기를 곱한다', f: 'rim × RimStrength', put: `${r} × ${v.str}`, n: r * v.str, tol, code: COLOR, trap: [[r + v.str, '더했습니다. 세기는 곱합니다.']] },
      ], COLOR, { base: BASE, k: 2, more: 3, add: '테두리의 색을 더한다', tint: TINT, tintName: 'RimColor' });
    },
    end(v, ch) { return pairEnd(colorOf(this.steps(v)), ch, v.eye); },
    goal: v => Math.min(1, BASE[2] * .25 + BASE[2] * .75 * lit(v) + TINT[2] * v.str * to(kept(v), 4)),
  },
];
