// 버텍스 셰이더에서 꼭짓점의 위치에 곱하고 더한다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal, alpha } from '../../lab/engine.js';
import { example } from '../example.js';
import { box, ball } from '../mesh.js';
import vs from '../code/vmove.vert?raw';
import fs from '../code/vmove.frag?raw';

const at = (S, q) => [q[0] * S.size, q[1] * S.size + S.my2, q[2] * S.size * S.squash + S.mz];
const CORNER = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x, y, z]))), POLE = [[1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const EDGE = CORNER.flatMap((a, i) => CORNER.slice(i + 1).filter(b => a.filter((x, k) => x !== b[k]).length === 1).map(b => [a, b]));

export default example({
  id: 'vmove',
  short: '꼭짓점 옮기기',
  title: '꼭짓점 옮기기',
  lead: `색에 하던 더하기와 곱하기를 꼭짓점의 위치에 합니다. 더하면 옮겨지고, 곱하면 커지거나 작아집니다.`,
  terms: ['VSMain', 'p', 'Size', 'Squash', 'Move', 'posOS', 'posCS'],
  pics: [['out', '점선은 원래 자리']],
  shapes: [['box', '상자', box()], ['ball', '공', ball()]],
  params: [['size', '전체 크기', .3, 1.4, .01, '배'], ['squash', '위아래 크기', .2, 1.8, .01, '배'], ['my2', '오른쪽으로', -1.2, 1.2, .01], ['mz', '위로', -1, 1.2, .01]],
  passes: [{ vs, fs }],
  uniforms: S => ({ BaseColor: [.95, .6, .28], Size: S.size, Squash: S.squash, Move: [0, S.my2, S.mz] }),
  mark(O, S) {
    const pts = S.shape === 'box' ? CORNER : POLE;
    if (S.shape === 'box') EDGE.forEach(([a, b]) => O.line(a, b, alpha(pal.ink, .4), 1.2, [4, 5]));
    pts.forEach(q => { const p = at(S, q), far = Math.hypot(...p.map((x, i) => x - q[i])) > .05; if (far) O.line(q, p, alpha(pal.a, .8), 2); O.dot(p, pal.a, 5); });
    O.dot([0, 0, 0], pal.b, 5); O.text([0, 0, 0], '0', pal.b);
  },
  view: { dist: 6.6, yaw: 148, pitch: 18 },
  play: () => ({ ms: 2400, lin: true, at: (u, v) => { const j = Math.abs(Math.sin(u * 6.283)), b = 1 - j; return { mz: v.mz + j * .9, squash: v.squash * (1 - .35 * b * b * b * b + .12 * j) }; } }),
  state: { size: 1, squash: 1, my2: 0, mz: 0, around: -170, up: 45 },
  story: [
    { h: '더하면 옮겨진다', t: `꼭짓점의 위치에 {{Move}}를 더합니다. 모든 꼭짓점이 같은 만큼 옮겨 가므로 모양은 그대로이고 자리만 바뀝니다.`, to: { shape: 'box', size: 1, squash: 1, my2: 0, mz: 0 }, then: { my2: 1, mz: .5 } },
    { h: '곱하면 커진다', t: `위치에 {{Size}}를 곱합니다. 0.5를 곱하면 모든 꼭짓점이 중심 쪽으로 절반만큼 다가옵니다. 중심의 위치는 0이라서 무엇을 곱해도 움직이지 않습니다.`, to: { shape: 'box', size: 1, squash: 1, my2: 0, mz: 0 }, then: { size: .5 } },
    { h: '한 축에만 곱하기', t: `위아래 값인 p.z에만 {{Squash}}를 곱하면 납작해지거나 길쭉해집니다. [재생]을 누르면 바닥에 닿을 때 눌리고 뛰어오를 때 늘어납니다.`, to: { shape: 'ball', size: .8, squash: 1, my2: 0, mz: 0 }, then: { squash: .5 } },
    { h: '원래 메시는 그대로', t: `옮긴 자리는 이번 프레임을 그릴 때만 씁니다. 메시 파일의 숫자는 바뀌지 않습니다. 그래서 다음 프레임에는 원래 위치에서 다시 계산합니다.`, to: { shape: 'box', size: .7, squash: 1, my2: .8, mz: .3 } },
  ],
  why: [
    ['곱하고 나서 더하는 이유', `먼저 더하면 옮긴 거리에도 크기가 곱해집니다. 오른쪽으로 1 옮기고 0.5를 곱하면 0.5만 옮긴 결과가 됩니다.`],
    ['발밑을 기준으로 줄이려면', `중심이 물체 한가운데에 있으면 위아래가 함께 줄어들어 바닥에서 뜹니다. 발밑이 0이 되게 메시를 만들거나, 높이를 뺀 다음 곱하고 다시 더합니다.`],
    ['World 행렬도 같은 계산', `물체를 옮기고, 돌리고, 키우는 값을 행렬 하나에 모아 둔 것이 World입니다. 물체 전체를 옮길 때는 World를 쓰고, 꼭짓점마다 다르게 옮길 때 버텍스 셰이더에 코드를 적습니다.`],
  ],
  uses: [
    ['튀어 오르는 공', '닿을 때 납작하게, 뛸 때 길쭉하게 만들어 탄력을 보여 줍니다.'],
    ['아이템 떠다니기', '위로 옮기는 양에 시간의 sin을 넣습니다.'],
    ['나타나는 연출', '크기를 0에서 1로 올립니다.'],
  ],
  mistakes: [
    '위치에 0을 곱합니다. 모든 꼭짓점이 한 점에 모여서 보이지 않습니다.',
    '크기를 음수로 넣습니다. 안팎이 뒤집혀서 뒷면을 그리지 않으면 사라져 보입니다.',
    '충돌도 같이 옮겨진다고 생각합니다. CPU는 버텍스 셰이더의 결과를 모릅니다.',
  ],
  missions: [
    { t: '전체 크기를 0.4배 아래로 줄이기', c: S => S.size < .4 },
    { t: '위아래 크기를 0.3배 아래로 내려 납작하게 만들기', c: S => S.squash < .3 },
    { t: '크기를 절반으로 줄인 상자를 원래 상자의 바닥에 내려놓기', c: S => S.shape === 'box' && Math.abs(S.size - .5) < .03 && Math.abs(S.mz - S.size * S.squash + 1) < .04 },
  ],
  now: S => ({ Size: fmt(S.size, 2), Squash: fmt(S.squash, 2), Move: `(0, ${fmt(S.my2, 2)}, ${fmt(S.mz, 2)})` }),
  calc: S => { const p = at(S, [1, 1, 1]); return `<div>꼭짓점 (1, 1, 1)이 가는 곳</div><div>p.x = 1 × ${fmt(S.size, 2)} = <b>${fmt(p[0], 2)}</b></div><div>p.y = 1 × ${fmt(S.size, 2)} + ${fmt(S.my2, 2)} = <b>${fmt(p[1], 2)}</b></div><div>p.z = 1 × ${fmt(S.size, 2)} × ${fmt(S.squash, 2)} + ${fmt(S.mz, 2)} = <b>${fmt(p[2], 2)}</b></div>`; },
});
