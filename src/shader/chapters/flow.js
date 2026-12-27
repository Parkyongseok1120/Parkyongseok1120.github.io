// 3장. 꼭짓점의 값이 래스터라이저를 지나 픽셀까지 가는 순서를 한 단계씩 본다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal, alpha, pick } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { triangle, TRI, board, put } from '../mesh.js';
import vs from '../code/flow.vert?raw';
import fs from '../code/flow.frag?raw';

const R = 1.3, N = 20, css = c => `rgb(${c.map(x => Math.round(x * 255))})`, NAME = ['빨강', '초록', '파랑'];
const corner = S => TRI.map((p, i) => i ? p : [0, S.lean, p[2]]);
/** 점 (y, z) 에 세 꼭짓점이 섞이는 비율. 하나라도 음수면 삼각형 밖이다. */
function weight(S, y, z) {
  const [a, b, c] = corner(S), d = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]), v = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (z - a[2])) / d, w = ((b[1] - a[1]) * (z - a[2]) - (y - a[1]) * (b[2] - a[2])) / d;
  return [1 - v - w, v, w];
}
const step = 2 * R / N, mid = i => R - (i + .5) * step, cellOf = S => [S.px, S.py].map(t => Math.min(N - 1, Math.max(0, Math.floor(t * N))));
const spot = S => cellOf(S).map(mid), inside = w => w.every(x => x >= 0), cells = S => { const r = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const w = weight(S, mid(i), mid(j)); if (inside(w)) r.push([i, j, w]); } return r; };
const STAGE = ['버텍스 셰이더', '래스터라이저', '픽셀 셰이더', '실제 화면'];

export default example({
  id: 'flow',
  short: '버텍스와 픽셀',
  title: '버텍스에서 픽셀까지',
  lead: `버텍스 셰이더가 꼭짓점마다 값을 만들고, GPU가 삼각형 안쪽을 섞어서 채우고, 픽셀 셰이더가 그 값을 받습니다.`,
  terms: ['VSMain', 'vertexColor', 'Lean', 'VSOutput', 'SV_Position', 'PSMain', 'i'],
  pics: [['step', '삼각형 하나']],
  shapes: [['triangle', '삼각형', triangle()]],
  extra: { plate: put(board(), [1, R, R], [0, 0, 0]) },
  choices: [['stage', '볼 단계', [['0', '버텍스'], ['1', '래스터라이저'], ['2', '픽셀'], ['3', '실제 화면']]]],
  params: [['lean', '위쪽 꼭짓점 밀기', -1, 1, .01], ['px', '고른 칸의 가로', 0, 1, .01], ['py', '고른 칸의 세로', 0, 1, .01]],
  passes: [{ vs, fs, on: S => S.stage === '3' }],
  uniforms: S => ({ Lean: S.lean }),
  mark(O, S) {
    const c = corner(S), st = +S.stage, P = (i, j) => [0, R - i * step, R - j * step], sq = (i, j) => [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
    if (st === 1 || st === 2) {
      for (let k = 0; k <= N; k++) { O.line(P(k, 0), P(k, N), pal.grid, 1); O.line(P(0, k), P(N, k), pal.grid, 1); }
      for (const [i, j, w] of cells(S)) O.poly(sq(i, j), st === 2 ? css(w) : alpha(pal.ink, .28), pal.grid, 1);
      O.path([...sq(...cellOf(S)), sq(...cellOf(S))[0]], pal.ink, 3);
    }
    if (st < 3) O.path([...c, c[0]], st ? alpha(pal.ink, .8) : alpha(pal.ink, .3), 1.5);
    if (st === 3) O.dot([0, ...spot(S)], pal.ink, 5);
    c.forEach((p, i) => { O.dot(p, css([+(i === 0), +(i === 1), +(i === 2)]), st ? 6 : 10); if (st < 3) O.text(p, `${NAME[i]}`, pal.ink); });
  },
  pick(S, u, v) { [S.px, S.py] = [u, v]; }, pickOn: 'plate',
  view: { dist: 4.3, yaw: 0, pitch: 0 }, ground: null,
  predict: {
    q: '꼭짓점 세 개에 빨강, 초록, 파랑을 넣었습니다. 삼각형의 한가운데는 무슨 색일까요?', o: ['회색', '검정'], a: 0,
    why: '한가운데는 세 꼭짓점의 색이 3분의 1씩 섞입니다. (0.33, 0.33, 0.33)이라 어두운 회색입니다.',
    to: { stage: '0', lean: 0, px: .49, py: .62, guess: true },
  },
  play: S => S.guess ? { ms: 1800, lin: true, at: u => ({ stage: u < .4 ? '1' : '2' }) } : { ms: 6000, lin: true, at: (u, v) => ({ lean: v.lean + (v.lean > .3 ? -1 : 1) * .8 * Math.sin(Math.PI * u) }) },
  state: { stage: '0', lean: 0, px: .49, py: .62, guess: false },
  story: [
    { h: '버텍스 셰이더', t: `{{VSMain}}은 꼭짓점마다 한 번 실행됩니다. 삼각형 하나면 세 번입니다. 꼭짓점의 자리를 정하고, 색처럼 픽셀에 넘길 값도 함께 내보냅니다.`, to: { stage: '0', lean: 0 }, then: { lean: .6 } },
    { h: '래스터라이저', t: `이제 GPU가 삼각형이 덮는 픽셀을 찾습니다. 모눈종이에 삼각형을 그리고, 가운데가 안에 들어온 칸을 고르는 것과 같습니다. 이 단계를 래스터라이저라고 하고, 우리가 쓰는 코드는 없습니다.`, to: { stage: '1', lean: 0 } },
    { h: '보간', t: `꼭짓점은 세 개뿐이라서 안쪽 칸에는 정해진 색이 없습니다. GPU가 세 꼭짓점의 값을 섞어서 채우고, 이것을 보간이라고 합니다. 칸을 누르면 몇 퍼센트씩 섞였는지 나옵니다.`, to: { stage: '2', lean: 0, px: .49, py: .62 }, then: { py: .3 } },
    { h: '픽셀 셰이더', t: `{{PSMain}}은 덮인 칸마다 한 번 실행됩니다. {{i}}에는 이미 섞인 값이 들어 있고, 여기서는 그 색을 그대로 내보냅니다. 삼각형 밖의 칸에서는 실행되지 않습니다.`, to: { stage: '2', lean: 0, px: .49, py: .62 } },
    { h: '실제 화면', t: `실제 픽셀은 훨씬 작아서 색이 부드럽게 이어져 보입니다. 꼭짓점을 밀면 덮는 칸과 섞이는 비율이 함께 바뀝니다.`, to: { stage: '3', lean: 0 }, then: { lean: .6 } },
  ],
  why: [
    ['섞는 비율을 구하는 방법', `고른 점이 삼각형을 셋으로 나눈다고 생각합니다. 꼭짓점의 비율은 마주 보는 작은 삼각형의 넓이와 같고, 셋을 더하면 항상 1입니다.`],
    ['버텍스 셰이더가 꼭 하는 일', `SV_Position에 클립 공간의 위치를 넣는 일입니다. 이 값이 없으면 GPU가 삼각형을 어디에 그릴지 알 수 없습니다.`],
    ['겹친 삼각형', `같은 픽셀을 여러 삼각형이 덮으면 픽셀 셰이더가 여러 번 실행될 수 있습니다. 앞의 것이 가린 픽셀은 GPU가 미리 버리기도 합니다.`],
  ],
  uses: [
    ['위치 바꾸기', '깃발과 풀을 흔드는 일은 버텍스 셰이더에서 합니다.'],
    ['값 넘기기', 'UV와 노멀을 꼭짓점에서 픽셀로 넘깁니다.'],
    ['비용 줄이기', '천천히 바뀌는 계산을 꼭짓점으로 옮겨 실행 횟수를 줄입니다.'],
  ],
  mistakes: [
    '두 셰이더가 쓰는 VSOutput을 다르게 적습니다. 시맨틱이 맞지 않으면 값이 넘어가지 않습니다.',
    '보간된 방향의 길이가 1이라고 생각합니다. 섞으면 짧아지므로 픽셀에서 normalize를 다시 합니다.',
    '래스터라이저에도 코드를 쓸 수 있다고 생각합니다. 설정만 고를 수 있고 계산은 GPU가 합니다.',
  ],
  missions: [
    { t: '세 색이 거의 똑같이 섞인 칸 찾기', c: S => S.stage === '2' && weight(S, ...spot(S)).every(x => Math.abs(x - 1 / 3) < .06) },
    { t: '삼각형 밖의 칸을 골라 픽셀 셰이더가 실행되지 않는 것 확인하기', c: S => S.stage === '2' && !inside(weight(S, ...spot(S))) },
    { t: '빨강이 80%를 넘는 칸 찾기', c: S => { const w = weight(S, ...spot(S)); return S.stage === '2' && inside(w) && w[0] > .8; } },
  ],
  now: S => { const w = weight(S, ...spot(S)); return { Lean: fmt(S.lean, 2), color: inside(w) ? `(${w.map(x => fmt(x, 2)).join(', ')})` : '삼각형 밖' }; },
  calc: S => { const w = weight(S, ...spot(S)), n = cells(S).length, head = `<div class="big">${STAGE[+S.stage]}</div>`;
    if (S.stage === '0') return `${head}<div>실행 횟수 <b>3번</b></div>${NAME.map((t, i) => chip([+(i === 0), +(i === 1), +(i === 2)], `${t} 꼭짓점 (${corner(S)[i].slice(1).map(x => fmt(x, 2)).join(', ')})`)).join('')}<div>괄호는 위치의 Y와 Z입니다.</div>`;
    if (S.stage === '1') return `${head}<div>전체 ${N} × ${N} = ${N * N}칸</div><div>삼각형이 덮은 칸 <b>${n}칸</b></div>`;
    const mix = inside(w) ? `${NAME.map((t, i) => `<div>${t} ${fmt(w[i] * 100, 1)}%</div>`).join('')}${chip(w, `섞인 색 (${w.map(x => fmt(x, 2)).join(', ')})`)}` : '<div>고른 칸은 삼각형 밖이라 픽셀 셰이더가 실행되지 않습니다.</div>';
    return `${head}${S.stage === '2' ? `<div>실행 횟수 <b>${n}번</b></div>` : ''}${mix}`; },
  quiz: [
    () => ({ q: '실행되는 순서로 맞는 것은?', o: ['버텍스 셰이더, 래스터라이저, 픽셀 셰이더', '픽셀 셰이더, 래스터라이저, 버텍스 셰이더', '래스터라이저, 버텍스 셰이더, 픽셀 셰이더', '버텍스 셰이더, 픽셀 셰이더, 래스터라이저'], a: 0, why: '꼭짓점의 자리가 정해져야 덮는 픽셀을 찾을 수 있고, 픽셀을 찾아야 색을 정할 수 있습니다.' }),
    () => ({ q: '래스터라이저가 하는 일은?', o: ['삼각형이 덮는 픽셀을 찾고 꼭짓점의 값을 섞는다', '꼭짓점의 위치를 옮긴다', '빛을 계산해 색을 정한다', 'CPU에서 메시를 읽어 온다'], a: 0, why: '덮는 픽셀을 찾고 보간한 값을 픽셀 셰이더에 넣어 줍니다. 코드는 쓰지 않습니다.' }),
    () => ({ q: '픽셀 셰이더에 들어오는 i.color는 어떤 값일까요?', o: ['세 꼭짓점의 색이 거리에 맞춰 섞인 값', '가장 가까운 꼭짓점의 색', '첫 번째 꼭짓점의 색', 'CPU가 픽셀마다 넣어 준 색'], a: 0, why: 'GPU가 보간한 값입니다. 꼭짓점에 가까울수록 그 꼭짓점의 값이 많이 들어갑니다.' }),
    () => ({ q: '버텍스 셰이더가 SV_Position에 넣는 것은?', o: ['꼭짓점의 클립 공간 위치', '픽셀의 색', '노멀의 방향', '텍스처를 읽을 자리'], a: 0, why: 'GPU는 이 위치로 삼각형을 화면의 어디에 그릴지 정합니다.' }),
    () => ({ q: '꼭짓점 두 개의 색은 검정, 한 개는 흰색입니다. 삼각형 안쪽은?', o: ['흰 꼭짓점에 가까울수록 밝다', '절반은 검정, 절반은 흰색이다', '전체가 같은 회색이다', '흰 꼭짓점의 픽셀 하나만 희다'], a: 0, why: '흰 꼭짓점의 비율이 마주 보는 변에서 0, 꼭짓점에서 1로 고르게 바뀝니다.' }),
    () => { const n = pick([2, 10, 50, 120]); return { q: `꼭짓점을 서로 나누어 쓰지 않는 삼각형 ${n}개를 그리면 버텍스 셰이더는 몇 번 실행될까요?`, n: n * 3, tol: .5, why: `삼각형마다 꼭짓점이 세 개이므로 ${n} × 3 = ${n * 3}번` }; },
    () => { const [a, b] = pick([[.5, .3], [.2, .2], [.6, .1], [.25, .5]]), c = +(1 - a - b).toFixed(2); return { q: `어떤 픽셀에 첫 번째 꼭짓점이 ${fmt(a * 100, 0)}%, 두 번째 꼭짓점이 ${fmt(b * 100, 0)}% 섞였습니다. 세 번째 꼭짓점의 비율은 몇 %일까요?`, n: c * 100, tol: .5, why: `세 비율을 더하면 항상 100%입니다. 100 − ${fmt(a * 100, 0)} − ${fmt(b * 100, 0)} = ${fmt(c * 100, 0)}` }; },
    () => { const [x, y] = [pick([2, 4, 6]), pick([8, 10])]; return { q: `두 꼭짓점의 값이 ${x}와 ${y}입니다. 두 꼭짓점의 한가운데에 있는 픽셀에는 얼마가 들어올까요?`, n: (x + y) / 2, tol: .01, why: `절반씩 섞이므로 (${x} + ${y}) ÷ 2 = ${(x + y) / 2}` }; },
  ],
});
