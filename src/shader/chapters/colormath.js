// 기초 예제. 값에 곱하고 더하고 뒤집으면 밝기가 어떻게 바뀌는지 그래프와 함께 본다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { graph } from '../graph.js';
import { board } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/colormath.frag?raw';

const raw = (S, x) => { const v = x * S.times + S.plus; return S.invert === 'on' ? 1 - v : v; }, cut = v => Math.min(1, Math.max(0, v)), near = (a, b) => Math.abs(a - b) < .03;

export default example({
  id: 'colormath',
  short: '더하고 곱하기',
  title: '값 더하고 곱하기',
  lead: `색은 숫자라서 곱하고 더하고 빼는 것만으로 밝기와 대비를 바꿉니다.`,
  terms: ['x', 'Times', 'Plus', 'Invert', 'saturate'],
  pics: [['graph', '그래프'], ['out', '결과']],
  shapes: [['board', '판', board()]],
  params: [['times', '곱하기', 0, 4, .05], ['plus', '더하기', -1, 1, .05], ['at', '살펴볼 자리', 0, 1, .01]],
  checks: [['invert', '1에서 빼서 뒤집기']],
  passes: [{ vs, fs, on: (S, k) => k === 'out' }],
  uniforms: S => ({ Times: S.times, Plus: S.plus, Invert: S.invert === 'on' ? 1 : 0 }),
  mark(O, S, k) {
    if (k === 'graph') return graph(O, x => cut(raw(S, x)), { lo: -1, hi: 2, x: 'uv.x', at: S.at, more: [[x => raw(S, x), pal.bad], [x => x, pal.muted]] });
    O.line([0, 1, 0], [0, -1, 0], pal.ink, 2); O.text([0, 1, .84], '원래 값', pal.ink); O.text([0, 1, -.16], '계산한 값', pal.ink);
    O.dot([0, 1 - 2 * S.at, -.5], pal.a, 7);
  },
  pick(S, u) { S.at = u; },
  view: { dist: 3.2, yaw: 0, pitch: 0 },
  play: () => ({ ms: 4000, lin: true, at: u => ({ at: .5 - .5 * Math.cos(6.283 * u) }) }),
  state: { times: 1, plus: 0, invert: 'off', at: .5 },
  story: [
    { h: '곱하기', t: `밝기에 숫자를 곱합니다. {{Times}}가 1보다 크면 밝은 곳이 더 많이 밝아지고, 1보다 작으면 전체가 어두워집니다. 0은 무엇을 곱해도 0이라서 검은 곳은 그대로입니다.`, to: { times: 1, plus: 0, invert: 'off', at: .5, pic: 'out' }, then: { times: 2 } },
    { h: '더하기', t: `더하면 모든 자리가 똑같은 만큼 밝아집니다. 검은 곳도 같이 떠올라서 뿌옇게 보입니다. {{Plus}}가 음수이면 어두워집니다.`, to: { times: 1, plus: 0, invert: 'off', pic: 'out' }, then: { plus: .4 } },
    { h: '뒤집기', t: `1에서 빼면 0은 1이 되고 1은 0이 됩니다. 밝은 곳과 어두운 곳이 서로 바뀝니다.`, to: { times: 1, plus: 0, invert: 'off', pic: 'out' }, then: { invert: 'on' } },
    { h: '0과 1에서 잘림', t: `화면은 0보다 어둡거나 1보다 밝은 색을 보여 줄 수 없습니다. 그래프의 빨간 선은 계산한 값, 파란 선은 {{saturate}}로 자른 값입니다. 잘린 곳은 모두 같은 색이 됩니다.`, to: { times: 1, plus: 0, invert: 'off', pic: 'graph' }, then: { times: 3, plus: -1 } },
    { h: '음수가 섞인 값', t: `−1에서 1까지인 값은 절반이 음수라서 그대로 보면 검게 잘립니다. 0.5를 곱하고 0.5를 더하면 0에서 1까지로 바뀝니다. 앞으로 자주 나오는 계산입니다.`, to: { times: 1, plus: 0, invert: 'off', pic: 'graph' }, then: { times: .5, plus: .5 } },
  ],
  why: [
    ['순서가 다르면 결과도 다름', `x × 2 + 1과 (x + 1) × 2는 다른 값입니다. 앞은 2배 한 다음 1을 더하고, 뒤는 더한 1까지 2배가 됩니다.`],
    ['대비를 올리는 방법', `2를 곱하고 0.5를 빼면 가운데 회색은 그대로이고 어두운 곳은 더 어둡게, 밝은 곳은 더 밝게 바뀝니다. 그래프로 보면 기울기가 커진 것입니다.`],
    ['색끼리 곱하면', `성분마다 곱합니다. 흰색 빛에 빨간 물체를 곱하면 빨강만 남고, 파란 빛을 곱하면 남는 성분이 없어 검게 보입니다.`],
  ],
  uses: [
    ['밝기 조절', '머티리얼에 숫자 하나를 두고 곱해서 어둡게 하거나 빛나게 합니다.'],
    ['거칠기 만들기', '흑백 그림을 곱하고 더해 원하는 범위로 바꿔 씁니다.'],
    ['방향을 색으로 보기', '노멀에 0.5를 곱하고 0.5를 더해 화면에서 확인합니다.'],
  ],
  mistakes: [
    '밝게 하려고 계속 더합니다. 어두운 곳까지 들떠서 뿌옇게 보입니다. 곱하기가 맞는 때가 많습니다.',
    '도중에 음수가 된 값을 그대로 다음 계산에 씁니다. 필요한 곳에서 saturate로 자릅니다.',
    '너무 일찍 자릅니다. 1에서 잘린 값은 나중에 다시 어둡게 해도 무늬가 돌아오지 않습니다.',
  ],
  missions: [
    { t: '뒤집기를 켜서 왼쪽을 밝게 만들기', c: S => S.invert === 'on' && near(S.times, 1) && near(S.plus, 0) },
    { t: '−1~1을 0~1로 바꾸는 값으로 맞추기', c: S => near(S.times, .5) && near(S.plus, .5) && S.invert === 'off' },
    { t: '가운데 회색은 그대로 두고 대비만 2배로 올리기', c: S => near(S.times, 2) && near(S.plus, -.5) && S.invert === 'off' },
  ],
  now: S => ({ Times: fmt(S.times, 2), Plus: fmt(S.plus, 2), Invert: S.invert === 'on' ? '1' : '0' }),
  calc: S => { const v = S.at * S.times + S.plus, r = raw(S, S.at), c = cut(r);
    return `<div>${fmt(S.at, 2)} × ${fmt(S.times, 2)} + (${fmt(S.plus, 2)}) = ${fmt(v, 3)}</div>${S.invert === 'on' ? `<div>1 − (${fmt(v, 3)}) = ${fmt(r, 3)}</div>` : ''}<div>0~1로 자르면 <b>${fmt(c, 3)}</b></div>${chip([S.at, S.at, S.at], '원래 값')}${chip([c, c, c], '계산한 값')}`; },
});
