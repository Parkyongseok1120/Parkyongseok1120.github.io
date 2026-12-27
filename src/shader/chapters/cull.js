// 파이프라인 예제. 뒷면과 화면 밖의 삼각형이 버려지는 것을 센다. 판정은 ../raster.js 의 project 가 한다.
import { pal, alpha } from '../../lab/engine.js';
import { scale, add } from '../../lab/math3.js';
import { example } from '../example.js';
import { box, board, world } from '../mesh.js';
import { project, raster, sheet, eyeLines, clip, css } from '../raster.js';
import vs from '../code/common.vert?raw';
import fs from '../code/diffuse.frag?raw';

const flip = m => ({ ...m, pos: m.pos.map((x, i) => i % 3 === 1 ? -x : x), nor: m.nor.map(x => -x) }); // 카메라 쪽(-X)을 보는 판
const MESH = { box: box(), card: flip(board()) }, COLOR = [.96, .56, .24], ROOM = .3;
const thing = S => [{ mesh: MESH[S.shape], W: world(S.turn, 1).map((x, i) => i < 12 ? x * .95 : [0, S.side, .1][i - 12] ?? x), color: COLOR }];
const both = S => S.two === 'on', list = S => project(thing(S), both(S)), on = t => t.state === 'in' || t.state === 'cut', count = (S, k) => list(S).filter(t => t.state === k).length;
/** 순서를 보여 줄 삼각형. 카메라 쪽(-X) 면의 첫 삼각형이다. */
const marked = (S, l) => l.find(t => { const n = world(S.turn, 1); return t.nor[0] * -n[0] + t.nor[1] * -n[1] > .99; });
const LOOK = { out: () => pal.zc, back: () => alpha(pal.ink, .55), cut: () => pal.b, in: () => css(COLOR) };

/** 꼭짓점의 순서를 1, 2, 3 과 도는 화살표로 그린다. */
function order(s, t) {
  const p = t.p.map(s.at), c = [0, 1].map(k => (p[0][k] + p[1][k] + p[2][k]) / 3), q = p.map(a => a.map((x, k) => c[k] + (x - c[k]) * .62));
  const x = s.c;
  x.strokeStyle = pal.ink; x.lineWidth = 2.5; x.beginPath(); x.moveTo(...q[0]); x.lineTo(...q[1]); x.lineTo(...q[2]); x.stroke();
  const a = Math.atan2(q[2][1] - q[1][1], q[2][0] - q[1][0]); x.fillStyle = pal.ink; x.beginPath(); x.moveTo(...q[2]); for (const d of [2.6, -2.6]) x.lineTo(q[2][0] + 12 * Math.cos(a + d), q[2][1] + 12 * Math.sin(a + d)); x.fill();
  q.forEach((v, i) => { x.fillStyle = pal.ink; x.beginPath(); x.arc(...v, 10, 0, 7); x.fill(); x.fillStyle = pal.halo; x.font = `700 13px ${pal.font}`; x.textAlign = 'center'; x.fillText(i + 1, v[0], v[1] + 4.5); x.textAlign = 'left'; });
}

function screen(O, S) {
  const s = Object.assign(sheet(O, ROOM), { c: O.c }), l = list(S), c = O.c;
  c.fillStyle = alpha(pal.ink, .05); c.fillRect(s.x, s.y, s.w, s.h);
  const r = raster(l, thing(S), 240, 135); s.cells(240, 135, k => r.color[k] && css(r.color[k]));
  for (const t of l) if (!on(t)) s.poly(t.p, null, LOOK[t.state](), 1, [4, 4]);
  for (const t of l) if (on(t)) { if (t.state === 'cut') s.poly(t.p, null, LOOK.cut(), 1.2, [4, 4]); s.poly(clip(t.p), null, t.state === 'cut' ? LOOK.cut() : pal.ink, 1.5); }
  s.edge();
  const m = S.num === 'on' && marked(S, l); if (m) order(s, m);
}

export default example({
  id: 'cull',
  short: '버려지는 삼각형',
  title: '그리기 전에 버리는 삼각형',
  lead: `GPU는 카메라에 등을 돌린 삼각형과 화면 밖에 있는 삼각형을 칠하기 전에 버립니다.`,
  terms: ['posCS', 'SV_IsFrontFace', 'front', 'N'],
  pics: [['world', '밖에서 본 장면'], ['screen', '카메라 화면']],
  shapes: [['box', '상자', MESH.box], ['card', '판 한 장', MESH.card]],
  params: [['turn', '회전', -180, 180, 1, '°'], ['side', '옆으로 옮기기', -6, 6, .01]],
  checks: [['two', '양면으로 그리기'], ['num', '꼭짓점의 순서 보기']],
  passes: [{ vs, fs, on: () => false }],
  uniforms: () => ({}),
  mark(O, S, k) {
    if (k !== 'world') return screen(O, S);
    const see = [O.cam.pos[0], -O.cam.pos[1], O.cam.pos[2]], l = list(S).map(t => ({ ...t, far: Math.hypot(...[0, 1, 2].map(i => (t.w[0][i] + t.w[1][i] + t.w[2][i]) / 3 - see[i])) })).sort((a, b) => b.far - a.far);
    for (const t of l) O.poly(t.w, alpha(css(t.state === 'back' ? [.55, .58, .64] : t.state === 'out' ? [.3, .45, .9] : COLOR), on(t) ? .85 : .28), alpha(pal.ink, .6), 1);
    if (S.shape === 'card') { const W = thing(S)[0].W, o = W.slice(12, 15), n = scale(W.slice(0, 3), -1); O.arrow(o, add(o, n, 1.1), pal.a, 3, '앞면'); }
    eyeLines(O, 7);
  },
  view: { dist: 13, yaw: 152, pitch: 30 },
  ground: (S, k) => k === 'world' ? -.85 : null,
  hint: '끌면 왼쪽 장면을 보는 방향이 바뀝니다. 점선은 버려진 삼각형입니다',
  play: () => ({ ms: 7000, lin: true, at: (u, v) => ({ turn: ((v.turn + 360 * u + 180) % 360 + 360) % 360 - 180 }) }),
  state: { shape: 'box', turn: 35, side: 0, two: 'off', num: 'off' },
  story: [
    { h: '뒷면은 안 보임', t: `상자를 어디에서 봐도 절반 이상은 등을 돌리고 있습니다. 점선으로 그린 면이 그쪽입니다. 앞면이 항상 가리므로 칠해도 보이지 않습니다.`, to: { shape: 'box', turn: 35, side: 0, two: 'off', num: 'off', pic: 'screen' } },
    { h: '꼭짓점의 순서', t: `GPU는 꼭짓점의 순서로 앞면과 뒷면을 구분합니다. 화면에서 1, 2, 3이 시계 방향으로 돌면 앞면입니다. 판을 뒤집으면 도는 방향도 반대가 됩니다.`, to: { shape: 'card', turn: 20, side: 0, two: 'on', num: 'on', pic: 'screen' }, then: { turn: 160 } },
    { h: '뒷면 버리기', t: `등을 돌린 삼각형을 버리는 일을 컬링이라고 합니다. 상자는 삼각형 12개 가운데 절반 이상이 버려져서 칠할 일이 줄어듭니다.`, to: { shape: 'box', turn: 0, side: 0, two: 'off', num: 'off', pic: 'screen' }, then: { turn: 45 } },
    { h: '사라지는 판', t: `판 한 장에는 뒤를 막아 줄 면이 없습니다. 그래서 뒤로 돌리면 통째로 사라집니다. 나뭇잎이나 깃발은 양면으로 그리게 설정합니다.`, to: { shape: 'card', turn: 0, side: 0, two: 'off', num: 'off', pic: 'screen' }, then: { turn: 180 } },
    { h: '화면 밖 버리기', t: `화면을 완전히 벗어난 삼각형도 버립니다. {{posCS}}의 x나 y를 w와 비교하면 밖에 있는지 알 수 있습니다.`, to: { shape: 'box', turn: 35, side: 0, two: 'off', num: 'off', pic: 'screen' }, then: { side: 5.6 } },
    { h: '걸친 삼각형 자르기', t: `화면 끝에 걸친 삼각형은 안쪽만 남깁니다. 이렇게 자르는 일을 클리핑이라고 합니다. 점선으로 남은 바깥쪽은 칠하지 않습니다.`, to: { shape: 'box', turn: 35, side: 1.6, two: 'off', num: 'off', pic: 'screen' }, then: { side: 2.9 } },
  ],
  why: [
    ['엔진이 먼저 버리는 것', `언리얼 같은 엔진은 물체를 감싼 상자가 화면 밖이면 드로우콜을 보내지 않습니다. 물체를 통째로 버리는 이 일은 CPU나 컴퓨트 셰이더가 하고, 여기서 보는 것은 GPU가 삼각형마다 하는 일입니다.`],
    ['카메라에 너무 가까운 삼각형', `카메라에서 가장 가까운 거리와 먼 거리도 정해 둡니다. 가까운 쪽을 넘어온 삼각형은 거기서 잘려서, 벽에 붙으면 벽 안쪽이 보이기도 합니다.`],
    ['실제로 자르는 방법', `요즘 GPU는 화면 끝에 조금 걸친 삼각형을 새로 자르지 않고, 밖에 있는 칸만 칠하지 않는 방법을 씁니다. 화면에 나오는 결과는 같습니다.`],
  ],
  uses: [
    ['양면 머티리얼', '나뭇잎, 천, 머리카락처럼 두께가 없는 것에 씁니다.'],
    ['외곽선', '앞면을 버리고 뒷면만 남겨 물체의 바깥에 선을 만듭니다.'],
    ['하늘을 감싼 공', '카메라가 공 안에 있으므로 안쪽 면을 그리게 합니다.'],
  ],
  mistakes: [
    '모든 머티리얼을 양면으로 둡니다. 막힌 물체는 보이지 않는 안쪽까지 계산하게 됩니다.',
    '크기에 −1을 넣어 물체를 뒤집습니다. 꼭짓점이 도는 방향도 바뀌는데, 언리얼은 이때 버리는 쪽을 같이 바꿔 주지만 직접 만든 렌더러에서는 따로 처리해야 합니다.',
    '모델을 가져왔을 때 구멍이 보이면 면이 없다고 생각합니다. 꼭짓점의 순서가 반대라서 버려진 것일 수 있습니다.',
  ],
  missions: [
    { t: '판을 뒤로 돌려 사라지게 한 다음 양면으로 그려 되살리기', c: S => { if (S.shape === 'card' && S.two === 'off' && !list(S).some(on) && Math.abs(S.side) < 2) S.gone = 1; return !!S.gone && S.shape === 'card' && S.two === 'on' && list(S).some(t => t.back); } },
    { t: '상자의 삼각형이 하나도 남지 않게 옮기기', c: S => S.shape === 'box' && !list(S).some(on) },
    { t: '화면 끝에 걸친 삼각형을 두 개 넘게 만들기', c: S => count(S, 'cut') > 2 },
  ],
  now: S => ({ front: S.shape === 'card' ? (list(S)[0].back ? 'false (뒷면)' : 'true (앞면)') : '삼각형마다 다름' }),
  calc: S => { const l = list(S), k = Object.fromEntries(['in', 'cut', 'back', 'out'].map(x => [x, l.filter(t => t.state === x).length])), m = S.num === 'on' && marked(S, l);
    return `<div class="big">${l.length}개 가운데 ${k.in + k.cut}개 남음</div><div>등을 돌려서 버림 <b>${k.back}개</b></div><div>화면 밖이라서 버림 <b>${k.out}개</b></div><div>화면에 걸쳐서 자름 <b>${k.cut}개</b></div>${m ? `<div>1, 2, 3이 도는 방향 <b>${m.back ? '반시계 방향, 뒷면' : '시계 방향, 앞면'}</b></div>` : ''}`; },
});
