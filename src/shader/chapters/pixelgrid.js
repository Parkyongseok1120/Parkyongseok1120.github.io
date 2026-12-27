// 기초 예제. 픽셀을 크게 키워서 칸마다 함수가 한 번씩 실행되는 것을 보여 준다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { board } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/pixelgrid.frag?raw';

const N = S => Math.round(S.count), cell = S => [S.cx, S.cy].map(x => Math.min(N(S) - 1, Math.floor(x * N(S)))), mid = S => cell(S).map(c => (c + .5) / N(S));

export default example({
  id: 'pixelgrid',
  short: '픽셀 한 칸씩',
  title: '픽셀 한 칸씩',
  lead: `화면은 작은 칸이 모인 것이고, 픽셀 셰이더는 칸마다 한 번씩 실행됩니다.`,
  terms: ['PSMain', 'uv', 'PixelCount', 'floor', 'cell', 'middle', 'Done'],
  pics: [['fine', '작은 픽셀'], ['big', '큰 픽셀']],
  shapes: [['board', '판', board()]],
  params: [['count', '한 줄의 칸 수', 2, 64, 1], ['done', '계산한 정도', 0, 1, .01], ['cx', '네모의 가로', 0, 1, .01], ['cy', '네모의 세로', 0, 1, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ PixelCount: k === 'big' ? N(S) : 256, Done: S.done }),
  mark(O, S, k) {
    if (k !== 'big') return;
    const [x, y] = cell(S), n = N(S), P = (a, b) => [0, 1 - 2 * a / n, 1 - 2 * b / n];
    O.path([P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1), P(x, y)], pal.ink, 3);
  },
  pick(S, u, v) { [S.cx, S.cy] = [u, v]; },
  view: { dist: 3.2, yaw: 0, pitch: 0 },
  play: () => ({ ms: 5000, lin: true, at: u => ({ done: u }) }),
  state: { count: 8, done: 1, cx: .7, cy: .3 },
  story: [
    { h: '화면은 칸의 모임', t: `사진을 크게 키우면 네모 칸이 보입니다. 그 칸이 픽셀이고, 칸 하나에는 색이 하나만 들어갑니다. 오른쪽은 한 줄을 8칸으로만 나눈 것입니다.`, to: { count: 8, done: 1, cx: .7, cy: .3, pic: 'big' } },
    { h: '칸마다 한 번 실행', t: `{{PSMain}}은 칸마다 한 번 실행되고 그 칸의 색을 정합니다. [재생]을 누르면 칸이 차례로 채워집니다. 실제 GPU는 많은 칸을 동시에 계산합니다.`, to: { count: 8, done: 0, pic: 'big' }, then: { done: 1 } },
    { h: '칸마다 다른 입력', t: `함수는 하나인데 칸마다 색이 다릅니다. 들어오는 {{uv}}가 칸마다 다르기 때문입니다. 막대로 흰 네모를 옮기면 그 칸에 들어간 값이 옆에 나옵니다.`, to: { count: 8, done: 1, cx: .2, cy: .3, pic: 'big' }, then: { cx: .9 } },
    { h: '칸을 늘리면', t: `칸이 많을수록 계단이 작아져서 부드럽게 보입니다. 그 대신 함수가 더 많이 실행됩니다. 한 줄의 칸이 2배가 되면 실행 횟수는 4배입니다.`, to: { count: 8, done: 1, pic: 'big' }, then: { count: 48 } },
  ],
  why: [
    ['다른 칸의 결과를 쓸 수 없는 이유', `여러 칸을 동시에 계산하므로 옆 칸이 끝났는지 알 수 없습니다. 그래서 칸 하나의 색은 그 칸에 들어온 값만으로 정합니다.`],
    ['칸의 가운데를 쓰는 이유', `칸은 넓이가 있어서 자리 하나로 대표해야 합니다. GPU도 픽셀의 가운데에서 값을 구합니다.`],
    ['해상도와 비용', `1920 × 1080이면 약 207만 칸이고, 3840 × 2160이면 약 829만 칸입니다. 같은 셰이더라도 해상도가 높으면 더 오래 걸립니다.`],
  ],
  uses: [
    ['모자이크', '화면을 큰 칸으로 나눠 가리거나 옛날 게임처럼 보이게 합니다.'],
    ['해상도 낮추기', '느린 효과를 적은 칸으로 계산한 다음 키워서 씁니다.'],
    ['비용 어림하기', '화면을 가득 채우는 효과가 작은 효과보다 비싼 이유를 설명할 수 있습니다.'],
  ],
  mistakes: [
    '픽셀 셰이더가 화면 전체를 한 번에 그린다고 생각합니다. 코드에 적는 것은 칸 하나의 일입니다.',
    '앞에서 계산한 칸의 값을 변수에 남겨 두려고 합니다. 칸마다 새로 시작합니다.',
    '코드가 짧으면 싸다고 생각합니다. 화면을 가득 채우면 짧은 코드도 수백만 번 실행됩니다.',
  ],
  missions: [
    { t: '한 줄을 32칸 넘게 늘려 왼쪽 그림과 비슷하게 만들기', c: S => S.count > 32 && S.done > .99 },
    { t: '계산한 정도를 절반으로 맞추기', c: S => Math.abs(S.done - .5) < .02 },
    { t: '빨강과 초록이 모두 0.9를 넘는 칸 찾기', c: S => mid(S).every(x => x > .9) },
  ],
  now: S => ({ PixelCount: String(N(S)), Done: fmt(S.done, 2), cell: `(${cell(S).join(', ')})`, middle: `(${mid(S).map(x => fmt(x, 3)).join(', ')})` }),
  calc: S => { const m = mid(S), n = N(S);
    return `<div>흰 네모는 가로 ${cell(S)[0]}번, 세로 ${cell(S)[1]}번 칸</div><div>칸의 가운데 (${m.map(x => fmt(x, 3)).join(', ')})</div>${chip([m[0], m[1], .3], `이 칸의 색 (${fmt(m[0], 2)}, ${fmt(m[1], 2)}, 0.3)`)}<div>함수가 실행되는 횟수 ${n} × ${n} = <b>${n * n}번</b></div>`; },
});
