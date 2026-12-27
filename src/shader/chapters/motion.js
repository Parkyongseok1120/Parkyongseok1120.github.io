// 기초 예제. 시간을 넣어 밝기와 자리를 움직인다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example } from '../example.js';
import { graph } from '../graph.js';
import { board } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/motion.frag?raw';

const END = 4, swing = (S, t) => Math.sin(t * S.speed * 6.2832) * .5 + .5, f = (S, t) => S.motion === '1' ? (t * S.speed) % 1 : swing(S, t);

export default example({
  id: 'motion',
  short: '시간으로 움직이기',
  title: '시간으로 움직이기',
  lead: `셰이더에 지난 시간을 넣으면 프레임마다 다른 그림이 나오고, 이어 보면 움직이는 것처럼 보입니다.`,
  terms: ['Time', 'Speed', 'sin', 'swing', 'frac', 'Motion', 'lerp'],
  math: ['trig'],
  pics: [['graph', '시간에 따른 값'], ['out', '결과']],
  shapes: [['board', '판', board()]],
  choices: [['motion', '움직이는 방법', [['0', '밝아졌다 어두워지기'], ['1', '흐르기'], ['2', '오가기']]]],
  params: [['time', '지난 시간', 0, END, .01, '초'], ['speed', '빠르기', 0, 1, .05]],
  passes: [{ vs, fs, on: (S, k) => k === 'out' }],
  uniforms: S => ({ Time: S.time, Speed: S.speed, Motion: +S.motion }),
  mark(O, S, k) { if (k === 'graph') graph(O, u => f(S, u * END), { x: '시간', y: S.motion === '1' ? '옮긴 양' : 'swing', at: S.time / END, ends: ['0초', END + '초'] }); },
  view: { dist: 3.2, yaw: 0, pitch: 0 },
  play: () => ({ ms: END * 1000, lin: true, at: u => ({ time: u * END }) }),
  state: { motion: '0', time: .4, speed: .5 },
  story: [
    { h: '시간은 밖에서 온다', t: `셰이더는 시간이 얼마나 지났는지 모릅니다. CPU가 프레임마다 {{Time}}에 숫자를 넣어 줍니다. 막대를 끌면 시간을 멈춘 채로 볼 수 있습니다.`, to: { motion: '1', time: 0, speed: .5, pic: 'out' }, then: { time: 2 } },
    { h: 'sin으로 오르내리기', t: `{{sin}}은 넣은 숫자가 커지는 동안 −1과 1 사이를 오르내리는 함수입니다. 0.5를 곱하고 0.5를 더하면 0~1이 되어 밝기로 쓸 수 있습니다. 코드에서는 {{swing}}입니다.`, to: { motion: '0', time: 0, speed: .5, pic: 'graph' }, then: { time: 3 } },
    { h: '자리를 옮겨 흐르게', t: `자리에서 시간을 빼면 무늬가 옆으로 흐릅니다. {{frac}}으로 소수만 남기므로 시간이 계속 늘어도 무늬는 이어집니다.`, to: { motion: '1', time: 0, speed: .5, pic: 'out' }, then: { time: 3 } },
    { h: '두 자리 사이를 오가기', t: `0~1로 오르내리는 값을 {{lerp}}에 넣으면 두 자리 사이를 오갑니다. 끝에 가까울수록 느려져서 자연스럽게 멈췄다 돌아옵니다.`, to: { motion: '2', time: .5, speed: .5, pic: 'out' }, then: { time: 2.5 } },
  ],
  why: [
    ['6.28을 곱하는 이유', `sin은 넣은 값이 2π, 약 6.28만큼 늘 때마다 한 번 되풀이합니다. 6.28을 곱해 두면 Speed가 1초에 되풀이하는 횟수가 되어 고르기 쉽습니다.`],
    ['앞 프레임을 기억하지 못하는 이유', `셰이더는 프레임마다 처음부터 다시 계산합니다. 조금씩 옮기는 것이 아니라 지금 시간이면 어디에 있어야 하는지를 바로 구합니다.`],
    ['오래 켜 두면 거칠어지는 이유', `시간이 커지면 소수점 아래를 담을 자리가 모자라 움직임이 끊겨 보입니다. 되풀이하는 주기에 맞춰 시간을 0으로 돌려 넘깁니다.`],
  ],
  uses: [
    ['흐르는 물과 컨베이어', '텍스처를 읽는 자리에 시간을 더합니다.'],
    ['강조 표시', '주울 수 있는 물건이 천천히 밝아졌다 어두워지게 합니다.'],
    ['둥둥 뜨는 물체', '버텍스 셰이더에서 높이에 sin을 더합니다.'],
  ],
  mistakes: [
    'sin의 결과를 그대로 색에 넣습니다. 절반의 시간 동안 음수라서 검게 멈춘 것처럼 보입니다.',
    '무늬가 가는 방향을 반대로 생각합니다. 자리에서 시간을 빼야 오른쪽으로 갑니다.',
    '빠르게 깜빡이게 합니다. 빛에 민감한 사람에게 위험할 수 있어서 1초에 세 번을 넘기지 않습니다.',
  ],
  missions: [
    { t: '빠르기를 0으로 내려 시간이 지나도 멈춰 있는지 보기', c: S => S.speed === 0 && S.time > .5 },
    { t: '밝아졌다 어두워지기에서 가장 밝은 때 찾기', c: S => S.motion === '0' && S.speed > 0 && swing(S, S.time) > .99 },
    { t: '오가기에서 원을 한가운데에 놓기', c: S => S.motion === '2' && S.speed > 0 && Math.abs(swing(S, S.time) - .5) < .04 },
  ],
  now: S => ({ Time: `${fmt(S.time, 2)}초`, Speed: fmt(S.speed, 2), swing: fmt(swing(S, S.time), 2) }),
  calc: S => S.motion === '1' ? `<div>옮긴 양 ${fmt(S.time, 2)} × ${fmt(S.speed, 2)} = ${fmt(S.time * S.speed, 2)}</div><div>소수만 남기면 <b>${fmt(f(S, S.time), 2)}</b></div><div>줄무늬 한 벌의 ${fmt(f(S, S.time) * 100, 0)}%만큼 오른쪽으로 옮겨 갔습니다.</div>`
    : `<div>sin(${fmt(S.time, 2)} × ${fmt(S.speed, 2)} × 6.28) = ${fmt(swing(S, S.time) * 2 - 1, 2)}</div><div>0.5를 곱하고 0.5를 더하면 <b>${fmt(swing(S, S.time), 2)}</b></div>${S.motion === '2' ? `<div>원의 가로 자리 ${fmt(.2 + .6 * swing(S, S.time), 2)}</div>` : ''}`,
});
