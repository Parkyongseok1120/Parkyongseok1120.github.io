// 버텍스 셰이더에서 sin 과 cos 으로 꼭짓점을 돌리고 비튼다. 칸의 설명은 ../example.js 에 있다.
import { D2R, fmt, pal, alpha } from '../../lab/engine.js';
import { example } from '../example.js';
import { cube } from '../mesh.js';
import vs from '../code/vspin.vert?raw';
import fs from '../code/vspin.frag?raw';

const TOP = [.62, .62, 1.15];
const turn = (q, a) => { const c = Math.cos(a), s = Math.sin(a); return [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; };
const angle = S => (S.angle + S.twist * TOP[2]) * D2R;

export default example({
  id: 'vspin',
  short: '꼭짓점 돌리기',
  title: '꼭짓점 돌리기',
  lead: `sin과 cos을 쓰면 꼭짓점이 원을 따라 돕니다. 높이마다 다른 각도로 돌리면 기둥이 비틀립니다.`,
  terms: ['Turn', 'Angle', 'Twist', 'angle', 'sin', 'cos', 'TurnNormal', 'normalOS'],
  math: ['trig', 'xform'],
  pics: [['keep', '노멀은 그대로'], ['fix', '노멀도 돌린 것']],
  shapes: [['tower', '기둥', cube(24, [.62, .62, 1.15])]],
  params: [['angle', '돌리는 각도', -180, 180, 1, '°'], ['twist', '비트는 각도', -120, 120, 1, '°'], ['around', '빛 방향', -180, 180, 1, '°']],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ BaseColor: [.45, .7, .95], Angle: S.angle * D2R, Twist: S.twist * D2R, TurnNormal: k === 'fix' ? 1 : 0 }),
  mark(O, S) {
    const r = Math.hypot(TOP[0], TOP[1]), z = TOP[2], a = angle(S), ring = Array.from({ length: 49 }, (_, i) => [r * Math.cos(i / 48 * 6.2832), r * Math.sin(i / 48 * 6.2832), z]);
    O.path(ring, alpha(pal.ink, .45), 1.2, [4, 5]); const p = turn(TOP, a);
    O.line([0, 0, z], p, pal.a, 2); O.dot(TOP, alpha(pal.ink, .7), 4); O.dot(p, pal.a, 6);
  },
  view: { dist: 5, yaw: -32, pitch: 30 },
  play: () => ({ ms: 6000, lin: true, at: (u, v) => ({ angle: ((v.angle + 360 * u + 180) % 360 + 360) % 360 - 180 }) }),
  state: { angle: 0, twist: 0, around: 30, up: 30 },
  story: [
    { h: '원을 따라 옮기기', t: `꼭짓점은 가운데 축에서 떨어진 거리를 지키면서 원을 따라 움직입니다. 점선이 그 길입니다. 높이인 z는 바뀌지 않고 x와 y만 바뀝니다.`, to: { angle: 0, twist: 0, around: 30, pic: 'fix' }, then: { angle: 60 } },
    { h: 'sin과 cos의 일', t: `각도를 넣으면 {{cos}}은 원래 방향이 얼마나 남는지, {{sin}}은 옆 방향으로 얼마나 가는지 알려 줍니다. 두 값을 섞은 식이 {{Turn}}입니다. 식은 외우지 않고 가져다 써도 됩니다.`, to: { angle: 0, twist: 0, around: 30, pic: 'fix' }, then: { angle: 90 } },
    { h: '높이마다 다르게', t: `각도에 높이를 곱한 값을 더합니다. 높이가 0인 가운데는 그대로이고, 위로 갈수록 더 돌고 아래로 갈수록 반대로 돕니다. 그래서 기둥이 비틀립니다.`, to: { angle: 0, twist: 0, around: 30, pic: 'fix' }, then: { twist: 70 } },
    { h: '노멀도 같이 돌리기', t: `위치만 돌리면 면이 바라보는 방향은 옛날 값 그대로입니다. 왼쪽은 기둥이 돌아도 밝은 면이 따라 돌아서 빛이 틀립니다. 노멀도 같은 각도로 돌려야 합니다.`, to: { angle: 0, twist: 0, around: 30, pic: 'keep' }, then: { angle: 120 } },
  ],
  why: [
    ['가운데가 기준인 이유', `이 식은 (0, 0)을 중심으로 돌립니다. 다른 곳을 중심으로 돌리려면 그 자리를 뺀 다음 돌리고 다시 더합니다. 문은 경첩의 자리를 빼고 돌립니다.`],
    ['각도의 단위', `HLSL의 sin과 cos은 라디안을 받습니다. 한 바퀴가 360이 아니라 약 6.28입니다. 도로 적은 값은 radians 함수로 바꿉니다.`],
    ['비튼 기둥의 노멀', `비틀면 옆면이 조금 기울어서 노멀을 더 고쳐야 정확합니다. 많이 비틀지 않으면 돌리기만 해도 차이가 작습니다.`],
  ],
  uses: [
    ['회전하는 동전과 프로펠러', '각도에 시간을 넣습니다. CPU에서 물체를 돌리지 않아도 됩니다.'],
    ['회오리', '가운데에서 멀수록 각도를 다르게 줍니다.'],
    ['휘어지는 나무', '높이에 따라 기울이는 각도를 키웁니다.'],
  ],
  mistakes: [
    '도(°)로 적은 값을 그대로 sin에 넣습니다. 90을 넣으면 90라디안으로 계산합니다.',
    'x를 바꾼 다음 그 값으로 y를 구합니다. 두 식 모두 원래의 x와 y를 써야 합니다.',
    '위치만 돌리고 노멀을 두고 갑니다. 물체는 도는데 밝은 면이 이상하게 따라옵니다.',
  ],
  missions: [
    { t: '기둥을 정확히 90° 돌리기', c: S => Math.abs(S.angle) === 90 && S.twist === 0 },
    { t: '비트는 각도를 100° 이상으로 올리기', c: S => Math.abs(S.twist) >= 100 },
    { t: '각도를 45°로 두고 빛을 돌려 두 그림의 차이 보기', c: S => Math.abs(S.angle - 45) <= 1 && Math.abs(S.around - 30) > 40 },
  ],
  now: S => ({ Angle: `${fmt(S.angle * D2R, 2)} (${S.angle}°)`, Twist: `${fmt(S.twist * D2R, 2)} (${S.twist}°)`, angle: fmt(angle(S), 2) }),
  calc: S => { const a = angle(S), p = turn(TOP, a), c = Math.cos(a), s = Math.sin(a), q = fmt(TOP[0], 2);
    return `<div>위쪽 꼭짓점 (${q}, ${q}, ${fmt(TOP[2], 2)})</div><div>angle = ${fmt(S.angle, 0)}° + ${fmt(TOP[2], 2)} × ${fmt(S.twist, 0)}° = <b>${fmt(a / D2R, 0)}°</b></div><div>cos = ${fmt(c, 2)}, sin = ${fmt(s, 2)}</div>
      <div>x = ${q} × ${fmt(c, 2)} − ${q} × ${fmt(s, 2)} = <b>${fmt(p[0], 2)}</b></div><div>y = ${q} × ${fmt(s, 2)} + ${q} × ${fmt(c, 2)} = <b>${fmt(p[1], 2)}</b></div>`; },
});
