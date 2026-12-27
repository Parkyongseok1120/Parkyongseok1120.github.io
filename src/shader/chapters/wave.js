// 예제. 버텍스 셰이더에서 판을 물결치게 하고 노멀을 다시 구한다. 칸의 설명은 ../example.js 에 있다.
import { D2R, TAU, fmt } from '../../lab/engine.js';
import { example } from '../example.js';
import { sheet } from '../mesh.js';
import vs from '../code/wave.vert?raw';
import fs from '../code/wave.frag?raw';

const SPEED = TAU / 2; // 2초에 한 번 출렁인다

export default example({
  id: 'wave',
  short: '물결',
  title: '물결',
  lead: `버텍스 셰이더에서 꼭짓점을 옮기면 메시를 바꾸지 않고도 모양을 움직일 수 있고, 노멀도 같이 구해야 빛이 맞습니다.`,
  terms: ['Amplitude', 'Frequency', 'Speed', 'Time', 'phase', 'slope', 'FixNormal', 'sin', 'cos'],
  math: ['trig', 'diff'],
  pics: [['keep', '노멀을 그대로 둔 것'], ['fix', '노멀을 다시 구한 것']],
  shapes: [['sheet', '판', sheet()]],
  params: [['amp', '높이', 0, .35, .01], ['freq', '촘촘함', 1, 8, .1], ['time', '시간', 0, 4, .01, '초'], ['around', '빛 방향', -180, 180, 1, '°'], ['up', '빛 높이', 10, 80, 1, '°']],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ BaseColor: [.16, .55, .72], Amplitude: S.amp, Frequency: S.freq, Speed: SPEED, Time: S.time, FixNormal: k === 'fix' ? 1 : 0 }),
  view: { dist: 5.8, yaw: -58, pitch: 26 },
  ground: -.9,
  play: () => ({ ms: 4000, lin: true, at: (u, v) => ({ time: (v.time + 4 * u) % 4 }) }),
  state: { amp: 0, freq: 4, time: 0, around: 20, up: 35 },
  story: [
    { h: '꼭짓점 옮기기', t: `평평한 판의 꼭짓점을 위아래로 옮깁니다. X 위치에 {{Frequency}}를 곱해 {{sin}}에 넣고, 나온 값에 {{Amplitude}}를 곱한 만큼 올립니다.`, to: { amp: 0, freq: 4, time: 0, around: 20, up: 35, pic: 'fix' }, then: { amp: .16 } },
    { h: '시간으로 움직이기', t: `sin에 넣는 값에서 {{Time}}을 빼면 물결이 X 방향으로 나아갑니다. 꼭짓점은 제자리에서 오르내리기만 하고 옆으로 가지 않습니다.`, to: { amp: .16, time: 0, pic: 'fix' }, then: { time: 2 } },
    { h: '노멀이 그대로라면', t: `이 그림은 위치만 옮긴 것입니다. 노멀이 모두 위를 보고 있어서 어디나 밝기가 비슷하고, 물결이 잘 보이지 않습니다.`, to: { amp: .16, time: 0, pic: 'keep' }, then: { around: 160 } },
    { h: '기울기로 노멀 구하기', t: `물결의 기울기를 구해서 노멀을 다시 만듭니다. sin의 기울기는 {{cos}}으로 구하고, 코드에서는 {{slope}}입니다. 오르막에서는 노멀이 뒤로 눕고, 꼭대기에서는 똑바로 섭니다.`, to: { amp: .16, around: 20, pic: 'fix' }, then: { amp: .24 } },
  ],
  why: [
    ['꼭짓점이 많아야 하는 이유', `버텍스 셰이더는 있는 꼭짓점만 옮깁니다. 꼭짓점이 네 개뿐인 판은 물결치지 않고 기울기만 합니다. 이 예제의 판에는 꼭짓점이 가로세로 73개씩 있습니다.`],
    ['노멀을 이렇게 구하는 이유', `높이가 h인 면에서 X로 1만큼 가면 slope만큼 올라갑니다. 이 방향 (1, 0, slope)에 수직이고 위를 보는 방향이 (-slope, 0, 1)입니다.`],
    ['물처럼 보이게 하려면', `방향과 촘촘함이 다른 물결을 여러 개 더합니다. 기울기도 같이 더하면 되므로 노멀을 구하는 방법은 바뀌지 않습니다. 잔물결은 꼭짓점 대신 노멀맵으로 넣습니다.`],
  ],
  uses: [
    ['물과 용암', '물결 몇 개를 더해 수면을 움직입니다.'],
    ['풀과 나뭇잎', '뿌리에서 멀수록 많이 움직이게 버텍스 색을 곱합니다.'],
    ['깃발', '깃대에서 멀어질수록 높이를 키웁니다.'],
  ],
  mistakes: [
    '위치만 옮기고 노멀을 두고 갑니다. 움직이는데도 평평해 보입니다.',
    '물체 기준 위치를 씁니다. 판을 여러 장 이어 놓으면 이음매에서 물결이 끊깁니다.',
    '충돌도 같이 움직인다고 생각합니다. 버텍스 셰이더의 결과는 CPU가 모릅니다.',
  ],
  missions: [
    { t: '높이를 0.3 이상으로 올리기', c: S => S.amp >= .3 },
    { t: '촘촘함을 7 이상으로 올려 물결의 수 늘리기', c: S => S.freq >= 7 && S.amp > .03 },
    { t: '빛 높이를 15° 아래로 내려 두 그림의 차이 보기', c: S => S.up <= 15 && S.amp > .03 },
  ],
  now: S => ({ Amplitude: fmt(S.amp, 2), Frequency: fmt(S.freq, 1), Speed: fmt(SPEED, 2), Time: fmt(S.time, 2) + '초' }),
  calc: S => {
    const p = -S.time * SPEED, h = S.amp * Math.sin(p), k = S.amp * S.freq * Math.cos(p), l = Math.hypot(k, 1);
    return `<div>판의 가운데(X = 0)</div><div>phase = 0 × ${fmt(S.freq, 1)} − ${fmt(S.time, 2)} × ${fmt(SPEED, 2)} = ${fmt(p, 2)}</div>
      <div>높이 = ${fmt(S.amp, 2)} × sin(${fmt(p, 2)}) = <b>${fmt(h, 3)}</b></div>
      <div>기울기 = ${fmt(S.amp, 2)} × ${fmt(S.freq, 1)} × cos(${fmt(p, 2)}) = <b>${fmt(k, 3)}</b></div>
      <div>노멀 = <b>(${fmt(-k / l, 2)}, 0, ${fmt(1 / l, 2)})</b>, 위에서 ${fmt(Math.atan(Math.abs(k)) / D2R, 0)}° 기울어짐</div>`;
  },
});
