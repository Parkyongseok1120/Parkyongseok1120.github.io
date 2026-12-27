// 기초 예제. 마스크 두 개를 곱하고 고르고 빼서 새 모양을 만든다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { board } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/combine.frag?raw';

const HOW = ['first * second', 'max(first, second)', 'saturate(first - second)'], op = [(a, b) => a * b, Math.max, (a, b) => Math.max(0, a - b)];

export default example({
  id: 'combine',
  short: '모양 합치기',
  title: '모양 합치기',
  lead: `안쪽이 1, 바깥쪽이 0인 모양은 숫자라서, 두 모양을 곱하거나 빼서 새 모양을 만들 수 있습니다.`,
  terms: ['Circle', 'first', 'second', 'mask', 'max', 'Combine', 'Gap'],
  pics: [['two', '두 원'], ['mix', '합친 모양']],
  shapes: [['board', '판', board()]],
  choices: [['how', '합치는 방법', [['0', '곱하기'], ['1', '큰 쪽'], ['2', '빼기']]]],
  params: [['gap', '중심 사이 거리', 0, .6, .01], ['radius', '반지름', .05, .4, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ Radius: S.radius, Gap: S.gap, Combine: k === 'mix' ? +S.how : 3 }),
  mark(O, S, k) { if (k === 'two') for (const [s, t] of [[-1, '1'], [1, '2']]) { const p = [0, -s * S.gap, 0]; O.dot(p, pal.ink, 4); if (S.gap > .08) O.text(p, t, pal.ink); } },
  view: { dist: 3.2, yaw: 0, pitch: 0 },
  play: () => ({ ms: 4000, lin: true, at: u => ({ gap: .3 - .3 * Math.cos(6.283 * u) }) }),
  state: { how: '0', gap: .25, radius: .25 },
  story: [
    { h: '원 두 개', t: `{{Circle}}을 두 번 불러 원을 두 개 만들었습니다. 왼쪽 그림은 1번 원을 빨강에, 2번 원을 초록에 넣은 것입니다. 둘 다 1인 곳은 노랑으로 보입니다.`, to: { how: '0', gap: .25, radius: .25, pic: 'two' } },
    { h: '곱하면 겹친 곳', t: `1과 1을 곱하면 1이고, 하나라도 0이면 0입니다. 그래서 두 원이 겹친 곳만 남습니다.`, to: { how: '0', gap: .4, pic: 'mix' }, then: { gap: .2 } },
    { h: '큰 쪽을 고르면 합친 곳', t: `{{max}}는 둘 가운데 큰 값을 고릅니다. 하나라도 1이면 1이 되어 두 원을 합친 모양이 나옵니다.`, to: { how: '1', gap: .25, pic: 'mix' } },
    { h: '빼면 초승달', t: `첫 번째에서 두 번째를 빼면 첫 번째에만 있는 곳이 남습니다. 두 번째에만 있는 곳은 음수가 되므로 0에서 자릅니다.`, to: { how: '2', gap: .4, pic: 'mix' }, then: { gap: .15 } },
  ],
  why: [
    ['그냥 더하면 안 되는 이유', `겹친 곳이 2가 됩니다. 화면에서는 잘려서 똑같이 보이지만 이 값으로 다시 계산하면 그곳만 두 배로 진해집니다.`],
    ['고리를 만드는 방법', `중심이 같은 큰 원에서 작은 원을 빼면 고리가 됩니다. 스킬 범위의 테두리를 이렇게 그립니다.`],
    ['바깥쪽을 쓰려면', `1에서 마스크를 빼면 안쪽과 바깥쪽이 뒤집힙니다. 1 − 원을 곱하면 원을 뺀 나머지에만 칠할 수 있습니다.`],
  ],
  uses: [
    ['아이콘과 게이지', '원, 네모, 부채꼴을 합쳐 텍스처 없이 UI를 그립니다.'],
    ['칠할 곳 좁히기', '이끼가 낄 곳과 위를 보는 곳을 곱해 둘 다 맞는 곳에만 칠합니다.'],
    ['구멍 뚫기', '안개나 어둠에서 원을 빼 플레이어 주변만 밝힙니다.'],
  ],
  mistakes: [
    '빼고 나서 자르지 않습니다. 음수가 남아 다음에 곱한 색이 엉뚱하게 바뀝니다.',
    '빼는 순서를 바꿉니다. 남는 쪽이 반대가 됩니다.',
    '합친 곳을 만들려고 곱합니다. 곱하면 넓어지지 않고 항상 좁아집니다.',
  ],
  missions: [
    { t: '빼기로 얇은 초승달 만들기', c: S => S.how === '2' && S.gap > .02 && S.gap <= .1 },
    { t: '곱했을 때 아무것도 남지 않게 두 원을 떼어 놓기', c: S => S.how === '0' && S.gap > S.radius * 2 + .01 },
    { t: '큰 쪽을 골라 눈사람처럼 두 원이 닿게 하기', c: S => S.how === '1' && Math.abs(S.gap - S.radius * 2) < .03 },
  ],
  now: S => ({ Gap: fmt(S.gap, 2), Radius: fmt(S.radius, 2), Combine: S.how }),
  calc: S => `<div>${HOW[+S.how]}</div>${[['둘 다 안쪽', 1, 1], ['첫 번째만 안쪽', 1, 0], ['두 번째만 안쪽', 0, 1], ['둘 다 바깥쪽', 0, 0]].map(([t, a, b]) => { const m = op[+S.how](a, b); return chip([m, m, m], `${t}: ${a}, ${b} → <b>${m}</b>`); }).join('')}`,
});
