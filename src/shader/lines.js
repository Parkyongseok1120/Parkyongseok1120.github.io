// 픽셀 풀이에서 같이 쓰는 줄. 두 방향 비교하기, 길이를 1로 맞추기, 카메라로 가는 방향, 마지막에 두 색을 나란히 놓기.
// works/*.js 가 부른다. scripts/check_work.mjs 가 Node 에서 바로 읽으므로 셰이더 파일을 불러오지 않는다.
import { D2R, dot3, hyp } from '../lab/engine.js';
import { norm } from '../lab/math3.js';
import { n4 } from '../lab/work.js';
import { light, spotOf } from './spot.js';

export const to = (x, k) => +x.toFixed(k) + 0;
/** 식에 넣을 숫자. 음수는 괄호로 감싼다 */
export const par = x => x < 0 ? `(−${-x})` : `${x}`;
export const vec = a => `(${a.map(n4).join(', ')})`;
export const sat = x => Math.min(1, Math.max(0, x));
export const AXIS = [['x', '앞뒤'], ['y', '좌우'], ['z', '위아래']], RGB = ['빨강', '초록', '파랑'];
const TOL = .001, TWICE = '제곱이 아니라 2배를 했습니다. 같은 수를 두 번 곱합니다.';

/** 길이가 1인 방향을 넷째 자리로 적는다. 올림과 버림 가운데 길이가 1에 가장 가까운 쪽을 고른다. 그래야 여러 번 곱해도 화면의 색과 어긋나지 않는다. */
export function unit4(a) {
  let best = null, gap = Infinity;
  for (let k = 0; k < 8; k++) { const v = a.map((x, i) => to((Math.floor(x * 1e4 + 1e-6) + (k >> i & 1)) / 1e4, 4)), g = Math.abs(hyp(...v) - 1); if (g < gap - 1e-12) { gap = g; best = v; } }
  return best;
}
/** 빛의 방향을 넷째 자리로 */
export const lamp = v => light(v.around, v.up).map(x => to(x, 4));

/** 두 방향을 비교하는 네 줄. a, b 는 식에 넣을 숫자, A, B 는 이름 */
export function dotSteps(a, b, A, B, code) {
  const m = a.map((x, i) => x * b[i] + 0), d = dot3(a, b);
  return [
    ...AXIS.map(([k, name], i) => ({
      say: `${name}(${k})끼리 곱한다`, f: `${A}.${k} × ${B}.${k}`, put: `${par(a[i])} × ${par(b[i])}`, n: m[i], tol: TOL, code,
      why: ['dot은 두 방향의 x끼리, y끼리, z끼리 곱해서 더한 값입니다. 부호가 같으면 양수, 다르면 음수가 나옵니다.', '한쪽이 0이면 이 축은 결과에 영향을 주지 않습니다.', '두 방향이 모두 위를 보면 이 값이 커집니다.'][i],
      trap: [[a[i] + b[i], '더했습니다. 같은 축끼리는 곱합니다.']],
    })),
    { say: '세 값을 더한다', f: `dot(${A}, ${B})`, put: '{1} + {2} + {3}', n: d, tol: TOL, code, why: `${A}과 ${B}의 길이가 모두 1이라서 이 값이 두 방향이 이루는 각의 cos입니다. 똑바로 마주 보면 1, 직각이면 0입니다.`, trap: [[m[0] * m[1] * m[2], '곱했습니다. 축마다 곱한 값은 더합니다.'], [m.reduce((s, x) => s + Math.abs(x), 0), '음수의 부호를 뗐습니다. 음수는 그대로 더합니다.']] },
  ];
}
/** dot 을 0과 1 사이로 자르는 줄 */
export const satStep = (d, code, why) => ({ say: '0보다 작으면 0, 1보다 크면 1로 자른다', f: 'saturate(dot)', put: 'saturate({4})', n: sat(d), tol: TOL, code, why, trap: [[d, '음수를 자르지 않았습니다. saturate는 0보다 작은 값을 0으로 바꿉니다.'], [-d, '부호만 뗐습니다. 음수는 0이 됩니다.'], [1 - d, '1에서 뺐습니다. saturate는 0과 1 사이의 값을 그대로 둡니다.']] });
export const lightCode = 'float light = saturate(dot(N, LightDir));';
export const lightSteps = (n, L) => [...dotSteps(n, L, 'N', 'LightDir', lightCode), satStep(dot3(n, L), lightCode, '빛을 등진 곳은 dot이 음수입니다. 빛이 물체를 0보다 어둡게 만들 수는 없으므로 0으로 바꿉니다.')];

/** 1~3번 줄에서 구한 x, y, z 를 길이로 나누는 여덟 줄. raw 는 길이로 나누지 않았을 때 알려 줄 글 */
function lenSteps(d, code, raw) {
  const s = dot3(d, d), len = Math.sqrt(s);
  return [
    ...AXIS.map(([k], i) => ({ say: `${k}를 제곱한다`, f: `${k}²`, put: `{${i + 1}} × {${i + 1}}`, n: d[i] * d[i], code, why: i ? undefined : '길이를 구하려면 세 값을 제곱해서 더하고 제곱근을 구합니다. 음수도 제곱하면 양수입니다.', trap: [[2 * d[i], TWICE], [-d[i] * d[i], '음수를 두 번 곱하면 양수입니다.']] })),
    { say: '세 값을 더한다', f: '길이의 제곱', put: '{4} + {5} + {6}', n: s, code, trap: [[Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]), '제곱하지 않은 값을 더했습니다.']] },
    { say: '제곱근을 구한다', f: '길이', put: '√{7}', n: len, root: s, code, why: '이 값으로 나누면 길이가 1이 됩니다.', trap: [[s, '제곱근을 빼먹었습니다. 이 값은 길이의 제곱입니다.'], [s / 2, '반으로 나눴습니다. 제곱근은 제곱해서 그 값이 되는 수입니다.']] },
    ...AXIS.map(([k], i) => ({ say: `${k}를 길이로 나눈다`, f: `${k} ÷ 길이`, put: `{${i + 1}} ÷ {8}`, n: d[i] / len, tol: TOL, code, why: i ? undefined : '셋을 같은 수로 나누면 방향은 그대로이고 길이만 1이 됩니다. normalize가 하는 일입니다.', trap: [[d[i], raw], [d[i] / s, '제곱근을 빼먹고 나눴습니다. 7번 줄이 아니라 8번 줄의 길이로 나눕니다.'], [d[i] / 2, '2로 나눴습니다. 8번 줄의 길이로 나눠야 길이가 1이 됩니다.']] })),
  ];
}
/** 카메라로 가는 방향 V */
export const toEye = v => unit4(norm(v.eye.map((x, i) => x - v.pos[i])));
export const viewWork = {
  id: 'v', t: '카메라로 가는 방향 V 구하기', show: [],
  note: '누른 자리에서 카메라까지의 차이를 구하고 길이를 1로 맞춥니다. V는 보는 사람 쪽으로 곧장 오는 방향이라서 그림에 화살표로 나타낼 수 없습니다.',
  given: [['CameraPos', v => vec(v.eye)], ['누른 자리 posWS', v => vec(v.pos)]],
  steps: v => {
    const code = 'float3 V = normalize(CameraPos - i.posWS);', d = v.eye.map((x, i) => x - v.pos[i]);
    return [
      ...AXIS.map(([k, name], i) => ({ say: `${name}(${k})의 차이를 구한다`, f: `CameraPos.${k} − posWS.${k}`, put: `${par(v.eye[i])} − ${par(v.pos[i])}`, n: d[i] + 0, code, why: i ? undefined : '도착하는 곳에서 출발하는 곳을 뺍니다. 표면에서 카메라로 가므로 카메라의 위치가 앞에 옵니다.', trap: [[-d[i], '순서가 바뀌었습니다. 카메라 위치에서 표면 위치를 빼야 카메라로 가는 방향입니다.'], [v.eye[i] + v.pos[i], '더했습니다. 위치의 차이는 뺄셈으로 구합니다.']] })),
      ...lenSteps(d, code, '길이로 나누지 않았습니다. 이대로 dot에 넣으면 카메라가 멀수록 값이 커집니다.'),
    ];
  },
  end: v => `V는 ${vec(toEye(v))}입니다.`,
  goal: v => { const [x, y, z] = v.eye.map((e, i) => e - v.pos[i]); return Math.sin(Math.atan2(z, hyp(x, y))); },
};
/** 빛과 카메라의 가운데 방향 H */
export const halfOf = v => { const L = lamp(v), V = toEye(v); return unit4(norm(L.map((x, i) => x + V[i]))); };
export const halfWork = {
  id: 'h', t: '가운데 방향 H 구하기', show: ['LightDir', 'H'],
  note: '두 방향을 더하면 가운데를 가리킵니다. 길이는 1이 아니라서 다시 맞춰야 합니다. V는 위의 풀이에서 구한 값입니다.',
  given: [['LightDir', v => vec(lamp(v))], ['V', v => vec(toEye(v))]],
  steps: v => {
    const code = 'float3 H = normalize(LightDir + V);', L = lamp(v), V = toEye(v), d = L.map((x, i) => x + V[i]);
    return [
      ...AXIS.map(([k, name], i) => ({ say: `${name}(${k})끼리 더한다`, f: `LightDir.${k} + V.${k}`, put: `${par(L[i])} + ${par(V[i])}`, n: d[i] + 0, tol: TOL, code, why: i ? undefined : '길이가 같은 두 화살표를 더하면 그 합은 두 화살표의 한가운데를 지납니다.', trap: [[L[i] * V[i], '곱했습니다. 가운데 방향은 더해서 구합니다.'], [L[i] - V[i], '뺐습니다. 두 방향을 더합니다.']] })),
      ...lenSteps(d, code, 'H의 길이를 1로 맞추지 않았습니다. 이대로 쓰면 pow를 거치면서 하이라이트의 세기가 크게 달라집니다.'),
    ];
  },
  end: v => `H는 ${vec(halfOf(v))}입니다.`,
  goal: v => { const L = lamp(v), V = toEye(v); return (L[2] + V[2]) / Math.sqrt(dot3(L, L) + dot3(V, V) + 2 * dot3(L, V)); },
};

/** 색에 밝기를 곱하고 더할 빛을 더하는 줄. base, more 는 줄 번호. 1을 넘는 색에만 자르는 줄이 붙는다 */
export function mixSteps(L, code, { base, k, more, add, tint, tintName }) {
  RGB.forEach((name, i) => {
    const c = 'rgb'[i], lit = base[i] * L[k - 1].n; L.push({ say: `${name}에 밝기를 곱한다`, f: `BaseColor.${c} × 밝기`, put: `${base[i]} × {${k}}`, n: lit, tol: TOL, code, why: i ? undefined : '색은 빨강, 초록, 파랑을 따로 계산합니다.', trap: [[base[i] + L[k - 1].n, '더했습니다. 색에 밝기를 곱합니다.']] });
    let plus = L[more - 1].n, at = more; const a = L.length;
    if (tint) { plus *= tint[i]; L.push({ say: `더할 빛의 ${name}을 구한다`, f: `${tintName}.${c} × ${more}번`, put: `${tint[i]} × {${more}}`, n: plus, tol: TOL, code, trap: [[tint[i] + L[more - 1].n, '더했습니다. 색에 세기를 곱합니다.']] }); at = L.length; }
    L.push({ say: add, f: `${a}번 + ${at}번`, put: `{${a}} + {${at}}`, n: lit + plus, tol: TOL, code, why: i ? undefined : '표면의 색에 곱하지 않고 더합니다. 그래서 어두운 색 위에서도 빛이 보입니다.', trap: [[lit * plus, '곱했습니다. 튕겨 온 빛은 표면의 색에 더합니다.'], [lit, '빛을 더하지 않았습니다.']] });
    if (lit + plus > 1) L.push({ say: '1을 넘었으므로 1로 자른다', f: 'saturate(color)', put: `saturate({${L.length}})`, n: 1, tol: TOL, code: 'return float4(saturate(color), 1);', why: '화면은 1보다 밝은 색을 나타낼 수 없습니다.', trap: [[lit + plus, '1을 넘는 값을 그대로 두었습니다.']] });
  });
  return L;
}
/** 풀이의 줄에서 마지막 색을 꺼낸다 */
export const colorOf = L => [1, 2, 3].map(i => { const next = i < 3 ? L.findIndex(s => s.f === `BaseColor.${'rgb'[i]} × 밝기`) : L.length; return L[next - 1].n; });

/** 계산한 색과 화면에서 읽은 색을 나란히 놓는다. eye 는 문제를 낼 때의 카메라 위치 */
export function pairEnd(color, ch, eye, far = '모서리나 가장자리에서는 옆의 색과 섞여서 달라질 수 있습니다.') {
  const mine = color.map(x => Math.round(sat(x) * 255)), moved = eye && ch?.S?.eye && hyp(...eye.map((x, i) => x - ch.S.eye[i])) > .01, seen = moved ? null : ch?.seen, box = (t, c) => `<span><i style="background:rgb(${c})"></i>${t}<br><b>(${c.join(', ')})</b></span>`;
  const say = moved ? '문제를 낸 뒤에 보는 방향이 바뀌어서 화면의 색과 비교하지 않았습니다. 이 색은 카메라의 위치에 따라 달라집니다.'
    : !seen ? '고른 자리가 가려졌거나 물체의 가장자리라서 화면의 색을 읽지 못했습니다. 그림을 끌어서 그 자리가 앞에 오게 돌려 보세요.'
    : (d => d <= 2 ? `두 색의 차이는 ${d}입니다.${d ? ' 반올림해서 생긴 차이입니다.' : ''}` : `두 색의 차이는 ${d}입니다. ${far}`)(Math.max(...mine.map((x, i) => Math.abs(x - seen[i]))));
  return `화면은 색을 0부터 255까지로 나타냅니다. 결과에 255를 곱하고 반올림해 화면의 색과 비교합니다.<span class="pair">${box('계산한 색', mine)}${seen ? box('화면에서 읽은 색', seen) : ''}</span>${say}`;
}

/** 처음에 보는 카메라의 위치. 예제의 view 와 같다 */
const EYE = ((d, y, p) => [d * Math.cos(p) * Math.cos(y), -d * Math.cos(p) * Math.sin(y), d * Math.sin(p)])(5.4, -52 * D2R, 18 * D2R);
/** 카메라가 있어야 구할 수 있는 장의 값 */
export const spotVals = (S, spots) => { const { pos, nor } = spotOf(S, spots); return { n: unit4(nor), pos: pos.map(x => to(x, 4)), eye: (S.eye ?? EYE).map(x => to(x, 4)), around: S.around, up: S.up }; };
/** 공에서 카메라가 볼 수 있는 자리를 고른다. toward 쪽에서 wide 만큼 흩어진다 */
export function ballSpot(eye, toward, wide) {
  for (let i = 0; ; i++) { const n = unit4(norm(toward.map(x => x + (Math.random() * 2 - 1) * (i < 40 ? wide : 2)))); if (dot3(n, eye.map((x, k) => x - n[k])) > .4) return n; }
}
export const eyeOf = S => (S?.eye ?? EYE).map(x => to(x, 4));
/** 문제의 값을 그림에 넣는다. 카메라도 문제를 낼 때의 자리로 옮긴다 */
export const putSpot = (S, v, ch) => { Object.assign(S, { shape: 'ball', around: v.around, up: v.up, spot: { shape: 'ball', pos: v.pos, nor: v.n } }); ch?.look?.(v.eye); };
