// 파이프라인 예제. 칸마다 거리를 적어 두고 비교하는 깊이 검사를 본다. 두 그림 모두 ../raster.js 가 계산한 결과이다.
import { fmt, pal, pick } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { box, board, world } from '../mesh.js';
import { project, raster, sheet, cellAt, css } from '../raster.js';
import vs from '../code/common.vert?raw';
import fs from '../code/diffuse.frag?raw';

const N = 64, M = 36, BOX = box(), NEAR = 2.5, FAR = 8.5;
const card = (m => ({ ...m, pos: m.pos.map((x, i) => i % 3 === 1 ? -x : x), nor: m.nor.map(x => -x) }))(board()); // 카메라 쪽(-X)을 보는 판
const place = (yaw, size, at) => world(yaw, 1).map((x, i) => i < 12 ? x * size : at[i - 12] ?? x);
const KIND = { orange: ['주황 상자', [.96, .56, .24]], blue: ['파란 상자', [.3, .56, .98]], plate: ['초록 판', [.36, .8, .5]], decal: ['흰 스티커', [.95, .95, .92]] };
const TURN = 32, SIZE = .85, c = Math.cos(TURN * Math.PI / 180), s = Math.sin(TURN * Math.PI / 180);

/** 그릴 물체를 정한 순서로 세운다. 판은 상자를 뚫고 지나가고, 스티커는 상자의 앞면에서 gap 만큼 떨어져 있다. */
function things(S) {
  const at = [0, -.55, 0], d = SIZE + S.gap, l = [['orange', BOX, place(TURN, SIZE, at), 0], ['blue', BOX, place(-15, SIZE, [S.away, .75, .1]), S.away]];
  if (S.plate === 'on') l.push(['plate', card, place(-38, 1.15, [0, -.55, .1]), .01]);
  if (S.decal === 'on') l.push(['decal', card, place(TURN, .5, [at[0] - c * d, at[1] - s * d, 0]), -.9]);
  l.sort((a, b) => S.order === 'near' ? a[3] - b[3] : b[3] - a[3]);
  return l.map(([k, mesh, W]) => ({ k, mesh, W, color: KIND[k][1] }));
}
const cell = S => Math.min(M - 1, Math.floor(S.cy * M)) * N + Math.min(N - 1, Math.floor(S.cx * N));
/** done 이 1.5 이면 첫 물체를 다 그리고 둘째 물체는 삼각형의 절반까지 그린 것이다. */
function run(S) {
  const th = things(S), full = S.done * th.length, tris = project(th, true).filter((t, i, all) => { const mine = all.filter(q => q.thing === t.thing), k = mine.indexOf(t); return t.thing + (k + .5) / mine.length < full; });
  tris.forEach(t => { if (t.back && !['plate', 'decal'].includes(th[t.thing].k)) t.state = 'back'; });
  return { th, r: raster(tris, th, N, M, { test: S.test === 'on', steps: S.steps === 'few' ? 9 : 0, watch: cell(S) }) };
}
let last, key = ''; // 두 그림과 계산 과정이 같은 결과를 쓴다
const now = S => { const k = JSON.stringify([S.done, S.order, S.test, S.plate, S.decal, S.gap, S.away, S.steps, S.cx, S.cy]); if (k !== key) { last = run(S); key = k; } return last; };
const gray = z => { const k = 1 - Math.min(1, Math.max(0, (z - NEAR) / (FAR - NEAR))); return css([k, k, k]); };
const far = x => x === Infinity ? '비어 있음' : fmt(x, 3);

export default example({
  id: 'zbuffer',
  short: '깊이 검사',
  title: '앞에 있는 것만 남기기',
  lead: `칸마다 카메라까지의 거리를 적어 두고, 새로 그릴 것이 더 가까울 때만 색을 바꿉니다.`,
  terms: ['depth', 'posCS', 'Near', 'Far', 'shade'],
  pics: [['color', '색'], ['depth', '깊이']],
  shapes: [['box', '상자', BOX]],
  choices: [['order', '그리는 순서', [['near', '가까운 것부터'], ['far', '먼 것부터']]], ['steps', '깊이를 적는 단위', [['many', '촘촘하게'], ['few', '성기게']]]],
  params: [['done', '그린 정도', 0, 1, .01], ['away', '파란 상자의 거리', -1.5, 3, .01], ['gap', '스티커와 상자의 틈', 0, .3, .005], ['cx', '고른 칸의 가로', 0, 1, .01], ['cy', '고른 칸의 세로', 0, 1, .01]],
  checks: [['test', '깊이 검사하기'], ['plate', '판 꽂기'], ['decal', '스티커 붙이기']],
  passes: [{ vs, fs, on: () => false }],
  uniforms: () => ({}),
  mark(O, S, k) {
    const { r } = now(S), g = sheet(O);
    O.c.fillStyle = k === 'depth' ? '#000' : 'rgb(24,28,40)'; O.c.fillRect(g.x, g.y, g.w, g.h);
    g.cells(N, M, k === 'depth' ? i => r.z[i] < Infinity && gray(r.z[i]) : i => r.color[i] && css(r.color[i]));
    g.edge(); g.pick(N, M, cell(S));
    const low = g.y + g.h, room = Math.floor((O.h - low - 8) / 22), { th } = now(S); // 고른 칸에서 있었던 비교를 그림 아래에도 적는다
    if (k === 'color' && r.log.length <= room) r.log.forEach((q, i) => g.text(g.x + 4, low + 24 + i * 22, `${KIND[th[q.thing].k][0]} ${fmt(q.d, 2)}, 적힌 거리 ${q.old === Infinity ? '없음' : fmt(q.old, 2)}: ${q.keep ? '바꿈' : '버림'}`));
  },
  tap(S, O, x, y) { const p = cellAt(O, x, y, N, M); if (!p) return false; S.cx = +((p[0] + .5) / N).toFixed(3); S.cy = +((p[1] + .5) / M).toFixed(3); },
  view: { dist: 6, yaw: 0, pitch: 0 }, ground: null,
  hint: '그림을 누르면 그 칸에서 일어난 비교가 나옵니다',
  play: () => ({ ms: 5000, lin: true, at: u => ({ done: u }) }),
  state: { order: 'near', steps: 'many', done: 1, away: 1.6, gap: .12, cx: .51, cy: .56, test: 'on', plate: 'off', decal: 'off' },
  story: [
    { h: '거리를 적는 그림', t: `색을 적는 그림 옆에 거리를 적는 그림이 하나 더 있습니다. 이것을 깊이 버퍼라고 합니다. 여기서는 가까울수록 밝게, 아직 아무것도 없는 칸은 검게 칠했습니다.`, to: { order: 'near', steps: 'many', done: 1, away: 1.6, test: 'on', plate: 'off', decal: 'off', cx: .51, cy: .56, pic: 'depth' } },
    { h: '가까울 때만 적기', t: `새로 그릴 픽셀의 거리와 적혀 있는 거리를 비교합니다. 새 것이 더 가까우면 색과 거리를 모두 바꾸고, 멀면 버립니다. 고른 칸에서 어떤 비교가 있었는지 그림 아래에 나옵니다.`, to: { order: 'far', steps: 'many', done: 0, away: 1.6, test: 'on', plate: 'off', decal: 'off', cx: .51, cy: .56, pic: 'color' }, then: { done: 1 } },
    { h: '비교하지 않으면', t: `검사를 끄면 나중에 그린 것이 위에 남습니다. 가까운 것부터 그렸으므로 뒤의 파란 상자가 앞의 주황 상자를 덮습니다.`, to: { order: 'near', done: 1, away: 1.6, test: 'on', plate: 'off', decal: 'off', steps: 'many', pic: 'color' }, then: { test: 'off' } },
    { h: '서로 뚫고 지나가도', t: `초록 판은 상자를 뚫고 지나갑니다. 어느 쪽을 먼저 그려도 맞출 수 없지만, 칸마다 비교하면 앞에 나온 부분만 정확히 보입니다.`, to: { order: 'near', done: 1, away: 1.6, test: 'on', plate: 'on', decal: 'off', steps: 'many', pic: 'color' }, then: { order: 'far' } },
    { h: '앞에서부터 그리는 이유', t: `결과가 같아도 비용은 다릅니다. 가까운 것부터 그리면 뒤의 픽셀이 바로 탈락해서 색을 구하지 않아도 됩니다. 순서를 바꾸면서 픽셀 셰이더가 실행된 횟수를 비교해 보세요.`, to: { order: 'far', done: 1, away: .9, test: 'on', plate: 'off', decal: 'off', steps: 'many', pic: 'color' }, then: { order: 'near' } },
    { h: '겹친 면이 지직거림', t: `두 면이 거의 같은 자리에 있으면 적힌 거리도 같아집니다. 그러면 칸마다 이기는 쪽이 달라져서 줄무늬가 생기고, 이것을 Z 파이팅이라고 합니다. 두 면 사이를 조금 띄우면 사라집니다.`, to: { order: 'far', done: 1, away: 1.6, test: 'on', plate: 'off', decal: 'on', gap: .02, steps: 'few', pic: 'color' }, then: { gap: .2 } },
  ],
  why: [
    ['실제로 적는 숫자', `깊이 버퍼에는 미터로 잰 거리가 아니라 투영 행렬을 거친 0에서 1 사이의 숫자가 들어갑니다. 여기서는 읽기 쉽게 카메라에서 앞쪽으로 잰 거리를 적었습니다.`],
    ['언리얼은 반대로 적음', `언리얼은 가까운 쪽을 1, 먼 쪽을 0으로 적습니다. 이것을 Reversed Z라고 하고, 먼 곳에서도 거리를 더 촘촘하게 구분할 수 있습니다. 그래서 값이 더 클 때 가까운 것으로 봅니다.`],
    ['반투명은 적지 않음', `유리가 깊이를 적으면 그 뒤에 그릴 다른 유리가 사라집니다. 그래서 반투명은 비교만 하고 적지 않습니다. 순서는 엔진이 뒤에서부터 맞춥니다.`],
    ['깊이만 먼저 그리기', `색 없이 깊이만 먼저 한 번 그려 두면, 그다음 색을 구할 때 가려질 픽셀을 모두 건너뜁니다. 물체가 많이 겹치는 장면에서 도움이 됩니다.`],
  ],
  uses: [
    ['가려진 물체', '벽 뒤에 있는 캐릭터를 자동으로 가립니다.'],
    ['안개와 초점', '적어 둔 거리를 다시 읽어 멀리 있는 픽셀을 흐리게 합니다.'],
    ['벽 뒤의 실루엣', '비교에서 진 픽셀만 다른 색으로 칠해 아군의 자리를 보여 줍니다.'],
  ],
  mistakes: [
    '바닥에 그림을 바닥과 똑같은 높이로 놓습니다. 조금 띄우거나 데칼을 씁니다.',
    '카메라의 가장 가까운 거리를 너무 작게 잡습니다. 먼 곳을 구분할 숫자가 모자라서 멀리 있는 면이 지직거립니다.',
    '픽셀 셰이더에서 깊이를 바꾸거나 픽셀을 버립니다. GPU가 미리 비교해 두지 못해서 느려질 수 있습니다.',
  ],
  missions: [
    { t: '파란 상자를 주황 상자보다 앞으로 옮기기', c: S => S.away < -.6 && S.test === 'on' },
    { t: '물체 세 개가 지나간 칸을 골라 비교 세 번 보기', c: S => S.done === 1 && now(S).r.log.length > 2 },
    { t: '깊이를 성기게 적고 스티커에 줄무늬 만들기', c: S => { if (S.decal !== 'on' || S.steps !== 'few' || S.test !== 'on' || S.done < 1) return false; const a = share(S); return a > .1 && a < .9; } },
  ],
  now: S => { const { r } = now(S), z = r.z[cell(S)]; return { depth: far(z), Near: fmt(NEAR, 1), Far: fmt(FAR, 1), shade: z < Infinity ? fmt((z - NEAR) / (FAR - NEAR), 2) : '비어 있음' }; },
  calc: S => { const { th, r } = now(S), n = cell(S);
    const log = r.log.map(q => `<div>${KIND[th[q.thing].k][0]} <b>${fmt(q.d, 3)}</b>, 적힌 거리 ${far(q.old)}: ${S.test === 'on' ? (q.keep ? '더 가까워서 바꿈' : q.d === q.old ? '같아서 버림' : '멀어서 버림') : '비교하지 않고 바꿈'}</div>`).join('');
    return `<div>고른 칸 (${n % N}, ${Math.floor(n / N)})</div>${log || '<div>아직 아무것도 그려지지 않았습니다.</div>'}${r.color[n] ? chip(r.color[n], `남은 색, 거리 ${far(r.z[n])}`) : ''}<div>삼각형이 덮은 칸 ${r.cover}칸</div><div>픽셀 셰이더 실행 <b>${r.ran}번</b></div>`; },
  quiz: [
    () => ({ q: '깊이 버퍼의 한 칸에는 무엇이 적혀 있을까요?', o: ['그 칸에 남은 표면까지의 거리', '그 칸을 칠한 물체의 이름', '그 칸을 몇 번 칠했는지', '그 칸의 밝기'], a: 0, why: '가장 가까운 표면까지의 거리만 적어 둡니다. 다음에 그릴 것과 비교할 때 씁니다.' }),
    () => ({ q: '불투명한 물체를 가까운 것부터 그리면 좋은 점은?', o: ['가려질 픽셀의 색을 구하지 않아도 된다', '그림이 더 선명해진다', '깊이 버퍼가 필요 없어진다', '드로우콜이 줄어든다'], a: 0, why: '뒤의 픽셀이 비교에서 바로 탈락합니다. 그림의 결과는 순서와 상관없이 같습니다.' }),
    () => ({ q: '바닥에 붙인 표지판이 카메라를 움직일 때마다 지직거립니다. 무엇이 문제일까요?', o: ['바닥과 표지판의 깊이가 거의 같다', '표지판의 텍스처가 너무 크다', '드로우콜이 너무 많다', '표지판이 화면 밖에 있다'], a: 0, why: 'Z 파이팅입니다. 두 면을 조금 띄우거나 데칼로 바꿉니다.' }),
    () => ({ q: '판 한 장을 카메라에서 볼 때 뒤로 돌렸더니 사라졌습니다. 어느 단계에서 버려졌을까요?', o: ['뒷면을 버리는 컬링', '깊이 검사', '픽셀 셰이더', '드로우콜'], a: 0, why: '카메라에 등을 돌린 삼각형은 칸을 찾기 전에 버립니다. 양면으로 그리게 설정하면 보입니다.' }),
    () => { const a = pick([3.2, 4.5, 5]), b = +(a + pick([.4, 1.3, -.7])).toFixed(1); return { q: `어떤 칸에 거리 ${a}이 적혀 있습니다. 거리 ${b}인 픽셀을 새로 그리면 이 칸에 적히는 거리는 얼마일까요?`, n: Math.min(a, b), tol: .01, why: b < a ? `${b}이 더 가까워서 색과 거리가 바뀝니다.` : `${b}은 더 멀어서 버리고 ${a}이 그대로 남습니다.` }; },
    () => { const [a, b, k] = pick([[400, 300, 100], [600, 500, 250], [200, 150, 50]]); return { q: `앞의 상자가 ${a}칸, 뒤의 상자가 ${b}칸을 덮고 ${k}칸이 겹칩니다. 앞의 상자부터 그리면 픽셀 셰이더는 몇 번 실행될까요?`, n: a + b - k, tol: .5, why: `뒤의 상자에서 겹친 ${k}칸은 먼저 탈락합니다. ${a} + ${b} − ${k} = ${a + b - k}` }; },
  ],
});

/** 스티커가 덮는 칸 가운데 스티커가 이긴 비율 */
function share(S) {
  const th = things(S), d = th.findIndex(t => t.k === 'decal'), tris = project(th, true), only = raster(tris.filter(t => t.thing === d), th, N, M), { r } = now(S);
  let all = 0, win = 0; only.color.forEach((q, i) => { if (!q) return; all++; if (String(r.color[i]) === String(q)) win++; });
  return win / all;
}
