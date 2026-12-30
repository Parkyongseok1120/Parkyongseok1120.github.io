// 이펙트 예제. 테두리와 흐르는 무늬, 맞은 자리의 물결을 더해 보호막을 만든다. 칸의 설명은 ../example.js 에 있다.
import { D2R, fmt } from '../../lab/engine.js';
import { example } from '../example.js';
import { ball, hit, knot, put, world } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/shield.frag?raw';
import solid from '../code/diffuse.frag?raw';

const COLOR = [.16, .62, 1], BALL = ball(), START = [.64, .58, .5], W = world(0, 1);
const skin = (cull, on) => ({ vs, fs, cull, on, blend: () => 'read' });

export default example({
  id: 'shield',
  short: '보호막',
  title: '보호막',
  lead: `보호막은 가장자리의 빛, 흐르는 무늬, 맞은 자리의 물결을 더해서 만듭니다. 더한 값을 색의 세기와 불투명도에 함께 씁니다.`,
  terms: ['rim', 'vein', 'ring', 'glow', 'HitPos', 'HitSpread', 'PatternStrength', 'Noise', 'Time', 'abs'],
  pics: [['rim', '가장자리만'], ['on', '모두 더한 것']],
  shapes: [['ball', '공', BALL]],
  extra: { core: put(knot(), [.55, .55, .55], [0, 0, 0]) },
  params: [['time', '시간', 0, 4, .01, '초'], ['pattern', '무늬의 세기', 0, 1, .01], ['size', '무늬 촘촘함', 1, 6, .1], ['power', '날카로움', 1, 8, .1], ['spread', '물결 퍼짐', 0, 1, .01]],
  checks: [['back', '안쪽 면도 그리기']],
  passes: [
    { vs, fs: solid, mesh: () => 'core', u: () => ({ BaseColor: [.95, .72, .42], Ambient: .35, UseLight: 1 }) },
    skin('front', S => S.back === 'on'), skin('back'),
  ],
  uniforms: (S, k) => ({ ShieldColor: COLOR, RimPower: S.power, NoiseScale: S.size, Speed: .8, Time: S.time, HitPos: S.at, ...k === 'on' ? { PatternStrength: S.pattern, HitSpread: S.spread } : { PatternStrength: 0, HitSpread: 1 } }),
  tap(S, O, x, y) { const h = hit(O, x, y, BALL, W); if (!h) return false; S.at = h.pos; S.spread = .25; },
  hint: '보호막을 누르면 그 자리를 맞고, 끌면 보는 방향이 바뀝니다',
  view: { dist: 5, yaw: -52, pitch: 14 },
  play: () => ({ ms: 4000, lin: true, at: u => ({ time: 4 * u, spread: u < 1 ? 4 * u % 1 : 1 }) }),
  state: { time: 0, pattern: .7, size: 2.6, power: 2.5, spread: 1, back: 'on', at: START, around: 20, up: 50 },
  story: [
    { h: '가운데를 비우기', t: `림 라이트에서 쓴 식을 불투명도에 넣습니다. 정면을 보는 가운데는 0이라서 안의 물체가 보이고, 옆으로 누운 가장자리는 1에 가까워서 짙습니다.`, to: { pattern: 0, spread: 1, power: 2.5, back: 'off', time: 0, pic: 'rim' } },
    { h: '무늬 만들기', t: `노이즈가 0.5인 곳만 밝게 하면 구불구불하게 이어지는 줄이 나옵니다. 이 값을 가장자리의 빛에 더합니다.`, to: { pattern: 0, size: 2.6, spread: 1, back: 'off', time: 0, pic: 'on' }, then: { pattern: .8 } },
    { h: '무늬 흐르게 하기', t: `노이즈를 읽는 위치에서 시간을 빼면 무늬가 위로 올라갑니다. 위치는 물체 기준인 {{posOS}}라서 보호막을 옮겨도 무늬가 따라옵니다.`, to: { pattern: .8, spread: 1, back: 'off', time: 0, pic: 'on' }, then: { time: 2 } },
    { h: '맞은 자리의 물결', t: `맞은 자리에서 떨어진 거리가 {{HitSpread}}와 비슷한 곳만 밝게 합니다. 값이 커지면 고리가 퍼지고 점점 흐려집니다. 보호막을 눌러 다른 자리를 맞혀 봅니다.`, to: { pattern: .15, spread: 0, back: 'off', at: START, pic: 'on' }, then: { spread: .35 } },
    { h: '안쪽 면 그리기', t: `반대편의 안쪽 면도 그리면 속이 빈 공처럼 보입니다. 안쪽 면은 노멀이 카메라를 등져서 dot이 음수입니다. {{abs}}로 부호를 떼어 같은 식을 씁니다.`, to: { pattern: .8, spread: 1, back: 'on', pic: 'on' } },
  ],
  why: [
    ['색과 불투명도에 같은 값을 쓰는 이유', `빛나는 곳만 보여야 하므로 어두운 곳은 투명해야 합니다. 값 하나를 두 곳에 넣으면 밝을수록 짙어지고, 0인 곳은 완전히 비칩니다.`],
    ['노이즈에서 줄이 나오는 이유', `노이즈는 부드럽게 오르내립니다. 0.5를 지나는 곳은 지도의 등고선처럼 끊어지지 않고 이어집니다. 여러 번 곱하면 그 선만 남습니다.`],
    ['물체 기준의 거리', `공의 표면을 따라 잰 거리가 아니라 곧은 거리입니다. 반지름이 1인 공에서는 반대편까지가 2이므로 HitSpread에 2를 곱했습니다.`],
  ],
  uses: [
    ['캐릭터의 보호막', '체력이 줄면 색을 바꾸고, 깨질 때 디졸브를 같이 씁니다.'],
    ['들어갈 수 없는 구역', '가까이 갔을 때만 무늬를 밝혀 막혀 있음을 알립니다.'],
    ['스캔과 음파', '물결의 식만 쓰면 바닥에 퍼지는 탐지 효과가 됩니다.'],
  ],
  mistakes: [
    '깊이를 적으면서 그립니다. 반투명한 면이 깊이를 적으면 뒤에 그리는 것이 사라집니다.',
    '앞면부터 그립니다. 반투명은 먼 것부터 그려야 하므로 안쪽 면을 먼저, 바깥 면을 나중에 그립니다.',
    '맞은 자리를 월드 위치로 넘깁니다. 캐릭터가 움직이면 물결이 그 자리에 남습니다.',
  ],
  missions: [
    { t: '보호막을 눌러 물결 만들기', c: S => String(S.at) !== String(START) && S.spread < 1 },
    { t: '무늬를 0으로, 날카로움을 6 이상으로 바꿔 얇은 막 만들기', c: S => S.pattern <= .01 && S.power >= 6 },
    { t: '무늬 촘촘함을 5 이상으로 올리기', c: S => S.size >= 5 && S.pattern > .2 },
  ],
  now: S => ({ Time: `${fmt(S.time, 2)}초`, PatternStrength: fmt(S.pattern, 2), NoiseScale: fmt(S.size, 1), RimPower: fmt(S.power, 1), HitSpread: fmt(S.spread, 2), HitPos: `(${S.at.map(x => fmt(x, 2)).join(', ')})` }),
  calc: S => `<div>노멀과 V가 이루는 각마다 가장자리의 값</div>${[0, 45, 70, 90].map(a => `<div>${a}°: (1 − ${fmt(Math.cos(a * D2R), 2)})<sup>${fmt(S.power, 1)}</sup> = <b>${fmt((1 - Math.cos(a * D2R)) ** S.power, 3)}</b></div>`).join('')}<div>물결의 반지름: ${fmt(S.spread, 2)} × 2 = <b>${fmt(S.spread * 2, 2)}</b></div><div>물결의 세기: 1 − ${fmt(S.spread, 2)} = <b>${fmt(1 - S.spread, 2)}</b></div>`,
});
