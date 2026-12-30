// 이펙트 예제. 노이즈로 읽는 자리를 휘어 불꽃과 용암을 만든다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { board, sheet } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/flame.frag?raw';

const FIRE = { DarkColor: [.72, .06, .03], HotColor: [1, .42, .04], BrightColor: [1, .95, .62] }, LAVA = { DarkColor: [.13, .05, .05], HotColor: [.95, .26, .03], BrightColor: [1, .88, .4] };
const lava = S => S.kind === '1', step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const heatColor = (c, h) => mix(mix(c.DarkColor, c.HotColor, step(0, .5, h)), c.BrightColor, step(.5, 1, h));
/** 바닥에 깔린 판. 자리는 0~1 이다. */
const FLOOR = (() => { const m = sheet(2, 1.3); return { ...m, uv: Array.from({ length: m.pos.length / 3 }, (_, i) => [.5 + m.pos[i * 3 + 1] / 2.6, .5 - m.pos[i * 3] / 2.6]).flat() }; })();

export default example({
  id: 'flame',
  short: '불꽃과 용암',
  title: '불꽃과 용암',
  lead: `그림을 읽는 자리를 노이즈로 조금씩 옮기면 모양이 일렁입니다. 단순한 모양 하나로 불꽃과 용암을 만듭니다.`,
  terms: ['bend', 'Warp', 'place', 'heat', 'Noise', 'NoiseScale', 'Time', 'Speed', 'KeepRoot', 'UseLava'],
  pics: [['still', '휘기 전'], ['on', '휜 것']],
  shapes: [['board', '판', board()]],
  extra: { floor: FLOOR },
  choices: [['kind', '만들 것', [['0', '불꽃'], ['1', '용암']]]],
  params: [['time', '시간', 0, 4, .01, '초'], ['warp', '휘는 양', 0, 1, .01], ['size', '무늬 촘촘함', 1, 8, .1], ['speed', '빠르기', 0, 3, .05]],
  checks: [['root', '아래쪽은 덜 휘기'], ['gray', '뜨거운 정도를 회색으로 보기']],
  passes: [{ vs, fs, mesh: S => lava(S) ? 'floor' : 'board', blend: () => 'write' }],
  uniforms: (S, k) => ({ ...lava(S) ? LAVA : FIRE, Warp: k === 'on' ? S.warp : 0, NoiseScale: S.size, Speed: S.speed, Time: S.time, KeepRoot: S.root === 'on' ? 1 : 0, UseLava: lava(S) ? 1 : 0, ShowHeat: S.gray === 'on' ? 1 : 0 }),
  view: { dist: 4.4, yaw: -14, pitch: 18 },
  ground: S => lava(S) ? null : -1,
  play: () => ({ ms: 4000, lin: true, at: u => ({ time: 4 * u }) }),
  state: { kind: '0', time: 0, warp: .45, size: 4, speed: 1.2, root: 'on', gray: 'off' },
  story: [
    { h: '단순한 모양에서 시작', t: `아래가 둥글고 위가 뾰족한 모양을 만듭니다. 한가운데가 가장 뜨겁고 가장자리로 갈수록 식습니다. 아직은 물방울을 그려 놓은 것처럼 보입니다.`, to: { kind: '0', warp: 0, time: 0, size: 4, speed: 1.2, root: 'off', gray: 'off', pic: 'still' } },
    { h: '읽는 자리 옮기기', t: `모양을 옮기는 대신 픽셀이 읽는 자리를 옮깁니다. 노이즈에서 0.5를 빼면 −0.5부터 0.5까지가 되어 왼쪽과 오른쪽으로 고르게 휩니다.`, to: { kind: '0', warp: 0, time: 0, size: 4, root: 'off', gray: 'off', pic: 'on' }, then: { warp: .35 } },
    { h: '위로 올라가게', t: `노이즈를 읽는 자리에 시간을 더하면 휘는 모양이 위로 올라갑니다. 불꽃의 모양은 그대로인데 타오르는 것처럼 보입니다.`, to: { kind: '0', warp: .35, time: 0, speed: 1.2, root: 'off', gray: 'off', pic: 'on' }, then: { time: 2 } },
    { h: '뿌리는 붙잡아 두기', t: `아래쪽까지 흔들리면 불이 장작에서 떨어져 보입니다. 휘는 양에 높이를 곱하면 맨 아래는 0이 되고, 위로 갈수록 많이 휩니다.`, to: { kind: '0', warp: .5, time: 0, root: 'on', gray: 'off', pic: 'on' }, then: { time: 2 } },
    { h: '뜨거운 정도를 색으로', t: `셰이더가 구한 것은 0부터 1까지의 숫자 하나입니다. 이 숫자로 빨강, 주황, 노랑을 차례로 섞습니다. [뜨거운 정도를 회색으로 보기]를 끄고 켜면서 비교해 봅니다.`, to: { kind: '0', warp: .5, time: 1, root: 'on', gray: 'on', pic: 'on' } },
    { h: '같은 방법으로 용암', t: `모양만 바위 사이의 틈으로 바꿉니다. 자리를 휘는 코드는 그대로인데, 틈이 끈적하게 뒤틀리면서 흐릅니다. 용암은 불꽃보다 느리게 움직여야 무거워 보입니다.`, to: { kind: '1', warp: .1, time: 0, size: 3, speed: .3, root: 'off', gray: 'off', pic: 'on' }, then: { warp: .45, time: 2 } },
  ],
  why: [
    ['모양이 반대로 움직이는 이유', `읽는 자리에 양수를 더하면 픽셀은 오른쪽의 그림을 가져옵니다. 그래서 화면에서는 그림이 왼쪽으로 옮겨 간 것처럼 보입니다. 텍스처의 자리를 옮길 때와 같습니다.`],
    ['노이즈를 두 개 읽는 이유', `노이즈 하나를 가로와 세로에 같이 쓰면 늘 비스듬한 한 방향으로만 휩니다. 멀리 떨어진 자리에서 한 번 더 읽으면 서로 상관없는 값이 나옵니다.`],
    ['1보다 큰 밝기', `실제 불은 화면이 나타낼 수 있는 흰색보다 밝습니다. 게임에서는 색에 1보다 큰 수를 곱해 두고, 넘치는 밝기를 블룸으로 번지게 합니다.`],
  ],
  uses: [
    ['횃불과 모닥불', '판 하나로 멀리 있는 불을 값싸게 그립니다.'],
    ['용암 바닥', '피해를 주는 땅을 빛나는 틈으로 알립니다.'],
    ['물과 연기', '휘는 양과 색을 바꾸면 일렁이는 물이나 연기가 됩니다.'],
  ],
  mistakes: [
    '노이즈에서 0.5를 빼지 않습니다. 0부터 1까지만 더해져서 모양 전체가 한쪽으로 밀립니다.',
    '용암의 자리에 시간을 끝없이 더합니다. 숫자가 커지면 노이즈가 거칠어집니다. 노이즈가 반복되는 길이에서 0으로 되돌립니다.',
    '빛나는 용암을 주변 조명 없이 둡니다. 셰이더의 색은 다른 물체를 비추지 않으므로 빛을 따로 놓습니다.',
  ],
  missions: [
    { t: '휘는 양을 0으로 내려 원래 모양 확인하기', c: S => S.warp <= .005 },
    { t: '불꽃에서 무늬 촘촘함을 7 이상으로 올리기', c: S => !lava(S) && S.size >= 7 && S.warp > .2 },
    { t: '용암을 고르고 뜨거운 정도를 회색으로 보기', c: S => lava(S) && S.gray === 'on' },
  ],
  now: S => ({ Warp: fmt(S.warp, 2), NoiseScale: fmt(S.size, 1), Speed: fmt(S.speed, 2), Time: `${fmt(S.time, 2)}초`, KeepRoot: S.root === 'on' ? '1' : '0', UseLava: lava(S) ? '1' : '0' }),
  calc: S => `<div>노이즈가 가장 클 때(1)와 작을 때(0) 옮기는 양</div><div>(1 − 0.5) × ${fmt(S.warp, 2)} = <b>${fmt(S.warp / 2, 3)}</b></div><div>(0 − 0.5) × ${fmt(S.warp, 2)} = <b>${fmt(-S.warp / 2, 3)}</b></div>${S.root === 'on' ? `<div>절반 높이에서는 0.5를 곱해 <b>${fmt(S.warp / 4, 3)}</b>까지</div>` : ''}<div>뜨거운 정도마다 칠하는 색</div>${[0, .25, .5, .75, 1].map(h => chip(heatColor(lava(S) ? LAVA : FIRE, h), fmt(h, 2))).join('')}`,
});
