// 기초 예제. 셰이더에 들어오는 값이 어디서 왔는지 셋으로 나눠 본다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { board } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/inputs.frag?raw';

const base = S => [S.red, S.green, S.blue], A = .2, IN = .8, NAME = ['inCode', 'fromCPU', 'fromMesh'];
const val = (S, u) => [[IN, IN, IN], base(S), [u, u, u]][+S.src], all = (S, u) => base(S).map(c => c * u * IN), text = (S, u) => S.src === '1' ? `(${base(S).map(x => fmt(x, 2)).join(', ')})` : fmt(val(S, u)[0], 2);

export default example({
  id: 'inputs',
  short: '값이 들어오는 곳',
  title: '값이 들어오는 곳',
  lead: `셰이더가 쓰는 값은 코드에 적은 값, CPU가 보낸 값, 꼭짓점에서 온 값으로 나눌 수 있습니다.`,
  terms: ['inCode', 'cbuffer', 'BaseColor', 'fromMesh', 'VSOutput', 'TEXCOORD0', 'SV_Target'],
  pics: [['one', '값 하나'], ['all', '셋을 곱한 색']],
  shapes: [['board', '판', board()]],
  choices: [['src', '왼쪽에 볼 값', [['0', '코드'], ['1', 'CPU'], ['2', '꼭짓점']]]],
  params: [['red', '빨강', 0, 1, .01], ['green', '초록', 0, 1, .01], ['blue', '파랑', 0, 1, .01], ['at', 'B의 가로 자리', 0, 1, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ BaseColor: base(S), Show: k === 'one' ? +S.src : 3 }),
  mark(O, S) { for (const [t, u] of [['A', A], ['B', S.at]]) { const p = [0, 1 - 2 * u, 0]; O.dot(p, pal.a, 7); O.text(p, t, pal.ink); } },
  pick(S, u) { S.at = u; },
  view: { dist: 3.2, yaw: 0, pitch: 0 },
  play: () => ({ ms: 5000, lin: true, at: u => { const f = i => .5 + .5 * Math.cos(6.283 * (u - i / 3)); return { red: f(0), green: f(1), blue: f(2) }; } }),
  state: { src: '0', red: 1, green: .55, blue: .25, at: .8 },
  story: [
    { h: '코드에 적은 값', t: `{{inCode}}처럼 숫자를 코드에 바로 적으면 모든 픽셀에서 같습니다. 게임을 하는 도중에는 바꿀 수 없고, 고치면 셰이더를 다시 컴파일해야 합니다.`, to: { src: '0', at: .8, pic: 'one' } },
    { h: 'CPU가 보낸 값', t: `{{cbuffer}}에 적은 값은 CPU가 그리기 전에 넣어 줍니다. 한 번 그리는 동안 A와 B에서 같은 값입니다. 다음 프레임에는 다른 값을 넣을 수 있습니다.`, to: { src: '1', red: 1, green: .55, blue: .25, pic: 'one' }, then: { red: .3, green: .8, blue: 1 } },
    { h: '꼭짓점에서 온 값', t: `메시의 꼭짓점에 저장된 값은 버텍스 셰이더를 지나 픽셀까지 옵니다. 꼭짓점 사이에서는 섞인 값이 들어와서 A와 B의 값이 다릅니다.`, to: { src: '2', at: .3, pic: 'one' }, then: { at: .9 } },
    { h: '셋을 함께 쓰기', t: `오른쪽은 세 값을 곱한 색입니다. 색은 CPU에서, 왼쪽에서 오른쪽으로 밝아지는 정도는 꼭짓점에서, 전체를 조금 어둡게 하는 0.8은 코드에서 왔습니다.`, to: { src: '2', at: .8, pic: 'all' } },
    { h: '콜론 뒤의 이름', t: `{{TEXCOORD0}} 같은 이름을 시맨틱이라고 합니다. 버텍스 셰이더가 내보낸 값과 픽셀 셰이더가 받는 값을 이 이름으로 짝짓습니다. SV_로 시작하면 GPU가 쓰임을 정해 둔 자리입니다.`, to: { src: '2', at: .8, pic: 'all' } },
  ],
  why: [
    ['어디서 온 값인지 먼저 보는 이유', `모르는 셰이더를 열면 값마다 셋 가운데 어디서 왔는지 표시합니다. 픽셀마다 다른 값이 무엇인지 알면 그림의 모양이 어디서 생기는지 보입니다.`],
    ['네 번째로 텍스처', `그림 파일에서 읽는 값도 있습니다. 어느 자리를 읽을지 uv로 정하므로 텍스처의 값도 픽셀마다 다릅니다. 텍스처 묶음에서 다룹니다.`],
    ['cbuffer를 여러 개로 나누는 이유', `카메라는 한 프레임에 한 번, 물체의 위치는 물체마다 바뀝니다. 바뀌는 때가 같은 것끼리 묶으면 다시 보내는 양이 줄어듭니다.`],
  ],
  uses: [
    ['cbuffer', '물체의 색, 지난 시간, 카메라의 위치를 넘깁니다.'],
    ['꼭짓점', '위치, 노멀, UV처럼 표면마다 다른 값을 넘깁니다.'],
    ['코드에 적은 값', '바꿀 일이 없는 비율이나 원주율을 적습니다.'],
  ],
  mistakes: [
    'cbuffer의 값을 셰이더에서 바꾸려고 합니다. 읽기만 할 수 있습니다.',
    '자주 바꿀 숫자를 코드에 적습니다. 바꿀 때마다 컴파일을 기다립니다.',
    '버텍스 셰이더와 픽셀 셰이더의 시맨틱을 다르게 적습니다. 짝이 맞지 않아 값이 넘어오지 않습니다.',
  ],
  missions: [
    { t: 'CPU 값을 골라 A와 B의 색이 같은지 확인하기', c: S => S.src === '1' },
    { t: '꼭짓점 값을 골라 B의 값을 0.5로 맞추기', c: S => S.src === '2' && Math.abs(S.at - .5) < .011 },
    { t: 'CPU가 보낸 색을 검정으로 바꿔 오른쪽 그림이 모두 검어지는지 보기', c: S => base(S).every(x => x < .02) },
  ],
  now: S => ({ BaseColor: `(${base(S).map(x => fmt(x, 2)).join(', ')})`, inCode: '0.8', fromCPU: `(${base(S).map(x => fmt(x, 2)).join(', ')})`, fromMesh: `A ${fmt(A, 2)}, B ${fmt(S.at, 2)}`, uv: `가로만 A ${fmt(A, 2)}, B ${fmt(S.at, 2)}` }),
  calc: S => `<div>{{${NAME[+S.src]}}}</div><div>A에서 <b>${text(S, A)}</b></div><div>B에서 <b>${text(S, S.at)}</b></div><div>${S.src === '2' ? S.at === A ? 'A와 B가 같은 자리에 있어서 값이 같습니다.' : '픽셀마다 다른 값입니다.' : '모든 픽셀에서 같은 값입니다.'}</div>${chip(all(S, A), 'A에서 셋을 곱한 색')}${chip(all(S, S.at), 'B에서 셋을 곱한 색')}`,
});
