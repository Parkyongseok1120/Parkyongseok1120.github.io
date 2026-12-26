// 표면 예제. 반투명한 유리 두 장을 그리는 순서만 바꿔 비교한다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { ball, board, put } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/glass.frag?raw';
import solid from '../code/diffuse.frag?raw';

const RED = [.95, .25, .3], BLUE = [.2, .5, 1];
const glass = (mesh, color, on) => ({ vs, fs, on, mesh: () => mesh, blend: S => S.zw === 'on' ? 'write' : 'read', u: S => ({ GlassColor: color, Opacity: S.opacity }) });
/** 검은 배경에 first 를 먼저, second 를 나중에 겹친 색 */
const over = (first, second, a) => second.map((x, i) => x * a + first[i] * a * (1 - a));

export default example({
  id: 'glass',
  short: '반투명',
  title: '반투명 겹치기',
  lead: `반투명은 이미 그려진 색과 섞어 칠하므로, 같은 유리 두 장도 그리는 순서에 따라 색이 달라집니다.`,
  terms: ['GlassColor', 'Opacity', 'SV_Target'],
  pics: [['red', '빨강을 먼저'], ['blue', '파랑을 먼저']],
  shapes: [['ball', '공', put(ball(), [.42, .42, .42], [0, 0, -.35])]],
  extra: { red: put(board(), [1, .85, .85], [-1, .2, .2]), blue: put(board(), [1, .85, .85], [1, -.2, -.15]) },
  params: [['opacity', '불투명도', 0, 1, .01], ['yaw', '회전', -180, 180, 1, '°']],
  checks: [['zw', '유리도 깊이 적기']],
  passes: [
    { vs, fs: solid, mesh: () => 'ball', u: () => ({ BaseColor: [.95, .8, .4], Ambient: .3, UseLight: 1 }) },
    glass('red', RED, (S, k) => k === 'red'), glass('blue', BLUE), glass('red', RED, (S, k) => k === 'blue'),
  ],
  uniforms: () => ({}),
  mark(O, S) { const a = S.yaw * Math.PI / 180, at = (x, y, z) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]; O.text(at(-1, .6, 1.07), '빨강', pal.xc); O.text(at(1, -.7, .72), '파랑', pal.zc); },
  view: { dist: 5.6, yaw: -24, pitch: 12 },
  ground: -1,
  play: () => ({ ms: 7000, lin: true, at: (u, v) => ({ yaw: ((v.yaw + 360 * u + 180) % 360 + 360) % 360 - 180 }) }),
  state: { opacity: .5, zw: 'off', around: 40, up: 50 },
  story: [
    { h: '뒤의 색과 섞기', t: `셰이더가 {{Opacity}}를 색과 함께 내보내면 GPU가 이미 그려진 색과 섞습니다. 새 색에는 불투명도를, 뒤의 색에는 1에서 뺀 값을 곱해 더합니다.`, to: { opacity: 0, yaw: 0, zw: 'off', pic: 'red' }, then: { opacity: .5 } },
    { h: '순서가 색을 바꿈', t: `지금 뒤에 있는 유리는 빨강입니다. 빨강을 먼저 그리면 겹친 곳이 앞에 있는 파랑에 가깝고, 파랑을 먼저 그리면 뒤에 있는 빨강이 앞으로 나온 것처럼 보입니다.`, to: { opacity: .6, yaw: 0, zw: 'off', pic: 'blue' } },
    { h: '돌리면 순서도 바뀜', t: `반 바퀴를 돌리면 파랑이 뒤로 갑니다. 이제는 파랑을 먼저 그려야 맞으므로, 엔진은 프레임마다 카메라에서 먼 것부터 줄을 세웁니다.`, to: { opacity: .6, yaw: 0, zw: 'off', pic: 'red' }, then: { yaw: 180 } },
    { h: '깊이를 적으면', t: `불투명한 물체는 카메라까지의 깊이를 적어 두어 뒤의 물체를 가립니다. 유리도 깊이를 적으면 앞의 유리를 먼저 그렸을 때 뒤의 유리가 통째로 사라집니다.`, to: { opacity: .6, yaw: 0, zw: 'off', pic: 'blue' }, then: { zw: 'on' } },
  ],
  why: [
    ['공은 왜 항상 맞을까', `불투명한 공을 가장 먼저 그리고 깊이도 적었습니다. 유리는 그 깊이와 견주기만 하므로 공보다 뒤에 있는 부분은 가려지고 앞에 있는 부분은 공과 섞입니다.`],
    ['서로 파고든 유리', `두 유리가 엇갈려 꽂혀 있으면 왼쪽에서는 하나가, 오른쪽에서는 다른 하나가 앞입니다. 물체를 통째로 줄 세우는 방법으로는 맞출 수 없어서 메시를 나누거나 겹치지 않게 놓습니다.`],
    ['비용이 커지는 이유', `불투명한 물체는 가려진 픽셀을 건너뛸 수 있습니다. 반투명은 겹친 수만큼 같은 픽셀을 다시 계산하므로 화면을 덮는 연기가 여러 장이면 느려집니다.`],
  ],
  uses: [
    ['유리와 물', '뒤에 있는 것이 비쳐 보이게 합니다.'],
    ['연기와 불꽃', '작은 판을 여러 장 겹쳐 부피가 있는 것처럼 보이게 합니다.'],
    ['화면의 UI', '뒤에 놓을 것부터 차례로 그립니다.'],
  ],
  mistakes: [
    '유리 하나 때문에 건물 전체를 반투명으로 둡니다. 유리만 머티리얼을 나눕니다.',
    '거의 안 보이는 반투명을 그대로 둡니다. 불투명도가 0.01이어도 픽셀을 모두 계산합니다.',
    '불꽃처럼 밝은 것에 섞기를 씁니다. 색을 더하는 방식은 순서와 상관없이 결과가 같아서 정렬하지 않아도 됩니다.',
  ],
  missions: [
    { t: '불투명도를 1로 올려 순서가 틀린 그림 찾기', c: S => S.opacity >= .99 },
    { t: '150° 넘게 돌려 맞는 순서가 바뀌는지 보기', c: S => Math.abs(S.yaw) >= 150 },
    { t: '유리도 깊이 적기를 켜고 사라지는 유리 찾기', c: S => S.zw === 'on' && S.opacity > .2 },
  ],
  now: S => ({ Opacity: fmt(S.opacity, 2) }),
  calc: S => { const a = S.opacity, r = over(RED, BLUE, a), b = over(BLUE, RED, a), f = c => `(${c.map(x => fmt(x, 2)).join(', ')})`;
    return `<div>검은 배경에서 두 유리가 겹친 곳${S.zw === 'on' ? '(깊이를 적지 않을 때)' : ''}</div><div>빨강 먼저: 파랑 × ${fmt(a, 2)} + 빨강 × ${fmt(a, 2)} × ${fmt(1 - a, 2)}</div>${chip(r, f(r))}<div>파랑 먼저: 빨강 × ${fmt(a, 2)} + 파랑 × ${fmt(a, 2)} × ${fmt(1 - a, 2)}</div>${chip(b, f(b))}`; },
});
