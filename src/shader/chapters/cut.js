// 기초 예제. 값을 기준과 비교해 0과 1로 나누고, 그 숫자로 색을 고른다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { graph } from '../graph.js';
import { board } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/cut.frag?raw';

const A = [.14, .2, .42], B = [1, .74, .36], ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const f = (S, x) => S.blend > 0 ? ease(S.limit - S.blend, S.limit + S.blend, x) : x < S.limit ? 0 : 1, mix = m => A.map((a, i) => a + (B[i] - a) * m);

export default example({
  id: 'cut',
  short: '둘로 나누기',
  title: '둘로 나누기',
  lead: `값을 기준과 비교해 0과 1로 바꾸면, 그 숫자로 어디에 무엇을 칠할지 고를 수 있습니다.`,
  terms: ['step', 'Limit', 'mask', 'smoothstep', 'Blend', 'lerp', 'UseColor'],
  pics: [['graph', '그래프'], ['out', '결과']],
  shapes: [['board', '판', board()]],
  params: [['limit', '기준', 0, 1, .01], ['blend', '부드러운 폭', 0, .5, .01], ['at', '살펴볼 자리', 0, 1, .01]],
  checks: [['color', '두 색으로 칠하기']],
  passes: [{ vs, fs, on: (S, k) => k === 'out' }],
  uniforms: S => ({ ColorA: A, ColorB: B, Limit: S.limit, Blend: S.blend, UseColor: S.color === 'on' ? 1 : 0 }),
  mark(O, S, k) { if (k === 'graph') graph(O, x => f(S, x), { x: 'uv.x', y: 'mask', at: S.at }); else O.dot([0, 1 - 2 * S.at, 0], pal.a, 7); },
  pick(S, u) { S.at = u; },
  view: { dist: 3.2, yaw: 0, pitch: 0 },
  play: () => ({ ms: 4000, lin: true, at: u => ({ limit: .5 - .45 * Math.sin(6.283 * u) }) }),
  state: { limit: .5, blend: 0, color: 'off', at: .7 },
  story: [
    { h: '기준과 비교하기', t: `{{step}}은 값을 기준과 비교해서 0이나 1로 답하는 함수입니다. 가로 자리를 0.5와 비교했습니다. 왼쪽 절반은 0이라서 검고, 오른쪽 절반은 1이라서 흽니다.`, to: { limit: .5, blend: 0, color: 'off', at: .7, pic: 'out' } },
    { h: '기준 옮기기', t: `{{Limit}}을 바꾸면 나뉘는 자리가 옮겨 갑니다. 체력 막대가 이 방법으로 줄어듭니다.`, to: { limit: .2, blend: 0, color: 'off', pic: 'out' }, then: { limit: .8 } },
    { h: '부드럽게 잇기', t: `{{smoothstep}}은 두 기준 사이를 0에서 1까지 부드럽게 잇는 함수입니다. 그래프에서 똑바로 서 있던 선이 비스듬한 곡선이 됩니다.`, to: { limit: .5, blend: 0, color: 'off', pic: 'graph' }, then: { blend: .3 } },
    { h: '숫자로 색 고르기', t: `0이나 1로 칠할 곳을 표시한 값을 {{mask}}라고 합니다. {{lerp}}는 이 숫자를 보고 두 색을 섞는 함수입니다. 0인 곳은 첫 번째 색, 1인 곳은 두 번째 색이 됩니다.`, to: { limit: .5, blend: .2, color: 'off', pic: 'out' }, then: { color: 'on' } },
  ],
  why: [
    ['if로 쓰지 않는 이유', `if로도 같은 결과를 낼 수 있습니다. 숫자로 두면 경계를 부드럽게 잇거나 다른 마스크와 곱할 수 있어서 셰이더에서는 이 방법을 많이 씁니다.`],
    ['순서를 외우는 방법', `step(기준, 값)입니다. 값이 기준을 넘으면 1이 된다고 읽습니다. 순서를 바꿔 적으면 0과 1이 뒤집힙니다.`],
    ['경계를 조금 흐리는 이유', `0과 1로 바로 나누면 비스듬한 경계가 계단처럼 보입니다. 픽셀 한두 칸만큼만 이어 주면 매끄럽습니다.`],
  ],
  uses: [
    ['체력 막대', '남은 비율을 기준으로 두 색을 나눕니다.'],
    ['명암 끊기', '밝기를 기준과 비교해 만화처럼 두 단계로 칠합니다.'],
    ['사라지는 효과', '픽셀마다 다른 값을 기준과 비교해 작은 것부터 없앱니다.'],
  ],
  mistakes: [
    'step의 순서를 바꿉니다. 그림이 반대로 나오면 가장 먼저 확인합니다.',
    'smoothstep의 두 기준을 같게 둡니다. 0으로 나누게 되어 결과를 믿을 수 없습니다. 이 코드는 폭이 0이면 step을 씁니다.',
    'smoothstep의 작은 기준과 큰 기준을 바꿔 넣습니다. 뒤집고 싶으면 1에서 뺍니다.',
  ],
  missions: [
    { t: '왼쪽 4분의 1만 검게 만들기', c: S => Math.abs(S.limit - .25) < .011 && S.blend === 0 },
    { t: '폭을 0.4 넘게 넓혀 그러데이션처럼 만들기', c: S => S.blend > .4 },
    { t: '두 색을 켜고 마스크가 0.5인 자리 찾기', c: S => S.color === 'on' && Math.abs(f(S, S.at) - .5) < .06 },
  ],
  now: S => ({ Limit: fmt(S.limit, 2), Blend: fmt(S.blend, 2), mask: `파란 점에서 ${fmt(f(S, S.at), 2)}` }),
  calc: S => { const m = f(S, S.at);
    return `<div>파란 점의 uv.x = ${fmt(S.at, 2)}</div><div>${S.blend > 0 ? `smoothstep(${fmt(S.limit - S.blend, 2)}, ${fmt(S.limit + S.blend, 2)}, ${fmt(S.at, 2)})` : `step(${fmt(S.limit, 2)}, ${fmt(S.at, 2)})`} = <b>${fmt(m, 3)}</b></div>${chip(S.color === 'on' ? mix(m) : [m, m, m], '칠한 색')}`; },
});
