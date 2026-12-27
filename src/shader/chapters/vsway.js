// 버텍스 셰이더에서 풀의 끝만 흔든다. 칸의 설명은 ../example.js 에 있다.
import { TAU, fmt, pal, alpha } from '../../lab/engine.js';
import { example } from '../example.js';
import { lawn } from '../mesh.js';
import vs from '../code/vsway.vert?raw';
import fs from '../code/vsway.frag?raw';

const SPEED = TAU / 2; // 2초에 한 번 오간다
const weight = (S, h) => S.weight === 'on' ? h * h : 1;
const swing = (S, y) => Math.sin(S.time * SPEED - y * S.spread);

export default example({
  id: 'vsway',
  short: '풀 흔들기',
  title: '풀 흔들기',
  lead: `꼭짓점마다 옮기는 양을 다르게 하면 뿌리는 두고 끝만 흔들 수 있습니다.`,
  terms: ['Time', 'Speed', 'Sway', 'height', 'weight', 'UseWeight', 'Spread', 'side', 'sin'],
  math: ['trig'],
  pics: [['out', '버텍스 셰이더가 흔드는 풀']],
  shapes: [['lawn', '풀', lawn()]],
  params: [['amount', '움직이는 거리', 0, .8, .01], ['spread', '자리마다 어긋남', 0, 4, .05], ['time', '시간', 0, 4, .01, '초']],
  checks: [['weight', '뿌리는 고정']],
  passes: [{ vs, fs }],
  uniforms: S => ({ Time: S.time, Speed: SPEED, Sway: S.amount, UseWeight: S.weight === 'on' ? 1 : 0, Spread: S.spread }),
  mark(O, S) { // 가운데 풀 한 포기의 뿌리, 중간, 끝이 얼마나 옮겨 갔는지
    [[0, -1], [.5, -.2], [1, .6]].forEach(([h, z]) => { const y = swing(S, 0) * S.amount * weight(S, h), a = [.72, 0, z]; O.line(a, [.72, y, z], pal.a, 3); O.dot(a, alpha(pal.ink, .8), 4); O.dot([.72, y, z], pal.a, 5); });
  },
  view: { dist: 5, yaw: -8, pitch: 12 },
  ground: -1,
  play: () => ({ ms: 4000, lin: true, at: (u, v) => ({ time: (v.time + 4 * u) % 4 }) }),
  state: { amount: .35, spread: 0, time: .5, weight: 'on' },
  story: [
    { h: '모두 똑같이 밀면', t: `앞에서 배운 대로 위치에 값을 더하고, 시간에 따라 바뀌게 {{sin}}을 씁니다. 그런데 뿌리까지 같이 움직여서 풀이 미끄러지는 것처럼 보입니다.`, to: { amount: .35, spread: 0, time: 0, weight: 'off' }, then: { time: 2.5 } },
    { h: '끝으로 갈수록 많이', t: `뿌리는 0, 끝은 1인 {{weight}}를 곱합니다. 0을 곱한 뿌리는 움직이지 않고, 끝은 많이 움직입니다. 옮기는 양에 곱하는 이런 숫자를 가중치라고 합니다.`, to: { amount: .35, spread: 0, time: 0, weight: 'on' }, then: { time: 2.5 } },
    { h: '두 번 곱하는 이유', t: `높이를 그대로 곱하면 풀이 막대기처럼 곧게 기웁니다. 높이를 두 번 곱하면 아래쪽은 조금, 위쪽은 많이 움직여서 활처럼 휩니다.`, to: { amount: .7, spread: 0, time: 0, weight: 'on' }, then: { time: .5 } },
    { h: '자리마다 다르게', t: `모든 풀이 똑같이 움직이면 어색합니다. sin에 넣는 값에서 풀의 자리를 빼면 옆 풀이 조금 늦게 움직입니다. 바람이 지나가는 것처럼 보입니다.`, to: { amount: .35, spread: 0, time: 0, weight: 'on' }, then: { spread: 2, time: 2.5 } },
  ],
  why: [
    ['CPU에서 하지 않는 이유', `풀 한 포기에 꼭짓점이 열 개만 있어도 만 포기면 십만 개입니다. CPU에서 하나씩 옮겨 보내면 느립니다. 버텍스 셰이더는 시간 값 하나만 받아서 GPU에서 모두 계산합니다.`],
    ['가중치를 두는 곳', `여기서는 UV의 세로 값을 썼습니다. UV를 다른 데 쓰는 메시는 꼭짓점의 색에 칠해 둡니다.`],
    ['길이가 늘어나는 문제', `옆으로만 밀면 풀이 기울수록 길어집니다. 많이 흔들 때는 끝을 조금 내려 주거나, 옮기는 대신 돌립니다.`],
  ],
  uses: [
    ['풀과 나뭇잎', '바람의 방향과 세기를 전역 값으로 두고 모든 풀이 같이 씁니다.'],
    ['깃발과 망토', '깃대나 어깨에 붙은 쪽의 가중치를 0으로 둡니다.'],
    ['밟힌 풀', '캐릭터의 위치를 넘겨서 가까운 풀을 바깥으로 밉니다.'],
  ],
  mistakes: [
    '가중치를 거꾸로 씁니다. 끝이 고정되고 뿌리가 흔들립니다.',
    '메시마다 자리를 구분하지 않습니다. 물체 기준 위치만 쓰면 따로 놓은 풀이 모두 같이 움직입니다.',
    '많이 흔들면서 물체의 경계를 그대로 둡니다. 화면 가장자리에서 풀이 갑자기 사라집니다.',
  ],
  missions: [
    { t: '움직이는 거리를 0.6 이상으로 올리기', c: S => S.amount >= .6 },
    { t: '뿌리 고정을 끄고 풀이 미끄러지는지 보기', c: S => S.weight === 'off' && S.amount > .1 },
    { t: '어긋남을 3 이상으로 올려 물결처럼 만들기', c: S => S.spread >= 3 && S.weight === 'on' && S.amount > .1 },
  ],
  now: S => ({ Time: fmt(S.time, 2) + '초', Speed: fmt(SPEED, 2), Sway: fmt(S.amount, 2), Spread: fmt(S.spread, 2), side: fmt(swing(S, 0), 2) }),
  calc: S => { const s = swing(S, 0); return `<div>가운데 풀</div><div>side = sin(${fmt(S.time, 2)} × ${fmt(SPEED, 2)}) = <b>${fmt(s, 2)}</b></div>${[['뿌리', 0], ['중간', .5], ['끝', 1]].map(([t, h]) => `<div>${t}: ${fmt(s, 2)} × ${fmt(S.amount, 2)} × ${fmt(weight(S, h), 2)} = <b>${fmt(s * S.amount * weight(S, h), 2)}</b></div>`).join('')}`; },
});
