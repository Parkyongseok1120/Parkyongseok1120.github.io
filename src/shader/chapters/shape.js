// 2장. 거리를 잘라 0과 1로 만들고 그 숫자로 색을 고른다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal, pick } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { graph } from '../graph.js';
import { board } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/shape.frag?raw';

const BACK = [.14, .2, .42], FRONT = [1, .74, .36], ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dist = (u, v = .5) => Math.hypot(u - .5, v - .5), hard = (S, d) => d < S.radius ? 1 : 0, mask = (S, d) => 1 - ease(S.radius, S.radius + S.feather, d);
const now = (S, d) => S.show === '0' ? d : S.show === '1' ? hard(S, d) : mask(S, d), mix = m => BACK.map((b, i) => b + (FRONT[i] - b) * m), near = (a, b, e = .011) => Math.abs(a - b) < e;

export default example({
  id: 'shape',
  short: '모양 만들기',
  title: '숫자로 모양 만들기',
  lead: `안쪽이면 1, 바깥쪽이면 0인 숫자를 만들면 그것이 모양이 되고, 이런 값을 마스크라고 부릅니다.`,
  terms: ['d', 'length', 'Radius', 'step', 'hard', 'smoothstep', 'Feather', 'mask', 'lerp'],
  pics: [['graph', '점을 지나는 가로줄의 값'], ['out', '결과']],
  shapes: [['board', '판', board()]],
  choices: [['show', '볼 값', [['0', '거리'], ['1', 'step'], ['2', 'smoothstep'], ['3', '두 색']]]],
  params: [['radius', '반지름', .05, .5, .01], ['feather', '경계 폭', .01, .4, .01], ['cx', '가로 자리', 0, 1, .01], ['cy', '세로 자리', 0, 1, .01]],
  passes: [{ vs, fs, on: (S, k) => k === 'out' }],
  uniforms: S => ({ CircleColor: FRONT, BackColor: BACK, Radius: S.radius, Feather: S.feather, Show: +S.show }),
  mark(O, S, k) {
    if (k === 'graph') return graph(O, u => now(S, dist(u, S.cy)), { x: 'uv.x', y: ['d', 'hard', 'mask', 'mask'][+S.show], at: S.cx, more: S.show === '0' ? [] : [[u => dist(u, S.cy), pal.muted]] });
    O.line([0, 1, 1 - 2 * S.cy], [0, -1, 1 - 2 * S.cy], pal.a, 1.5, [5, 5]); O.dot([0, 1 - 2 * S.cx, 1 - 2 * S.cy], pal.a, 7);
  },
  pick(S, u, v) { [S.cx, S.cy] = [u, v]; },
  view: { dist: 3.2, yaw: 0, pitch: 0 },
  predict: {
    q: '경계 폭을 크게 키우면 원은 어떻게 보일까요?', o: ['가장자리가 흐려진다', '원이 작아진다'], a: 0,
    why: '폭이 넓을수록 0과 1 사이의 값을 가진 픽셀이 많아집니다. 반지름 안쪽은 1로 남고 그 바깥이 서서히 어두워집니다.',
    to: { show: '2', radius: .2, feather: .01, cx: .7, cy: .5 },
  },
  play: S => S.show === '2' || S.show === '3' ? { ms: 4000, lin: true, at: (u, v) => ({ feather: v.feather + (.3 - v.feather) * Math.sin(Math.PI * u) }) } : { ms: 4000, lin: true, at: (u, v) => ({ radius: v.radius + (.45 - v.radius) * Math.sin(Math.PI * u) }) },
  state: { show: '0', radius: .3, feather: .01, cx: .7, cy: .5 },
  story: [
    { h: '거리 재기', t: `{{length}}로 한가운데에서 떨어진 거리를 구합니다. 그대로 밝기로 보면 가운데가 0이라 검고 바깥으로 갈수록 밝습니다. 코드에서는 {{d}}입니다.`, to: { show: '0', cx: .5, cy: .5, pic: 'out' }, then: { cx: .9 } },
    { h: '기준으로 자르기', t: `{{step}}으로 거리를 {{Radius}}와 비교합니다. 1에서 빼서 가까운 쪽이 1이 되게 하면 흰 원이 나옵니다. 모양은 0과 1로 된 숫자입니다.`, to: { show: '1', radius: .15, cx: .7, pic: 'out' }, then: { radius: .3 } },
    { h: '경계 다듬기', t: `step으로 자르면 비스듬한 경계가 계단처럼 보입니다. {{smoothstep}}은 {{Feather}}만큼 0과 1 사이를 부드럽게 잇습니다.`, to: { show: '2', radius: .25, feather: .01, pic: 'graph' }, then: { feather: .15 } },
    { h: '두 색 고르기', t: `이 값을 {{mask}}라고 부릅니다. {{lerp}}에 넣으면 0인 곳은 배경색, 1인 곳은 원의 색이 됩니다. 사이의 값에서는 두 색이 섞입니다.`, to: { show: '2', radius: .3, feather: .05, pic: 'out' }, then: { show: '3' } },
    { h: '숫자라서 좋은 점', t: `마스크끼리 곱하거나 빼면 새 모양이 됩니다. 색 대신 거칠기나 불투명도를 고르는 데에도 똑같이 쓸 수 있습니다. 다음 예제에서 두 원을 합쳐 봅니다.`, to: { show: '3', radius: .3, feather: .01, pic: 'out' } },
  ],
  why: [
    ['if 없이 고르는 이유', `lerp(배경, 원, 마스크)는 마스크가 0이면 배경, 1이면 원의 색을 그대로 돌려줍니다. 사이의 값도 쓸 수 있어서 경계를 부드럽게 할 때 편합니다.`],
    ['다른 모양도 같은 방법', `네모는 가운데에서 가로와 세로로 떨어진 거리 가운데 큰 쪽을 반지름과 비교합니다. 거리를 재는 방법만 바꾸면 모양이 바뀝니다.`],
    ['경계 폭을 정하는 방법', `픽셀 한두 칸만큼이면 매끄럽습니다. 판이 화면에서 500픽셀이면 한 칸이 0.002입니다. 크게 키우면 번지는 빛처럼 보입니다.`],
  ],
  uses: [
    ['스킬 범위 표시', '바닥에 원을 그리고 테두리만 밝게 합니다.'],
    ['칠할 곳 정하기', '이끼, 눈, 흠집이 나타날 곳을 마스크로 정합니다.'],
    ['둥근 UI', '텍스처 없이 원형 게이지나 단추를 그립니다.'],
  ],
  mistakes: [
    'step의 순서를 바꿉니다. step(기준, 값)이고 값이 기준 이상이면 1입니다.',
    '경계 폭을 0으로 둡니다. smoothstep의 두 기준이 같아져 결과를 믿을 수 없습니다.',
    '가로가 긴 판에 그대로 씁니다. 원이 옆으로 늘어나므로 비율을 맞춰야 합니다.',
  ],
  missions: [
    { t: '경계 폭을 0.3 넘게 키워 번지는 빛처럼 만들기', c: S => S.feather > .3 && +S.show > 1 },
    { t: '판에 꽉 차는 원 만들기', c: S => near(S.radius, .5) && S.show !== '0' },
    { t: '마스크가 0.5에 가까운 자리 찾기', c: S => +S.show > 1 && Math.abs(mask(S, dist(S.cx, S.cy)) - .5) < .1 },
  ],
  now: S => { const d = dist(S.cx, S.cy); return { d: fmt(d, 3), hard: String(hard(S, d)), mask: fmt(mask(S, d), 3), Radius: fmt(S.radius, 2), Feather: fmt(S.feather, 2), uv: `(${fmt(S.cx, 2)}, ${fmt(S.cy, 2)})` }; },
  calc: S => { const d = dist(S.cx, S.cy), m = mask(S, d);
    return `<div>파란 점의 uv (${fmt(S.cx, 2)}, ${fmt(S.cy, 2)})</div><div>거리 d = <b>${fmt(d, 3)}</b></div>${S.show === '0' ? '' : S.show === '1' ? `<div>1 − step(${fmt(S.radius, 2)}, ${fmt(d, 3)}) = <b>${hard(S, d)}</b></div>` : `<div>1 − smoothstep(${fmt(S.radius, 2)}, ${fmt(S.radius + S.feather, 2)}, ${fmt(d, 3)}) = <b>${fmt(m, 3)}</b></div>`}${chip(S.show === '3' ? mix(m) : Array(3).fill(now(S, d)), '이 자리의 색')}`; },
  quiz: [
    () => ({ q: 'step(0.5, uv.x)를 밝기로 내보내면 화면은?', o: ['왼쪽은 검정, 오른쪽은 흰색', '왼쪽은 흰색, 오른쪽은 검정', '왼쪽에서 오른쪽으로 서서히 밝아짐', '전체가 회색'], a: 0, why: 'step(기준, 값)은 값이 기준 이상이면 1입니다. 오른쪽 절반의 uv.x가 0.5 이상입니다.' }),
    () => ({ q: 'length(uv - 0.5)를 밝기로 내보냈을 때 가장 밝은 곳은?', o: ['네 모서리', '한가운데', '왼쪽 위 모서리만', '오른쪽 끝의 가운데'], a: 0, why: '한가운데에서 가장 먼 곳이 네 모서리입니다. 거리는 약 0.71입니다.' }),
    () => ({ q: 'step 대신 smoothstep을 쓰면 달라지는 것은?', o: ['경계에 0과 1 사이의 값이 생긴다', '원의 가운데가 어두워진다', '계산이 버텍스 셰이더로 옮겨 간다', '색을 쓸 수 있게 된다'], a: 0, why: '두 기준 사이를 부드럽게 이어 주므로 경계의 계단이 줄어듭니다.' }),
    () => ({ q: 'lerp(배경색, 원의 색, mask)에서 배경색이 그대로 나오는 mask의 값은?', o: ['0', '0.5', '1', '2'], a: 0, why: '세 번째 값이 0이면 앞의 값, 1이면 뒤의 값이 그대로 나옵니다.' }),
    () => ({ q: '안쪽이 1인 원 마스크를 바깥쪽이 1이 되게 뒤집으려면?', o: ['1에서 뺀다', '−1을 곱한다', '2로 나눈다', '마스크끼리 곱한다'], a: 0, why: '1 − 1은 0, 1 − 0은 1입니다. −1을 곱하면 안쪽이 음수가 됩니다.' }),
    () => { const [dx, dy, d] = pick([[.3, .4, .5], [.06, .08, .1], [.12, .16, .2], [.18, .24, .3]]); return { q: `한가운데에서 가로로 ${dx}, 세로로 ${dy}만큼 떨어진 자리입니다. 거리 d는?`, n: d, tol: .006, why: `√(${dx}² + ${dy}²) = ${d}` }; },
    () => { const [a, b, x] = pick([[.2, .4, .3], [.3, .5, .35], [.1, .5, .2], [.2, .6, .5]]), t = (x - a) / (b - a), r = t * t * (3 - 2 * t); return { q: `t = (d − 시작) ÷ (끝 − 시작)이고 smoothstep의 결과는 t × t × (3 − 2t)입니다. smoothstep(${a}, ${b}, ${x})의 값은?`, n: r, tol: .006, why: `t = ${fmt(t, 2)}이고 결과는 ${fmt(r, 3)}` }; },
  ],
});
