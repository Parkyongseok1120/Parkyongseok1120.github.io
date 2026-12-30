// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, TAU, fmt, PN, pal, alpha, pick, Cv, View, seg, rng, segHTML, rngHTML } from '../engine.js';
import { n4 } from '../work.js';

const cosD = th => Math.cos(th * D2R), sinD = th => Math.sin(th * D2R), circle = S => { S.mode = 'circle'; };
const deg = v => `${fmt(v, 1)}°`, whole = S => +S.th.toFixed(1);
const RAD_MODE = '계산기가 라디안으로 맞춰져 있습니다. 도(°)로 바꾸고 다시 계산합니다.';

const work = [
  {
    id: 'rad', t: '도를 라디안으로 바꾸기',
    given: [['각도 θ', v => deg(v.th)], ['반지름 r', v => v.r]],
    vals: S => ({ th: whole(S), r: S.r }), on: circle, put: (S, v) => Object.assign(S, v),
    gen: () => ({ th: pick([20, 30, 40, 45, 60, 75, 90, 120, 150, 210, 240, 300]), r: pick([1.5, 2, 2.5, 3]) }),
    guess: ({ th }) => ({ q: `${deg(th)}를 라디안으로 바꾸면 3.14보다 클까요?`, a: th > 180, why: `180°가 π, 약 3.14라디안입니다. ${deg(th)}는 180°보다 ${th > 180 ? '큽니다' : '작습니다'}.` }),
    steps: ({ th, r }) => [
      { say: '180°의 몇 배인지 구한다', f: 'θ ÷ 180', put: `${th} ÷ 180`, n: th / 180, why: '180°가 π라디안이라서 180°를 기준으로 잡습니다. 각도는 원의 크기와 상관이 없으므로 반지름은 쓰지 않습니다.', trap: [[r / 180, '반지름을 넣었습니다. 각도 θ를 180으로 나눕니다.'], [180 / th, '나누는 순서가 바뀌었습니다. θ를 180으로 나눕니다.'], [th / 360, '360으로 나눴습니다. π라디안은 반 바퀴인 180°입니다.']] },
      { say: 'π를 곱한다', f: 'θ × π ÷ 180', put: '{1} × π', n: th * D2R, tool: true, why: '180°의 배수만큼 π도 똑같이 늘어납니다.', trap: [[th / 180 / Math.PI, 'π로 나눴습니다. 1번 줄의 값에 π를 곱합니다.'], [r * Math.PI / 180, '반지름을 넣었습니다. 1번 줄의 값에 π를 곱합니다.'], [th * D2R * r, '반지름까지 곱했습니다. 그 값은 각도가 아니라 호의 길이입니다.']] },
    ],
    goal: v => v.th * D2R,
  },
  {
    id: 'cos30', t: 'cos 30°를 도형으로 구하기', one: true,
    note: '한 변이 1인 정삼각형을 반으로 자르면 각이 30°, 60°, 90°인 삼각형이 나옵니다. 그림의 점선이 잘라 낸 반쪽입니다.',
    given: [['정삼각형의 한 변', () => 1], ['구할 값', () => 'cos 30°']],
    vals: () => ({}), on: S => { S.mode = 'circle'; S.th = 30; S.r = 1; }, gen: () => ({}),
    guess: () => ({ q: 'cos 30°는 0.5보다 클까요?', a: true, why: '30°에 붙은 변은 맞은편 변보다 깁니다. 맞은편 변이 0.5이므로 cos 30°는 0.5보다 큽니다.' }),
    steps: () => [
      { say: '정삼각형의 한 변을 반으로 자른다', f: '짧은 변', put: '1 ÷ 2', n: .5, why: '정삼각형의 세 각은 모두 60°입니다. 한 각을 반으로 가르면 30°가 되고, 맞은편 변도 반으로 나뉩니다.' },
      { say: '짧은 변을 제곱한다', f: '짧은 변²', put: '{1} × {1}', n: .25, why: '직각삼각형이므로 §pytha의 피타고라스 정리를 쓸 수 있습니다.', trap: [[1, '제곱이 아니라 2배를 했습니다. 같은 수를 두 번 곱합니다.']] },
      { say: '빗변의 제곱에서 뺀다', f: '1² − 짧은 변²', put: '1 − {2}', n: .75, why: '빗변은 정삼각형의 한 변이라서 1이고, 제곱해도 1입니다.', trap: [[1.25, '더했습니다. 빗변을 알고 있으므로 뺍니다.'], [.5, '제곱하지 않은 0.5를 뺐습니다. 2번 줄의 값을 뺍니다.']] },
      { say: '제곱근을 구한다. 30°에 붙은 변이다', f: 'cos 30°', put: '√{3}', n: Math.sqrt(.75), root: .75, why: '빗변이 1이라서 30°에 붙은 변의 길이가 그대로 cos 30°입니다. 맞은편 변 0.5는 sin 30°입니다.', trap: [[.5, '0.5는 30°의 맞은편 변이라서 sin 30°입니다. cos은 각에 붙은 변입니다.'], [.75, '제곱근을 빼먹었습니다. 이 값은 cos 30°의 제곱입니다.']] },
    ],
    end: () => '이 방법은 30°, 45°, 60°처럼 도형이 떨어지는 각도에서만 됩니다. 아래의 풀이로 구한 cos 30°도 0.8660입니다.',
    goal: () => cosD(30),
  },
  {
    id: 'cosx', t: '아무 각도의 cos 구하기',
    eq: ['cos x ≈ 1 − x²/2', '+ x⁴/24', '− x⁶/720'].map(x => `<span>${x}</span>`).join(' '),
    note: '더하고 빼는 항이 늘어날수록 cos에 가까워집니다. 0°와 90° 사이에서 네 항까지 쓰면 차이가 0.001보다 작습니다.',
    given: [['각도 θ', v => deg(v.th)]],
    vals: S => ({ th: whole(S) }), on: S => { S.mode = 'circle'; S.r = 1; }, put: (S, v) => Object.assign(S, v),
    gen: () => ({ th: pick([20, 25, 30, 35, 40, 50, 55, 60, 70, 110, 130, 150, 200, 230, 310, 340]) }),
    guess: ({ th }) => { const plus = th < 90 || th > 270; return { q: `cos ${deg(th)}는 0보다 클까요?`, a: plus, why: `${deg(th)}인 점은 원의 ${plus ? '오른쪽' : '왼쪽'}에 있어서 가로 좌표가 ${plus ? '양수' : '음수'}입니다.` }; },
    steps: ({ th }) => {
      const L = [], add = s => { L.push(s); return `{${L.length}}`; }, minus = th > 90 && th < 270, a = th <= 90 ? th : th <= 180 ? 180 - th : th < 270 ? th - 180 : 360 - th;
      const x = a * D2R, x2 = x * x, x4 = x2 * x2, x6 = x4 * x2, p1 = 1 - x2 / 2, p2 = p1 + x4 / 24, p3 = p2 - x6 / 720;
      const twice = '제곱이 아니라 2배를 했습니다. 같은 수를 두 번 곱합니다.';
      const A = th <= 90 ? `${th}` : add({ say: '0°와 90° 사이의 각도로 바꾼다', f: th <= 180 ? '180 − θ' : th < 270 ? 'θ − 180' : '360 − θ', put: th <= 180 ? `180 − ${th}` : th < 270 ? `${th} − 180` : `360 − ${th}`, n: a, why: `원 위에서 가로축까지 잰 각도입니다. ${minus ? '가로 길이는 같고 방향만 왼쪽이라서, 마지막 줄에서 음수로 바꿉니다.' : '가로 길이와 방향이 모두 같아서 값을 그대로 쓰면 됩니다.'} x가 크면 네 항만으로는 값이 크게 어긋납니다.` });
      const X = add({ say: '라디안으로 바꾼다', f: 'x', put: `${A} × π ÷ 180`, n: x, tool: true, why: '이 식의 x는 라디안으로 잰 각도입니다.', trap: [[a, '도(°)를 그대로 넣었습니다. π를 곱하고 180으로 나눕니다.'], ...(a < th ? [[th * D2R, '1번 줄에서 바꾼 각도를 써야 합니다.']] : [])] });
      const X2 = add({ say: 'x를 제곱한다', f: 'x²', put: `${X} × ${X}`, n: x2, trap: [[2 * x, twice]] });
      const H = add({ say: '2로 나눈다', f: 'x²/2', put: `${X2} ÷ 2`, n: x2 / 2 });
      const P1 = add({ say: '1에서 뺀다', f: '1 − x²/2', put: `1 − ${H}`, n: p1, term: 1, why: '두 항까지 계산한 값입니다. 오른쪽 그래프에서 처음에는 cos과 겹치고, 각도가 커지면 아래로 벗어납니다.', trap: [[1 + x2 / 2, '더했습니다. 이 항은 1에서 뺍니다.'], [1 - x2, '2로 나누지 않은 값을 뺐습니다.']] });
      const X4 = add({ say: 'x²을 한 번 더 제곱한다', f: 'x⁴ = x² × x²', put: `${X2} × ${X2}`, n: x4, tol: Math.max(.0002, x4 * .005), trap: [[2 * x2, twice]] });
      const Q = add({ say: '24로 나눈다', f: 'x⁴/24', put: `${X4} ÷ 24`, n: x4 / 24, tol: Math.max(.0001, x4 / 24 * .01), why: '24는 4 × 3 × 2 × 1입니다. 앞의 2는 2 × 1이고, 뒤의 720은 6부터 1까지 곱한 수입니다.', trap: [[x4 / 4, '4가 아니라 24로 나눕니다.']] });
      const P2 = add({ say: '앞의 값에 더한다', f: '1 − x²/2 + x⁴/24', put: `${P1} + ${Q}`, n: p2, tol: .0005, term: 2, why: '세 항까지 계산한 값입니다. 부호는 빼기와 더하기가 번갈아 나옵니다.', trap: [[p1 - x4 / 24, '뺐습니다. 이 항은 더합니다.']] });
      const X6 = add({ say: 'x²을 한 번 더 곱한다', f: 'x⁶ = x⁴ × x²', put: `${X4} × ${X2}`, n: x6, tol: Math.max(.0002, x6 * .005), trap: [[x4 * x4, 'x⁴을 제곱했습니다. x⁴에는 x²을 곱합니다.']] });
      const S6 = add({ say: '720으로 나눈다', f: 'x⁶/720', put: `${X6} ÷ 720`, n: x6 / 720, tol: x6 / 720 < 5e-5 ? Math.max(1e-7, x6 / 720 * .4) : .00006, trap: [[x6 / 6, '6이 아니라 720으로 나눕니다.']] });
      const P3 = add({ say: '앞의 값에서 뺀다', f: minus ? `cos ${deg(a)}` : `cos ${deg(th)}`, put: `${P2} − ${S6}`, n: p3, tol: .0005, term: 3, why: '네 항까지 계산한 값입니다. 뒤에 남은 항은 아주 작아서 여기서 멈춥니다.', trap: [[p2 + x6 / 720, '더했습니다. 이 항은 뺍니다.']] });
      if (minus) add({ say: '왼쪽에 있는 점이므로 음수로 바꾼다', f: `cos ${deg(th)}`, put: `−1 × ${P3}`, n: -p3, tol: .0005, why: `${deg(th)}인 점은 원의 왼쪽에 있어서 가로 좌표가 음수입니다.` });
      return L;
    },
    end: ({ th }) => `계산기로 구한 cos ${deg(th)}는 ${n4(cosD(th))}입니다.${th === 30 ? ' 도형으로 구한 값과도 같습니다.' : ''}`,
    goal: v => cosD(v.th), eps: .001,
  },
  {
    id: 'xy', t: '반지름이 r일 때 x, y 구하기',
    eq: '(x, y) = (r cos θ, r sin θ)',
    given: [['반지름 r', v => v.r], ['각도 θ', v => deg(v.th)]],
    vals: S => ({ th: whole(S), r: S.r }), on: circle, put: (S, v) => Object.assign(S, v),
    gen: () => ({ th: pick([20, 25, 35, 40, 50, 65, 70, 110, 130, 160, 200, 320]), r: pick([1.5, 2, 2.5, 3, 4, 5]) }),
    guess: ({ r }) => ({ q: `x가 ${r}보다 클 수 있을까요?`, a: false, why: `점은 반지름이 ${r}인 원 위에 있어서 가로로 ${r}보다 멀리 갈 수 없습니다.` }),
    steps: ({ th, r }) => {
      const c = cosD(th), s = sinD(th), no = '반지름이 1일 때의 값입니다. r을 곱해야 합니다.', div = 'r로 나눴습니다. 원이 커지면 좌표도 커지므로 r을 곱합니다.';
      return [
        { say: 'cos θ를 구한다', f: 'cos θ', put: `cos ${th}°`, n: c, tool: true, why: '반지름이 1인 원에서의 가로 좌표입니다.', trap: [[s, 'sin θ를 구했습니다. x에는 각에 붙은 변인 cos θ를 씁니다.'], [Math.cos(th), RAD_MODE]] },
        { say: 'r을 곱해 x를 구한다', f: 'x = r cos θ', put: `${r} × {1}`, n: r * c, why: '반지름이 r배가 되면 삼각형의 모든 변도 r배가 됩니다.', trap: [[c, no], [c / r, div], [r / c, div]] },
        { say: 'sin θ를 구한다', f: 'sin θ', put: `sin ${th}°`, n: s, tool: true, why: '반지름이 1인 원에서의 세로 좌표입니다.', trap: [[c, 'cos θ를 구했습니다. y에는 맞은편 변인 sin θ를 씁니다.'], [Math.sin(th), RAD_MODE]] },
        { say: 'r을 곱해 y를 구한다', f: 'y = r sin θ', put: `${r} × {3}`, n: r * s, trap: [[s, no], [s / r, div], [r / s, div]] },
      ];
    },
    goal: v => v.r * sinD(v.th),
  },
];
/** cos x 의 식을 앞에서부터 n + 1 항까지 더한 값 */
const upTo = (x, n) => 1 - x * x / 2 + (n > 1 ? x ** 4 / 24 : 0) - (n > 2 ? x ** 6 / 720 : 0);

export default {
  id: 'trig',
  short: '삼각함수',
  title: '삼각함수',
  lead: `반지름이 1인 원 위의 점을 각도 θ만큼 돌리면 가로 좌표가 cos θ, 세로 좌표가 sin θ입니다. 회전과 왕복 운동을 계산할 때 쓰이고, §xform의 회전 행렬도 이 두 값으로 만듭니다.`,
  tip: '원 위의 점을 끌면 각도가 바뀝니다',
  viz: `<canvas id="cv-trig"></canvas>`,
  bar: segHTML('trig-mode', [['circle', '단위원'], ['tan', '탄젠트'], ['wave', '파동']]),
  controls: `<div id="trig-c1">${rngHTML('trig-th', '각도 θ', 0, 360, 1)}<div id="trig-c3">${rngHTML('trig-r', '반지름 r', .5, 5, .5)}</div></div>
    <div id="trig-c2">${rngHTML('trig-A', '진폭 A', .2, 2, .1)}${rngHTML('trig-w', '각속도 ω', .5, 8, .05)}${rngHTML('trig-ph', '위상 φ', -180, 180, 5)}</div>`,
  story: [
    { h: '단위원', t: `중심이 원점이고 반지름이 1인 원에서 오른쪽 끝을 0°로 두고, 여기서 반시계 방향으로 돈 만큼을 각도 θ로 잽니다.`, to: { mode: 'circle', th: 0, r: 1 } },
    { h: 'cos과 sin', t: `점에서 가로축으로 수직선을 내리면 빗변이 1인 직각삼각형이 생기는데, 각에 붙은 변의 길이가 <b class="cx">cos θ</b>이고 맞은편 변의 길이가 <b class="cy">sin θ</b>입니다. θ가 90°를 넘으면 점이 왼쪽으로 가면서 cos이 음수가 됩니다.`, to: { th: 40, r: 1 } },
    { h: '반지름이 r일 때', t: `반지름을 1에서 r로 늘리면 삼각형은 모양이 그대로인 채 모든 변이 r배가 됩니다. 그래서 점의 좌표는 <b class="cx">r cos θ</b>와 <b class="cy">r sin θ</b>입니다. 안쪽의 작은 원이 반지름 1인 원입니다.`, to: { th: 40, r: 1 }, then: { r: 2 } },
    { h: '사인 곡선', t: `점이 한 바퀴 도는 동안 높이를 각도 순서대로 옆에 찍으면 오른쪽의 sin 곡선이 됩니다. 가로 좌표를 찍은 cos 곡선은 모양이 같고 90°만큼 앞서 있습니다.`, to: { th: 0, r: 1 }, then: { th: 360 } },
    { h: '라디안', t: `라디안은 반지름이 1인 원에서 지나온 호의 길이로 각도를 재는 단위입니다. 1라디안은 약 57.3°이고, 한 바퀴는 원의 둘레와 같은 2π입니다. FMath::Sin과 FMath::Cos도 라디안을 받습니다.`, to: { th: 57.2958 } },
    { h: '제곱의 합', t: `직각삼각형의 빗변이 1이라서 §pytha의 피타고라스 정리를 쓰면 cos²θ + sin²θ가 어떤 각도에서도 1이 됩니다.`, to: { th: 30 } },
    { h: '탄젠트', t: `tan θ는 sin θ를 cos θ로 나눈 값이라서 원점과 점을 잇는 직선의 기울기와 같습니다. 직선을 늘여 x = 1인 세로선과 만나는 높이로 읽을 수 있는데, 90°에서는 두 직선이 평행해져 값이 없습니다.`, to: { mode: 'tan', th: 20 }, then: { th: 80 } },
    { h: '파동', t: `각도 자리에 시간을 넣으면 y = A sin(ωt + φ)가 되어 위아래로 흔들리는 움직임이 나옵니다. A가 흔들리는 높이, ω가 빠르기, φ가 시작하는 지점을 정합니다.`, to: { mode: 'wave', A: 1, w: Math.PI, ph: 0 } },
  ],
  why: [
    ['라디안으로 미분하면 식이 간단한 이유', `각도를 호의 길이로 재면 sin을 미분한 결과가 그대로 cos이 됩니다. 도(°)로 재면 미분할 때마다 π/180이 따라붙습니다.`],
    ['탄젠트의 주기가 180°인 이유', `반 바퀴를 돌면 점은 반대편으로 가지만 원점을 지나는 직선은 그대로라서 기울기도 같습니다.`],
    ['atan2를 따로 쓰는 이유', `atan(y / x)는 나눗셈을 먼저 하면서 x와 y의 부호가 사라져 −90°부터 90°까지만 돌려줍니다. atan2(y, x)는 두 부호를 모두 보고 네 방향을 구분합니다.`],
    ['점의 회전', `점 (x, y)를 θ만큼 돌리면 (x cos θ − y sin θ, x sin θ + y cos θ)가 됩니다. 이 식을 표로 적은 것이 §xform의 회전 행렬입니다.`],
  ],
  uses: [
    ['위아래로 떠다니는 아이템', `Z = BaseZ + A * sin(w * t)`],
    ['원형으로 도는 이동', `(r * cos(w * t), r * sin(w * t))`],
    ['포탑의 조준 각도', `atan2(dy, dx)`],
    ['경사로의 높이', `수평 거리 * tan(경사각)`],
    ['거리 d에서 카메라에 보이는 폭', `2 * d * tan(FOV / 2)`],
  ],
  mistakes: [
    `FMath::Sin(90)처럼 도(°)를 그대로 넣으면 90라디안으로 계산됩니다. FMath::DegreesToRadians로 바꿔서 넣습니다.`,
    `atan(y / x)로 방향을 구하면 왼쪽에 있는 목표를 오른쪽으로 잘못 가리키고, x가 0일 때는 0으로 나누게 됩니다.`,
    `ω를 주기로 착각하는 경우가 있는데, 주기는 2π ÷ ω입니다.`,
    `90° 근처의 tan은 값이 급격히 커지므로 방향을 다룰 때는 벡터와 atan2를 씁니다.`,
  ],
  missions: [
    { t: `θ를 90°로 맞춰 sin이 1이 되는지 보기`, c: S => S.mode === 'circle' && Math.abs(S.th - 90) < .5 },
    { t: `θ를 180°로 맞춰 cos이 −1이 되는지 보기`, c: S => S.mode === 'circle' && Math.abs(S.th - 180) < .5 },
    { t: `탄젠트에서 tan θ를 1로 만들기`, c: S => S.mode === 'tan' && Math.abs(S.th - 45) < .5 },
    { t: `탄젠트에서 θ를 85° 이상 90° 미만으로 올려 값이 커지는 모습 보기`, c: S => S.mode === 'tan' && S.th >= 85 && S.th < 90 },
    { t: `파동의 주기를 2초로 만들기`, c: S => S.mode === 'wave' && Math.abs(TAU / S.w - 2) < .03 },
    { t: `위상 φ를 바꿔 sin 곡선을 cos 곡선과 겹치게 만들기`, c: S => S.mode === 'wave' && Math.abs(S.ph - 90) < 1 },
  ],
  state: { mode: 'circle', th: 40, r: 1, A: 1, w: Math.PI, ph: 0, t: 0 },
  work,
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'wave' ? { ms: 4200, lin: true, at: u => ({ t: 4.19 * u }) } : { ms: S.mode === 'tan' ? 3600 : 2600, at: (u, v) => ({ th: (v.th || 360) * u }) },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-trig'), () => draw());
    const side = (w, h) => w > h * 1.15;
    const cvw = new View(cv, (w, h) => side(w, h) ? [0, 0, w * .42, h] : [0, 0, w, h * .5], [-1.45, 1.45, -1.45, 1.45]);
    const gvw = new View(cv, (w, h) => side(w, h) ? [w * .42, 0, w * .58, h] : [0, h * .5, w, h * .5], [-.2, TAU + .35, -1.45, 1.45], false);
    const wv = new View(cv, (w, h) => [0, 0, w * .8, h], [-.1, 4.2, -2.4, 2.4], false);
    const coin = new View(cv, (w, h) => [w * .8, 0, w * .2, h], [-1, 1, -2.4, 2.4], false);
    const tvw = new View(cv, (w, h) => side(w, h) ? [0, 0, w * .42, h] : [0, 0, w, h * .5], [-1.4, 1.9, -3.2, 3.2]);
    const tgv = new View(cv, (w, h) => side(w, h) ? [w * .42, 0, w * .58, h] : [0, h * .5, w, h * .5], [-.2, TAU + .35, -4, 4], false);
    const tanOf = th => { const c = Math.cos(th * D2R); return Math.abs(c) < 1e-9 ? Infinity : Math.tan(th * D2R); };
    cv.handles = [{ v: cvw, snap: 0, get: () => S.mode === 'circle' && !ch.wk?.solving ? [S.r * Math.cos(S.th * D2R), S.r * Math.sin(S.th * D2R)] : null, set: (x, y) => { let a = Math.atan2(y, x) / D2R; if (a < 0) a += 360; S.th = Math.round(a); ch.up(); } },
      { v: tvw, snap: 0, get: () => S.mode === 'tan' ? [Math.cos(S.th * D2R), Math.sin(S.th * D2R)] : null, set: (x, y) => { let a = Math.atan2(y, x) / D2R; if (a < 0) a += 360; S.th = Math.round(a); ch.up(); } },
      { v: tvw, snap: 0, get: () => { if (S.mode !== 'tan') return null; const t = tanOf(S.th); return isFinite(t) && Math.abs(t) < 3.1 ? [1, t] : null; }, set: (x, y) => { const keep = Math.cos(S.th * D2R) < 0; let a = Math.atan(y) / D2R + (keep ? 180 : 0); if (a < 0) a += 360; S.th = Math.round(a); ch.up(); } }];
    function draw() {
      if (S.mode === 'circle') {
        const t = S.th * D2R, r = S.r, c = r * Math.cos(t), s = r * Math.sin(t), R = 1.45 + Math.max(0, r - 1) * 1.1, wk = ch.wk, hide = !!wk?.solving, rr = r === 1 ? '' : 'r ';
        cvw.fit([-R, R, -R, R]); cvw.grid({ labels: false });
        for (const q of r === 1 ? [1] : [1, r]) cvw.poly(Array.from({ length: 97 }, (_, i) => [q * Math.cos(i / 96 * TAU), q * Math.sin(i / 96 * TAU)]), null, pal.grid2, 2);
        const cc = cvw.c; cc.strokeStyle = pal.r; cc.lineWidth = 6; cc.beginPath(); cc.arc(cvw.X(0), cvw.Y(0), cvw.sx * r, 0, -t, true); cc.stroke();
        if (wk?.id === 'cos30' && S.th === 30) { cvw.line([c, 0], [c, -s], pal.yc, 2, [5, 4]); cvw.line([0, 0], [c, -s], pal.ink, 2, [5, 4]); cvw.text([c / 2, s / 2], '1', pal.ink, -6, -12, 14); }
        cvw.poly([[0, 0], [c, 0], [c, s]], alpha(pal.a, .12));
        cvw.line([0, 0], [c, 0], pal.xc, 4); cvw.line([c, 0], [c, s], pal.yc, 4); cvw.line([0, 0], [c, s], pal.ink, 2.5);
        cvw.text([c / 2, 0], hide ? `${rr}cos θ` : `${rr}cos ${fmt(c, 2)}`, pal.xc, -24, s >= 0 ? 20 : -10, 13); cvw.text([c, s / 2], hide ? `${rr}sin θ` : `${rr}sin ${fmt(s, 2)}`, pal.yc, c >= 0 ? 8 : -70, 4, 13);
        cvw.label(`θ ${fmt(S.th, 1)}°${hide ? '' : ` = ${fmt(t, 3)} rad`}${r === 1 ? '' : `, r ${fmt(r, 1)}`}`, pal.r);
        cvw.dot([c, s], pal.b, 9);
        gvw.fit(); gvw.grid({ xPi: true, xl: 'θ (rad)', yl: '' });
        gvw.clip(() => { gvw.curve(Math.sin, alpha(pal.yc, .35), 2); gvw.curve(Math.cos, alpha(pal.xc, .35), 2); gvw.curve(Math.sin, pal.yc, 4, 0, t); gvw.curve(Math.cos, pal.xc, 3, 0, t, [6, 4]); gvw.dot([t, s / r], pal.yc, 7); gvw.dot([t, c / r], pal.xc, 6); gvw.text([t, s / r], 'sin', pal.yc); gvw.text([t, c / r], 'cos', pal.xc, 7, 16);
          if (wk?.id === 'cosx') for (let n = 1, end = Math.max(0, ...wk.done.map(x => x.term ?? 0)); n <= end; n++) { gvw.curve(x => upTo(x, n), alpha(pal.b, n === end ? 1 : .45), n === end ? 3 : 2); gvw.text([[2.15, -1.2], [3.5, 1.2], [3.35, -1.2]][n - 1], ['x²까지', 'x⁴까지', 'x⁶까지'][n - 1], pal.b, n === 1 ? -10 : 8, 0, 13, n === 1 ? 'right' : 'left'); } });
        if (side(cv.w, cv.h) && r === 1) { cv.c.setLineDash([3, 4]); cv.c.strokeStyle = alpha(pal.yc, .6); cv.c.lineWidth = 1.5; cv.c.beginPath(); cv.c.moveTo(cvw.X(c), cvw.Y(s)); cv.c.lineTo(gvw.X(t), gvw.Y(s)); cv.c.stroke(); cv.c.setLineDash([]); }
      } else if (S.mode === 'tan') {
        const t = S.th * D2R, c = Math.cos(t), s = Math.sin(t), tn = tanOf(S.th), fin = isFinite(tn) && Math.abs(c) > .012;
        tvw.fit(); const [, , ty0, ty1] = tvw.ext();
        tvw.clip(() => {
          tvw.grid({ labels: false });
          tvw.poly(Array.from({ length: 97 }, (_, i) => [Math.cos(i / 96 * TAU), Math.sin(i / 96 * TAU)]), null, pal.grid2, 2);
          tvw.line([1, ty0], [1, ty1], pal.muted, 2, [7, 5]); tvw.text([1, ty1], 'x = 1', pal.muted, 6, 20, 12);
          tvw.line([-9 * c, -9 * s], [9 * c, 9 * s], alpha(pal.ink, .25), 1.5);
          if (fin) {
            tvw.poly([[0, 0], [1, 0], [1, tn]], alpha(pal.b, .13));
            tvw.line([0, 0], [1, 0], pal.ink, 2); tvw.text([.5, 0], '1', pal.ink, -4, tn >= 0 ? 18 : -8, 13);
            tvw.line([1, 0], [1, tn], pal.b, 5); tvw.text([1, tn / 2], `tan ${fmt(tn, 2)}`, pal.b, 8, 4, 14);
            tvw.line([0, 0], [1, tn], pal.b, 2, c < 0 ? [5, 4] : null);
          }
          tvw.poly([[0, 0], [c, 0], [c, s]], alpha(pal.a, .1));
          tvw.line([0, 0], [c, 0], pal.xc, 3.5); tvw.line([c, 0], [c, s], pal.yc, 3.5); tvw.line([0, 0], [c, s], pal.ink, 2.5);
          tvw.text([c / 2, 0], `cos ${fmt(c, 2)}`, pal.xc, -26, s >= 0 ? -8 : 18, 12); tvw.text([c, s / 2], `sin ${fmt(s, 2)}`, pal.yc, c >= 0 ? -66 : 8, 4, 12);
          tvw.arc(.32, 0, t, pal.r, '', 2.5); tvw.text([.45 * Math.cos(t / 2), .45 * Math.sin(t / 2)], `${fmt(S.th, 0)}°`, pal.r, -12, 5, 12);
          tvw.dot([c, s], pal.ink, 8);
          if (fin && Math.abs(tn) < 3.1) tvw.dot([1, tn], pal.b, 9);
          const [tx0] = tvw.ext();
          if (!fin) tvw.text([tx0, ty1], '두 직선이 평행해서 tan 값이 없음', pal.bad, 8, 40, 12);
          else if (Math.abs(tn) >= 3.1) tvw.text([tx0, tn > 0 ? ty1 : ty0], `tan ${fmt(tn, 1)}, 화면 ${tn > 0 ? '위' : '아래'}쪽 바깥`, pal.b, 8, tn > 0 ? 40 : -12, 12);
        });
        tgv.fit(side(cv.w, cv.h) ? [-.2, TAU + .35, ty0, ty1] : [-.2, TAU + .35, -4, 4]); tgv.grid({ xPi: true, xl: 'θ (rad)', yl: '' });
        tgv.clip(() => {
          const [, , g0, g1] = tgv.ext(), e = .002, parts = [[0, Math.PI / 2 - e], [Math.PI / 2 + e, 1.5 * Math.PI - e], [1.5 * Math.PI + e, TAU]];
          for (const x of [Math.PI / 2, 1.5 * Math.PI]) { tgv.line([x, g0], [x, g1], alpha(pal.bad, .55), 1.5, [6, 5]); }
          tgv.text([Math.PI / 2, g1], '90°에서 끊김', pal.bad, 6, 34, 12);
          tgv.curve(Math.cos, alpha(pal.xc, .3), 2);
          for (const [a, b] of parts) { tgv.curve(Math.tan, alpha(pal.b, .32), 2, a, b); if (t > a) tgv.curve(Math.tan, pal.b, 4, a, Math.min(b, t)); }
          if (fin && tn > g0 && tn < g1) { tgv.dot([t, tn], pal.b, 7); tgv.text([t, tn], 'tan', pal.b); }
          tgv.text([TAU, Math.cos(TAU)], 'cos', pal.xc, -30, -8, 12);
        });
        if (side(cv.w, cv.h) && fin && tn > ty0 && tn < ty1) { cv.c.setLineDash([3, 4]); cv.c.strokeStyle = alpha(pal.b, .6); cv.c.lineWidth = 1.5; cv.c.beginPath(); cv.c.moveTo(tvw.X(1), tvw.Y(tn)); cv.c.lineTo(tgv.X(t), tgv.Y(tn)); cv.c.stroke(); cv.c.setLineDash([]); }
      } else {
        const g = x => S.A * Math.sin(S.w * x + S.ph * D2R);
        wv.fit(); wv.grid({ xl: 't (초)', yl: 'y' });
        wv.clip(() => { wv.curve(g, pal.a, 3.5); const T = TAU / S.w; wv.line([0, -2.25], [T, -2.25], pal.b, 3); wv.text([T / 2, -2.25], `주기 ${fmt(T, 2)}초`, pal.b, 0, -8, 13, 'center'); wv.line([S.t % 4.2, -2.4], [S.t % 4.2, 2.4], pal.muted, 1.5, [4, 4]); wv.dot([S.t % 4.2, g(S.t)], pal.b, 7); });
        coin.fit(); const y = g(S.t); coin.line([-.6, 0], [.6, 0], pal.grid2, 2, [4, 4]); coin.dot([0, y], pal.b, 18); coin.text([0, y], '아이템', pal.ink, 0, -26, 13, 'center');
      }
    }
    ch.ui = [seg('trig-mode', () => S.mode, v => { S.mode = v; ch.up(); }), rng('trig-th', () => Math.round(S.th), v => { S.th = v; ch.up(); }, v => v + '°'), rng('trig-r', () => S.r, v => { S.r = v; ch.up(); }),
    rng('trig-A', () => S.A, v => { S.A = v; ch.up(); }), rng('trig-w', () => S.w, v => { S.w = v; ch.up(); }), rng('trig-ph', () => Math.round(S.ph), v => { S.ph = v; ch.up(); }, v => v + '°')];
    ch.calc = () => {
      $('#trig-c1').hidden = S.mode === 'wave'; $('#trig-c2').hidden = S.mode !== 'wave'; $('#trig-c3').hidden = S.mode !== 'circle';
      const t = S.th * D2R, c = Math.cos(t), s = Math.sin(t);
      if (S.mode === 'tan') {
        const tn = tanOf(S.th), fin = Math.abs(c) > 1e-9, at = fin ? Math.atan(tn) / D2R : 90;
        return `<p class="fml">tan θ = sin θ ÷ cos θ</p><div>${fmt(s)} ÷ ${PN(c)}</div><div class="big cb">${fin ? fmt(tn) : '값이 없음'}</div>`
          + (fin ? `<div>180° 더 돌린 ${fmt((S.th + 180) % 360, 0)}°에서도 같은 값</div><div>atan(${fmt(tn)}) = ${fmt(at, 1)}°${Math.abs(at - (S.th > 270 ? S.th - 360 : S.th)) > .5 ? ', atan은 −90°에서 90°까지만 돌려줍니다' : ''}</div>` : '')
          + (S.th > 0 && S.th < 90 ? `<div>경사 ${fmt(S.th, 0)}°로 수평 10m를 가면 높이 ${fmt(10 * tn, 2)}m</div>` : '');
      }
      if (S.mode === 'circle' && S.r !== 1) return `<p class="fml">(<span class="cx">r cos θ</span>, <span class="cy">r sin θ</span>)</p><div class="big">(${fmt(S.r * c)}, ${fmt(S.r * s)})</div><div>x = ${fmt(S.r, 2)} × ${PN(c)}</div><div>y = ${fmt(S.r, 2)} × ${PN(s)}</div><div>${fmt(S.th, 1)}° × π ÷ 180 = ${fmt(t, 4)} rad</div>`;
      if (S.mode === 'circle') return `<p class="fml">(<span class="cx">cos θ</span>, <span class="cy">sin θ</span>)</p><div class="big">(${fmt(c)}, ${fmt(s)})</div><div>${fmt(S.th, 1)}° × π ÷ 180 = ${fmt(t, 4)} rad</div><div>cos² + sin² = ${fmt(c * c)} + ${fmt(s * s)} = ${fmt(c * c + s * s, 6)}</div><div>atan2(${fmt(s)}, ${fmt(c)}) = ${fmt(Math.atan2(s, c) / D2R, 1)}°</div>`;
      const T = TAU / S.w, y = S.A * Math.sin(S.w * S.t + S.ph * D2R);
      return `<p class="fml">y = ${fmt(S.A, 2)} sin(${fmt(S.w, 3)}t + ${fmt(S.ph * D2R, 3)})</p><div>t = ${fmt(S.t, 2)}초</div><div class="big ca">y = ${fmt(y)}</div><div>주기 2π ÷ ${fmt(S.w, 3)} = <b>${fmt(T, 3)}초</b></div>${S.ph ? `<div>위상 ${fmt(S.ph, 0)}°라서 ${fmt(Math.abs(S.ph) / 360 * T, 3)}초만큼 ${S.ph > 0 ? '앞섭니다' : '늦습니다'}</div>` : ''}`;
    };
  },
  quiz: [
    () => ({ q: '반지름 1인 원 위에서 각도 θ만큼 돈 점의 좌표는?', o: ['(cos θ, sin θ)', '(sin θ, cos θ)', '(tan θ, 1)', '(θ, sin θ)'], a: 0, why: '점에서 가로축으로 수직선을 내린 직각삼각형에서 각에 붙은 변이 cos θ, 맞은편 변이 sin θ입니다.' }),
    () => ({ q: 'sin²θ + cos²θ의 값은?', o: ['1', '0', 'θ', '2'], a: 0, why: '빗변이 1인 직각삼각형에 피타고라스 정리를 쓰면 나옵니다.' }),
    () => ({ q: 'FMath::Sin(90.f)의 결과가 1이 아닌 이유는?', o: ['라디안을 받는 함수에 도(°) 값을 넣어서', 'float의 정밀도가 부족해서', 'Sin이 cos을 돌려줘서', '언리얼이 왼손 좌표계를 써서'], a: 0, why: '90라디안은 약 5157°입니다. 90°는 π/2, 약 1.5708라디안입니다.' }),
    () => ({ q: '포탑에서 목표까지의 차이가 (dx, dy)일 때 조준 각도를 구하는 식은?', o: ['atan2(dy, dx)', 'atan(dy / dx)', 'asin(dy)', 'cos(dx)'], a: 0, why: 'atan2는 네 사분면을 모두 구분하고 dx = 0도 처리합니다.' }),
    () => { const th = pick([30, 45, 60, 120, 135, 150, 210, 240, 300, 330]), r = pick([1, 2, 5, 10]); return { q: `반지름 ${r}인 원 위에서 각도 ${th}°인 점의 x좌표는? (소수 둘째 자리까지)`, n: r * Math.cos(th * D2R), tol: .01, why: `x = r·cos θ = ${r} × cos ${th}° = ${fmt(r * Math.cos(th * D2R), 3)}` }; },
    () => ({ q: 'tan θ의 값이 없는 각도는?', o: ['90°', '45°', '0°', '180°'], a: 0, why: '90°에서 cos θ가 0이라 sin ÷ cos을 계산할 수 없습니다.' }),
    () => { const th = pick([10, 20, 30, 40, 45, 60]), d = pick([5, 10, 20]); return { q: `경사각 ${th}°인 오르막을 수평으로 ${d}m 가면 높이는 몇 m일까요? (소수 둘째 자리까지)`, n: d * Math.tan(th * D2R), tol: .01, why: `높이 = 수평 거리 × tan θ = ${d} × tan ${th}° = ${d} × ${fmt(Math.tan(th * D2R), 4)} = ${fmt(d * Math.tan(th * D2R), 3)}` }; },
    () => { const T = pick([.5, 1, 2, 3, 4]); return { q: `y = sin(ω·t)가 ${T}초마다 한 번 왕복할 때 ω는? (소수 둘째 자리까지)`, n: TAU / T, tol: .01, why: `주기 T = 2π/ω 이므로 ω = 2π/T = 6.2832 ÷ ${T} = ${fmt(TAU / T, 3)}` }; },
  ],
};
