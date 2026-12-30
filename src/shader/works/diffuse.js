// 빛 받기의 픽셀 풀이. 누른 픽셀의 색을 code/diffuse.hlsl 의 PSMain 과 같은 순서로 계산한다. 칸의 설명은 ../../lab/work.js 에 있다.
// scripts/check_work.mjs 가 Node 에서 바로 읽으므로 셰이더 파일을 불러오지 않는다.
import { fmt, pick, dot3 } from '../../lab/engine.js';
import { n4 } from '../../lab/work.js';
import { light, spotOf } from '../spot.js';

export const BASE = [.94, .62, .4];
/** 그림을 누르기 전에 고른 것으로 치는 자리 */
export const SPOTS = { ball: { pos: [.6, 0, .8], nor: [.6, 0, .8] }, box: { pos: [1, .2, .2], nor: [1, 0, 0] }, knot: null };

const to = (x, k) => +x.toFixed(k) + 0, par = x => x < 0 ? `(−${-x})` : `${x}`, vec = a => `(${a.map(n4).join(', ')})`, up = c => c.map(x => Math.round(Math.min(1, x) * 255));
/** 풀이에 적는 빛의 방향. 넷째 자리에서 반올림한다 */
const lamp = v => light(v.around, v.up).map(x => to(x, 4));
/** 노멀 n 인 픽셀의 [dot, 자른 값, 밝기, 색] */
export const shade = v => { const d = dot3(v.n, lamp(v)), l = Math.min(1, Math.max(0, d)), k = v.amb + (1 - v.amb) * l; return [d, l, k, BASE.map(b => b * k)]; };
const LIGHT = 'float light = saturate(dot(N, LightDir));', COLOR = 'float3 color = BaseColor * lerp(Ambient, 1, light);';
const AXIS = [['x', '앞뒤'], ['y', '좌우'], ['z', '위아래']], RGB = ['빨강', '초록', '파랑'];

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
    const L = lamp(v), [d, l, k, c] = shade(v), A = v.amb, m = v.n.map((x, i) => x * L[i] + 0), tol = .001;
    return [
      ...AXIS.map(([a, name], i) => ({
        say: `${name}(${a})끼리 곱한다`, f: `N.${a} × LightDir.${a}`, put: `${par(v.n[i])} × ${par(L[i])}`, n: m[i], tol, code: LIGHT,
        why: ['dot은 두 방향의 x끼리, y끼리, z끼리 곱해서 더한 값입니다. 부호가 같으면 양수, 다르면 음수가 나옵니다.', '한쪽이 0이면 이 축은 결과에 영향을 주지 않습니다.', '빛이 위에 있고 표면도 위를 보면 이 값이 커집니다.'][i],
        trap: [[v.n[i] + L[i], '더했습니다. 같은 축끼리는 곱합니다.']],
      })),
      { say: '세 값을 더한다', f: 'dot(N, LightDir)', put: '{1} + {2} + {3}', n: d, tol, code: LIGHT, why: 'N과 LightDir의 길이가 모두 1이라서 이 값이 두 방향이 이루는 각의 cos입니다. 똑바로 마주 보면 1, 직각이면 0입니다.', trap: [[m[0] * m[1] * m[2], '곱했습니다. 축마다 곱한 값은 더합니다.'], [m.reduce((s, x) => s + Math.abs(x), 0), '음수의 부호를 뗐습니다. 음수는 그대로 더합니다.']] },
      { say: '0보다 작으면 0, 1보다 크면 1로 자른다', f: 'saturate(dot)', put: 'saturate({4})', n: l, tol, code: LIGHT, why: '빛을 등진 곳은 dot이 음수입니다. 빛이 물체를 0보다 어둡게 만들 수는 없으므로 0으로 바꿉니다.', trap: [[d, '음수를 자르지 않았습니다. saturate는 0보다 작은 값을 0으로 바꿉니다.'], [-d, '부호만 뗐습니다. 음수는 0이 됩니다.'], [1 - d, '1에서 뺐습니다. saturate는 0과 1 사이의 값을 그대로 둡니다.']] },
      { say: '1과 Ambient의 차이에 light를 곱한다', f: '(1 − Ambient) × light', put: `(1 − ${A}) × {5}`, n: (1 - A) * l, tol, code: COLOR, why: 'lerp(a, b, t)는 a + (b − a) × t입니다. a가 Ambient, b가 1이고 t가 light입니다.', trap: [[l, '1에서 Ambient를 뺀 값을 곱하지 않았습니다.'], [A * l, 'Ambient를 곱했습니다. 1에서 Ambient를 뺀 값을 곱합니다.'], [1 - A * l, '곱셈을 먼저 했습니다. 괄호 안의 뺄셈을 먼저 합니다.']] },
      { say: 'Ambient를 더한다', f: 'lerp(Ambient, 1, light)', put: `${A} + {6}`, n: k, tol, code: COLOR, why: 'light가 0이면 Ambient, 1이면 1이 나옵니다. 그래서 가장 어두운 곳의 밝기가 Ambient입니다.', trap: [[A + l, 'light를 그대로 더했습니다. 6번 줄의 값을 더합니다. 그래야 1을 넘지 않습니다.'], [A * (1 - A) * l, '곱했습니다. Ambient는 더합니다.']] },
      ...RGB.map((name, i) => ({
        say: `${name}에 밝기를 곱한다`, f: `BaseColor.${'rgb'[i]} × 밝기`, put: `${BASE[i]} × {7}`, n: c[i], tol, code: COLOR,
        why: ['색은 빨강, 초록, 파랑을 따로 계산합니다. 세 값에 같은 밝기를 곱해야 색은 그대로이고 어두워지기만 합니다.', '7번 줄의 밝기를 똑같이 곱합니다.', '7번 줄의 밝기를 똑같이 곱합니다.'][i],
        trap: [[BASE[i] + k, '더했습니다. 색에 밝기를 곱합니다.'], [BASE[i] * l, 'Ambient를 넣기 전의 light를 곱했습니다. 7번 줄의 값을 곱합니다.']],
      })),
    ];
  },
  end: (v, ch) => {
    const mine = up(shade(v)[3]), seen = ch?.seen, box = (t, c) => `<span><i style="background:rgb(${c})"></i>${t}<br><b>(${c.join(', ')})</b></span>`;
    const say = !seen ? '고른 자리가 가려졌거나 물체의 가장자리라서 화면의 색을 읽지 못했습니다. 그림을 끌어서 그 자리가 앞에 오게 돌려 보세요.'
      : (d => d <= 2 ? `두 색의 차이는 ${d}입니다.${d ? ' 반올림해서 생긴 차이입니다.' : ''}` : `두 색의 차이는 ${d}입니다. 모서리나 가장자리에서는 옆의 색과 섞여서 달라질 수 있습니다.`)(Math.max(...mine.map((x, i) => Math.abs(x - seen[i]))));
    return `화면은 색을 0부터 255까지로 나타냅니다. 결과에 255를 곱하고 반올림해 화면의 색과 비교합니다.<span class="pair">${box('계산한 색', mine)}${seen ? box('화면에서 읽은 색', seen) : ''}</span>${say}`;
  },
  // dot 을 다른 방법으로 구한다: (|N + L|² − |N − L|²) ÷ 4
  goal: v => { const L = lamp(v), len = s => v.n.reduce((t, x, i) => t + (x + s * L[i]) ** 2, 0), l = Math.min(1, Math.max(0, (len(1) - len(-1)) / 4)); return BASE[2] * (l + v.amb * (1 - l)); },
}];
