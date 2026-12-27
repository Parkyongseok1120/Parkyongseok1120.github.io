// 파이프라인 예제. 상자 두 개가 드로우콜에서 화면까지 가는 순서를 한 단계씩 본다. 오른쪽 그림은 ../raster.js 가 실제로 계산한 결과이다.
import { pal, alpha, pick } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { box, world, normalMatrix } from '../mesh.js';
import { project, raster, sheet, eyeLines, clip, css } from '../raster.js';
import vs from '../code/common.vert?raw';
import fs from '../code/diffuse.frag?raw';

const BOX = box(), ORANGE = [.96, .56, .24], BLUE = [.3, .56, .98], NAME = ['주황 상자', '파란 상자'], ROOM = .24;
const place = (yaw, size, at) => world(yaw, 1).map((x, i) => i < 12 ? x * size : at[i - 12] ?? x);
const things = S => [{ mesh: BOX, W: place(S.turn, .8, [0, S.side, 0]), color: ORANGE }, { mesh: BOX, W: place(20, .8, [2.4, 1.3, .1]), color: BLUE }];
/** 단계마다 [이름, 하는 곳, 코드를 쓰는지] */
const STAGE = [['드로우콜', 'CPU', ''], ['버텍스 셰이더', 'GPU', 'VSMain에 적습니다'], ['삼각형 버리기', 'GPU', '없습니다'], ['래스터라이저', 'GPU', '없습니다'], ['픽셀 셰이더', 'GPU', 'PSMain에 적습니다'], ['깊이 검사', 'GPU', '없습니다'], ['화면', 'GPU', '없습니다']];
const N = 48, M = 27, both = t => t.state === 'in' || t.state === 'cut';
const run = (S, w = N, h = M, test = true) => { const th = things(S), tris = project(th); return { th, tris, r: raster(tris, th, w, h, { test }) }; };
const lamp = [-.55, -.45, .7].map(x => x / Math.hypot(.55, .45, .7));

function screen(O, S) {
  const s = sheet(O, ROOM), st = +S.stage, { tris, r } = run(S, ...st === 6 ? [160, 90] : [N, M], st > 4), c = O.c;
  c.fillStyle = alpha(pal.ink, .05); c.fillRect(s.x, s.y, s.w, s.h);
  if (st === 0) {
    const size = Math.max(11, Math.min(15, s.w / 26)), gap = size * 1.9;
    [['1번 명령', 0], ['2번 명령', 1]].forEach(([t, k], i) => { const y = s.y + s.h * (.18 + i * .42), x = s.x + s.w * .1; c.fillStyle = css([ORANGE, BLUE][k]); c.fillRect(x, y, size, size); s.text(x + size * 1.6, y + size * .9, `${t}: ${NAME[k]}를 그리기`, pal.ink, size); s.text(x + size * 1.6, y + size * .9 + gap, '꼭짓점 24개, 삼각형 12개', pal.ink, size); });
  }
  if (st === 1) for (const t of tris) t.p.forEach(p => s.dot(p, css([ORANGE, BLUE][t.thing]), 4));
  if (st === 2) {
    for (const t of tris) if (!both(t)) s.poly(t.p, null, alpha(pal.ink, .4), 1, [4, 4]);
    for (const t of tris) if (t.state === 'cut') s.poly(t.p, null, alpha(pal.ink, .4), 1, [4, 4]);
    for (const t of tris) if (both(t)) s.poly(clip(t.p), alpha(css([ORANGE, BLUE][t.thing]), .45), css([ORANGE, BLUE][t.thing]), 2);
  }
  if (st === 3) { const g = alpha(pal.ink, .42); s.cells(N, M, k => r.color[k] && g); for (const t of tris) if (both(t)) s.poly(clip(t.p), null, pal.ink, 1.5); }
  if (st > 3) s.cells(r.w, r.h, k => r.color[k] && css(r.color[k]));
  if (st > 1 && st < 6) s.grid(N, M);
  s.edge();
}

export default example({
  id: 'pipe',
  short: '전체 순서',
  title: '물체 하나가 화면에 나오기까지',
  lead: `GPU는 물체를 그릴 때 항상 같은 순서를 지킵니다. 이 순서를 렌더링 파이프라인이라고 합니다.`,
  terms: ['World', 'VSMain', 'posCS', 'PSMain', 'BaseColor', 'SV_Target'],
  pics: [['world', '밖에서 본 장면'], ['screen', '카메라 화면']],
  shapes: [['box', '상자', BOX]],
  choices: [['stage', '볼 단계', STAGE.map(([t], i) => [String(i), `${i + 1}. ${t}`])]],
  params: [['side', '주황 상자를 옆으로 옮기기', -5, 3, .01], ['turn', '주황 상자 회전', -180, 180, 1, '°']],
  passes: [0, 1].map(k => ({ vs, fs, on: (S, p) => p === 'world', u: S => { const t = things(S)[k]; return { World: t.W, NormalMatrix: normalMatrix(t.W), BaseColor: t.color, LightDir: lamp, Ambient: .3, UseLight: 1 }; } })),
  uniforms: () => ({}),
  mark(O, S, k) { k === 'world' ? eyeLines(O, 8) : screen(O, S); },
  view: { dist: 13, yaw: 152, pitch: 30 },
  ground: (S, k) => k === 'world' ? -.8 : null,
  hint: '끌면 왼쪽 장면을 보는 방향이 바뀝니다. 오른쪽은 카메라가 찍은 화면입니다',
  play: () => ({ ms: 10500, lin: true, at: u => ({ stage: String(Math.min(6, Math.floor(u * 7))) }) }),
  state: { stage: '0', side: -.6, turn: 30 },
  predict: {
    q: '뒤에 있는 파란 상자를 나중에 그리면, 파란 상자가 주황 상자를 덮을까요?', o: ['덮는다', '덮지 않는다'], a: 1,
    why: '마지막에 깊이를 비교해서 더 가까운 것만 남깁니다. 그래서 나중에 그려도 뒤에 있으면 가려집니다.',
    to: { stage: '2', side: -.6, turn: 30, pic: 'screen' },
  },
  story: [
    { h: '그리라는 명령', t: `CPU가 GPU에 어떤 메시를 어떤 머티리얼로 그릴지 알려 줍니다. 이 명령이 드로우콜입니다. 여기서는 상자가 두 개라서 명령도 두 번 보냅니다.`, to: { stage: '0', side: -.6, turn: 30, pic: 'screen' } },
    { h: '꼭짓점 옮기기', t: `{{VSMain}}이 꼭짓점마다 실행되어 화면의 어디에 놓일지 구합니다. 아직은 점만 있고 면은 없습니다. 상자를 옮기면 점이 화면에서도 같이 움직입니다.`, to: { stage: '1', side: -.6, turn: 30, pic: 'screen' }, then: { side: .4 } },
    { h: '안 보일 삼각형 버리기', t: `점 세 개씩 이어 삼각형을 만들고, 보이지 않을 것은 여기서 버립니다. 점선으로 그린 것은 카메라에 등을 돌렸거나 화면 밖에 있어서 버려진 삼각형입니다.`, to: { stage: '2', side: -.6, turn: 30, pic: 'screen' }, then: { side: -3 } },
    { h: '덮는 칸 찾기', t: `래스터라이저가 삼각형이 덮는 칸을 찾습니다. 아직 색은 없고, 어느 칸을 칠해야 하는지만 정해집니다.`, to: { stage: '3', side: -.6, turn: 30, pic: 'screen' } },
    { h: '칸마다 색 정하기', t: `{{PSMain}}이 찾은 칸마다 실행되어 색을 구합니다. 그런데 뒤에 있는 파란 상자가 앞의 주황 상자를 덮었습니다. 색만 칠하면 나중에 그린 것이 위로 올라오기 때문입니다.`, to: { stage: '4', side: .3, turn: 30, pic: 'screen' } },
    { h: '가까운 것만 남기기', t: `칸마다 카메라까지의 거리를 비교해서 가까운 색만 남깁니다. 이 비교를 깊이 검사라고 합니다. 이제 주황 상자가 앞에 보입니다.`, to: { stage: '5', side: .3, turn: 30, pic: 'screen' } },
    { h: '화면에 적기', t: `남은 색이 화면에 쓸 그림에 적힙니다. 이 그림을 렌더 타깃이라고 합니다. 실제 화면은 칸이 훨씬 작아서 계단이 거의 보이지 않습니다.`, to: { stage: '6', side: .3, turn: 30, pic: 'screen' }, then: { turn: 75 } },
  ],
  why: [
    ['코드를 쓰는 단계', `일곱 단계 가운데 HLSL로 코드를 쓰는 곳은 버텍스 셰이더와 픽셀 셰이더입니다. 나머지는 GPU가 정해진 방법으로 하고, 뒷면을 버릴지나 깊이를 비교할지 같은 설정만 고릅니다.`],
    ['깊이 검사가 앞에서 일어나는 경우', `실제 GPU는 픽셀 셰이더를 실행하기 전에 깊이를 먼저 비교할 때가 많습니다. 어차피 가려질 칸의 색을 구하지 않아도 되기 때문입니다. 결과로 나오는 그림은 같습니다.`],
    ['같은 순서를 지키는 이유', `단계가 나뉘어 있으면 앞의 삼각형이 색을 구하는 동안 뒤의 꼭짓점을 옮길 수 있습니다. 공장에서 물건이 줄지어 지나가는 것과 비슷해서 파이프라인이라고 부릅니다.`],
    ['여기에 없는 단계', `테셀레이션, 지오메트리 셰이더, 메시 셰이더처럼 필요할 때만 켜는 단계도 있습니다. 반투명한 색을 뒤의 색과 섞는 블렌딩은 화면에 적을 때 일어납니다.`],
  ],
  uses: [
    ['느린 곳 찾기', '드로우콜이 많은지, 꼭짓점이 많은지, 픽셀이 많은지 단계마다 나누어 봅니다.'],
    ['안 보이는 원인 찾기', '물체가 사라졌을 때 화면 밖인지, 뒷면인지, 가려졌는지 순서대로 확인합니다.'],
    ['효과를 넣을 곳 정하기', '모양을 바꾸면 버텍스 셰이더, 색을 바꾸면 픽셀 셰이더에 넣습니다.'],
  ],
  mistakes: [
    '픽셀 셰이더에서 물체를 옮기려고 합니다. 이때는 이미 어느 칸을 칠할지 정해져 있습니다.',
    '드로우콜 하나가 삼각형 하나라고 생각합니다. 명령 한 번에 메시의 삼각형 전체를 그립니다.',
    '버려진 삼각형은 비용이 없다고 생각합니다. 꼭짓점을 옮기는 일은 버리기 전에 이미 끝났습니다.',
  ],
  missions: [
    { t: '3단계에서 주황 상자를 화면 밖으로 완전히 내보내기', c: S => S.stage === '2' && project(things(S)).filter(t => t.thing === 0).every(t => t.state === 'out' || t.state === 'back') },
    { t: '5단계와 6단계를 번갈아 보며 겹친 곳의 색 비교하기', c: S => { if (S.stage === '4') S.saw4 = 1; if (S.stage === '5') S.saw5 = 1; return !!(S.saw4 && S.saw5); } },
    { t: '주황 상자의 삼각형이 4개만 남는 각도 찾기', c: S => +S.stage >= 2 && project(things(S)).filter(t => t.thing === 0 && both(t)).length === 4 },
  ],
  now: S => ({ World: `주황 상자는 Y로 ${S.side.toFixed(2)}, 회전 ${Math.round(S.turn)}°`, BaseColor: '드로우콜마다 다름' }),
  calc: S => {
    const st = +S.stage, { tris, r } = run(S), left = tris.filter(both).length, all = run(S, N, M, false).r, row = (k, t, v) => `<div${st === k ? ' style="font-weight:700"' : ''}>${t} <b>${v}</b></div>`;
    return `<div class="big">${st + 1}. ${STAGE[st][0]}</div><div>일하는 곳 ${STAGE[st][1]}</div>${st ? `<div>우리가 쓰는 코드 ${STAGE[st][2]}</div>` : ''}
      ${row(0, '드로우콜', '2번')}${st > 0 ? row(1, '옮긴 꼭짓점', `${24 * 2}개`) : ''}${st > 1 ? row(2, '남은 삼각형', `${tris.length}개 가운데 ${left}개`) : ''}${st > 2 ? row(3, '덮은 칸', `${all.cover}칸`) : ''}${st > 3 ? row(4, '구한 색', `${all.ran}개`) : ''}${st > 4 ? row(5, '화면에 남은 칸', `${r.color.filter(Boolean).length}칸`) : ''}${chip(ORANGE, NAME[0])}${chip(BLUE, NAME[1])}<div>화면을 ${N} × ${M}칸으로 나누어 센 수입니다.</div>`;
  },
  quiz: [
    () => ({ q: '물체가 화면에 나오는 순서로 맞는 것은?', o: ['드로우콜, 버텍스 셰이더, 래스터라이저, 픽셀 셰이더', '버텍스 셰이더, 드로우콜, 픽셀 셰이더, 래스터라이저', '드로우콜, 픽셀 셰이더, 래스터라이저, 버텍스 셰이더', '래스터라이저, 버텍스 셰이더, 드로우콜, 픽셀 셰이더'], a: 0, why: '명령을 받고, 꼭짓점의 자리를 정하고, 덮는 칸을 찾은 다음 색을 구합니다.' }),
    () => ({ q: '우리가 HLSL 코드를 쓰는 단계끼리 묶은 것은?', o: ['버텍스 셰이더와 픽셀 셰이더', '래스터라이저와 깊이 검사', '버텍스 셰이더와 래스터라이저', '드로우콜과 깊이 검사'], a: 0, why: '나머지 단계는 설정만 고르고 계산은 GPU가 정해진 방법으로 합니다.' }),
    () => ({ q: '드로우콜은 누가 누구에게 보내는 명령일까요?', o: ['CPU가 GPU에', 'GPU가 CPU에', '버텍스 셰이더가 픽셀 셰이더에', '모니터가 GPU에'], a: 0, why: 'CPU가 무엇을 어떻게 그릴지 정해서 GPU에 보냅니다.' }),
    () => ({ q: '물체의 모양이 바람에 흔들리게 하려면 어느 단계에 코드를 써야 할까요?', o: ['버텍스 셰이더', '래스터라이저', '픽셀 셰이더', '깊이 검사'], a: 0, why: '모양은 꼭짓점의 자리로 정해집니다. 픽셀 셰이더에서는 칠할 칸을 옮길 수 없습니다.' }),
    () => ({ q: '파란 상자를 나중에 그렸는데도 주황 상자 뒤에 보이는 이유는?', o: ['칸마다 거리를 비교해 가까운 색만 남겨서', '먼저 그린 것이 항상 위에 남아서', 'CPU가 파란 상자를 지워서', '파란 상자의 색이 더 어두워서'], a: 0, why: '깊이 검사를 거치므로 그린 순서와 상관없이 가까운 것이 남습니다.' }),
    () => { const n = pick([3, 5, 8, 20]); return { q: `꼭짓점 24개짜리 상자를 드로우콜 ${n}번으로 ${n}개 그렸습니다. 버텍스 셰이더는 모두 몇 번 실행될까요?`, n: n * 24, tol: .5, why: `상자마다 24번이므로 24 × ${n} = ${n * 24}번` }; },
    () => { const [a, b] = pick([[300, 120], [500, 200], [240, 60]]); return { q: `두 물체가 각각 ${a}칸을 덮고, 그 가운데 ${b}칸이 겹칩니다. 화면에 색이 남는 칸은 모두 몇 칸일까요?`, n: 2 * a - b, tol: .5, why: `겹친 칸에는 색이 하나만 남습니다. ${a} + ${a} − ${b} = ${2 * a - b}` }; },
  ],
});
