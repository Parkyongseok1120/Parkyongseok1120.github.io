// 맨 처음 예제. 메시, 셰이더, 머티리얼, 드로우콜이 무엇인지 한 물체로 보여 준다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal, alpha, dot3 } from '../../lab/engine.js';
import { add, scale } from '../../lab/math3.js';
import { example, chip } from '../example.js';
import { ball, box, world, point } from '../mesh.js';
import vs from '../code/draw.vert?raw';
import fs from '../code/draw.frag?raw';

const MESH = { few: ball(8, 6), some: ball(16, 10), many: ball(32, 18), box: box() }, at = (a, i) => a.slice(i * 3, i * 3 + 3);
/** 꼭짓점이 놓인 자리와 삼각형의 수. 공은 가로 a, 세로 b 로 나누면 자리가 a(b − 1) + 2, 삼각형이 2a(b − 1) 이다. */
const round = (a, b) => [a * (b - 1) + 2, 2 * a * (b - 1)], COUNT = { few: round(8, 6), some: round(16, 10), many: round(32, 18), box: [8, 12] };
const rgb = S => [S.red, S.green, S.blue];

export default example({
  id: 'draw',
  short: '셰이더가 하는 일',
  title: '셰이더가 하는 일',
  lead: `셰이더는 GPU에서 실행되는 짧은 프로그램입니다. 물체를 화면의 어디에 그릴지, 무슨 색으로 칠할지를 정합니다.`,
  terms: ['VSMain', 'PSMain', 'posOS', 'Size', 'BaseColor', 'UseLight'],
  pics: [['mesh', '메시'], ['out', '결과']],
  shapes: [['few', '적게', MESH.few], ['some', '보통', MESH.some], ['many', '많이', MESH.many], ['box', '상자', MESH.box]],
  params: [['size', '크기', .3, 1.3, .01], ['red', '빨강', 0, 1, .01], ['green', '초록', 0, 1, .01], ['blue', '파랑', 0, 1, .01]],
  checks: [['light', '빛 계산하기']],
  passes: [{ vs, fs, on: (S, k) => k === 'out' }],
  uniforms: S => ({ BaseColor: rgb(S), UseLight: S.light === 'on' ? 1 : 0, Size: S.size }),
  mark(O, S, k) {
    if (k !== 'mesh') return;
    const m = MESH[S.shape], W = world(S.yaw, 1), c = O.cam.pos, eye = [c[0], -c[1], c[2]], seen = new Set();
    for (let i = 0; i < m.idx.length; i += 3) {
      const t = [0, 1, 2].map(j => m.idx[i + j]), p = t.map(j => point(W, scale(at(m.pos, j), S.size))), n = t.reduce((s, j) => add(s, at(m.nor, j)), [0, 0, 0]);
      if (dot3(point(world(S.yaw, 1), n), add(eye, p[0], -1)) <= 0) continue; // 뒤를 보는 면은 그리지 않는다
      O.poly(p, null, alpha(pal.ink, .55), 1); p.forEach(q => seen.add(q));
    }
    if (m.idx.length < 1200) seen.forEach(p => O.dot(p, pal.a, S.shape === 'some' ? 3 : 4.5));
  },
  view: { dist: 4.6, yaw: -30, pitch: 18 },
  play: () => ({ ms: 6000, lin: true, at: (u, v) => ({ yaw: v.yaw + 360 * u }) }),
  state: { shape: 'few', size: 1, red: .95, green: .55, blue: .3, light: 'on' },
  story: [
    { h: '메시와 삼각형', t: `게임의 물체는 삼각형을 이어 붙인 껍데기입니다. 이 껍데기를 메시, 삼각형의 뾰족한 끝에 있는 점을 꼭짓점이라고 합니다. 위쪽 단추로 삼각형을 늘리면 공이 더 둥글어집니다.`, to: { shape: 'few', size: 1, light: 'on', pic: 'mesh' }, then: { shape: 'some' } },
    { h: '함수 두 개', t: `셰이더에는 함수가 두 개 있습니다. {{VSMain}}은 꼭짓점의 자리를 정하고, {{PSMain}}은 픽셀의 색을 정합니다. 앞의 것을 버텍스 셰이더, 뒤의 것을 픽셀 셰이더라고 합니다.`, to: { shape: 'some', size: 1, light: 'on', pic: 'out' } },
    { h: '자리 정하기', t: `버텍스 셰이더는 꼭짓점마다 한 번 실행됩니다. 위치에 {{Size}}를 곱하면 꼭짓점이 모두 옮겨 가서 물체가 커지거나 작아집니다. 원래 모델 파일은 바뀌지 않습니다.`, to: { shape: 'some', size: 1, light: 'on', pic: 'mesh' }, then: { size: .5 } },
    { h: '색 정하기', t: `픽셀 셰이더는 물체가 덮은 픽셀마다 한 번 실행됩니다. {{BaseColor}}만 칠하면 납작한 동그라미로 보입니다. 빛을 계산하면 밝고 어두운 곳이 생겨서 둥글게 보입니다.`, to: { shape: 'some', size: 1, light: 'off', pic: 'out' }, then: { light: 'on' } },
    { h: '머티리얼', t: `셰이더에 넣을 색과 숫자를 정해 둔 것이 머티리얼입니다. 요리로 치면 셰이더는 조리법이고 머티리얼은 재료입니다. 같은 셰이더에 다른 색을 넣으면 주황색 공도 되고 파란 공도 됩니다.`, to: { shape: 'some', size: 1, light: 'on', pic: 'out' }, then: { red: .25, green: .5, blue: .95 } },
    { h: '드로우콜', t: `CPU는 어떤 물체를 어떤 머티리얼로 그릴지 GPU에 알려 줍니다. 이 명령 한 번이 드로우콜입니다. 그다음 꼭짓점과 픽셀을 계산하는 일은 모두 GPU가 합니다.`, to: { shape: 'box', size: .8, light: 'on', pic: 'out' } },
  ],
  why: [
    ['삼각형을 쓰는 이유', `점 세 개는 항상 한 평면에 놓입니다. 어떤 모양이든 삼각형으로 나눌 수 있고 계산이 단순해서 GPU가 빠르게 처리합니다.`],
    ['CPU와 GPU의 차이', `CPU는 복잡한 일을 몇 개씩 빠르게 하고, GPU는 단순한 계산을 아주 많이 한꺼번에 합니다. 픽셀 수백만 개를 칠하는 일은 GPU에 맞습니다.`],
    ['한 프레임', `1초에 60번 그리는 게임은 약 16.7ms 안에 장면의 모든 드로우콜을 끝내야 합니다. 이렇게 한 번 그린 화면이 프레임입니다.`],
  ],
  uses: [
    ['멀리 있는 물체', '작게 보일 때는 삼각형이 적은 메시로 바꿔 꼭짓점 계산을 줄입니다.'],
    ['색만 다른 물체', '셰이더 하나에 머티리얼을 여러 개 만들어 색만 바꿉니다.'],
    ['느린 장면 찾기', '드로우콜, 꼭짓점, 픽셀 가운데 무엇이 많은지 나눠서 봅니다.'],
  ],
  mistakes: [
    '셰이더와 머티리얼을 같은 말로 씁니다. 셰이더는 함수이고, 머티리얼은 그 함수에 넣을 값을 정해 둔 것입니다.',
    '버텍스 셰이더에서 크기를 바꾸면 충돌 크기도 바뀐다고 생각합니다. 그림만 바뀌고 CPU에 있는 충돌은 그대로입니다.',
    '삼각형을 늘리면 픽셀 셰이더도 그만큼 많이 실행된다고 생각합니다. 픽셀 수는 물체가 화면을 얼마나 덮는지로 정해집니다.',
  ],
  missions: [
    { t: '삼각형을 많이로 바꿔 공의 가장자리가 둥글어지는지 보기', c: S => S.shape === 'many' },
    { t: '빛 계산을 끄고 상자의 면이 구분되는지 보기', c: S => S.shape === 'box' && S.light === 'off' },
    { t: '같은 셰이더로 초록 공 만들기', c: S => S.shape !== 'box' && S.green > .6 && S.red < .4 && S.blue < .4 },
  ],
  now: S => ({ Size: fmt(S.size, 2), BaseColor: `(${rgb(S).map(x => fmt(x, 2)).join(', ')})`, UseLight: S.light === 'on' ? '1' : '0' }),
  calc: S => { const [v, t] = COUNT[S.shape];
    return `<div>꼭짓점이 놓인 자리 <b>${v}곳</b></div><div>삼각형 <b>${t}개</b></div>${chip(rgb(S), `머티리얼의 색 (${rgb(S).map(x => fmt(x, 2)).join(', ')})`)}<div>이 물체를 그리는 드로우콜 <b>1번</b></div>`; },
});
