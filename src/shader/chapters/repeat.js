// 기초 예제. 자리를 정수와 소수로 나눠 같은 모양을 반복한다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example } from '../example.js';
import { board } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/repeat.frag?raw';

const N = S => Math.round(S.times), at = S => [S.cx, S.cy].map(x => x * N(S));

export default example({
  id: 'repeat',
  short: '무늬 반복하기',
  title: '무늬 반복하기',
  lead: `자리에 숫자를 곱하고 소수만 남기면, 한 칸에 그린 모양이 모든 칸에 똑같이 나옵니다.`,
  terms: ['Repeat', 'frac', 'inside', 'floor', 'cell', 'Pattern'],
  pics: [['cell', '칸 안의 자리'], ['out', '무늬']],
  shapes: [['board', '판', board()]],
  choices: [['pattern', '무늬', [['1', '줄무늬'], ['2', '바둑판'], ['3', '점']]]],
  params: [['times', '반복 횟수', 1, 12, 1], ['cx', '가로 자리', 0, .99, .01], ['cy', '세로 자리', 0, .99, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ Repeat: N(S), Pattern: k === 'out' ? +S.pattern : 0 }),
  mark(O, S) { O.dot([0, 1 - 2 * S.cx, 1 - 2 * S.cy], pal.a, 7); },
  pick(S, u, v) { [S.cx, S.cy] = [Math.min(.99, u), Math.min(.99, v)]; },
  view: { dist: 3.2, yaw: 0, pitch: 0 },
  play: () => ({ ms: 4000, lin: true, at: u => ({ times: 1 + 11 * (.5 - .5 * Math.cos(6.283 * u)) }) }),
  state: { pattern: '1', times: 4, cx: .6, cy: .3 },
  story: [
    { h: '곱하고 소수만 남기기', t: `uv에 {{Repeat}}를 곱하면 0부터 4까지 커집니다. {{frac}}은 정수를 버리고 소수만 남기는 함수라서 0~1이 네 번 되풀이됩니다. 왼쪽 그림에서 같은 색이 칸마다 다시 시작합니다.`, to: { pattern: '1', times: 1, pic: 'cell' }, then: { times: 4 } },
    { h: '줄무늬', t: `칸 안의 자리를 0.5와 비교하면 칸마다 절반은 검고 절반은 흽니다. 칸이 이어지므로 줄무늬가 됩니다.`, to: { pattern: '1', times: 4, pic: 'out' } },
    { h: '한 칸에 점 하나', t: `{{inside}}는 칸마다 0~1이라서 원을 그리는 코드를 그대로 쓸 수 있습니다. 점을 하나만 그렸는데 모든 칸에 나옵니다.`, to: { pattern: '3', times: 4, pic: 'out' }, then: { times: 8 } },
    { h: '칸 번호로 바둑판', t: `{{floor}}는 소수를 버리고 정수만 남기는 함수입니다. 남은 숫자가 몇 번째 칸인지 알려 줍니다. 가로 번호와 세로 번호를 더해 짝수면 검게, 홀수면 희게 칠합니다.`, to: { pattern: '2', times: 4, pic: 'out' } },
  ],
  why: [
    ['반복문을 쓰지 않는 이유', `픽셀은 자기가 어느 칸의 어디인지만 알면 됩니다. 점을 백 개 그리는 것이 아니라 픽셀마다 가장 가까운 점 하나만 확인하므로 칸이 늘어도 비용이 그대로입니다.`],
    ['짝수와 홀수를 가리는 방법', `번호를 더한 값에 0.5를 곱하고 소수만 남기면 짝수는 0, 홀수는 0.5입니다. 2를 곱해 0과 1로 맞춥니다.`],
    ['칸마다 다르게 하려면', `칸 번호를 넣으면 뒤섞인 숫자가 나오는 함수를 만들어 색이나 크기를 정합니다. 벽돌마다 밝기가 조금씩 다른 벽을 이렇게 만듭니다.`],
  ],
  uses: [
    ['타일과 벽돌', '한 칸만 그려 바닥 전체를 채웁니다.'],
    ['망점과 격자', '홀로그램의 줄이나 만화의 점을 그립니다.'],
    ['텍스처 반복', '그림을 여러 번 까는 것도 같은 원리입니다.'],
  ],
  mistakes: [
    '점을 칸보다 크게 그립니다. 옆 칸을 넘지 못하고 경계에서 잘립니다.',
    '반복 횟수를 소수로 둡니다. 오른쪽과 아래쪽 끝에서 칸이 잘립니다.',
    '멀리 있는 물체에 촘촘한 무늬를 씁니다. 한 픽셀에 여러 칸이 들어가 지글거립니다.',
  ],
  missions: [
    { t: '바둑판을 가로세로 8칸으로 만들기', c: S => S.pattern === '2' && N(S) === 8 },
    { t: '점을 12번 반복해 망점처럼 만들기', c: S => S.pattern === '3' && N(S) === 12 },
    { t: '파란 점을 칸의 한가운데에 놓기', c: S => at(S).every(x => Math.abs(x % 1 - .5) < .08) },
  ],
  now: S => ({ Repeat: String(N(S)), cell: `(${at(S).map(Math.floor).join(', ')})`, inside: `(${at(S).map(x => fmt(x % 1, 2)).join(', ')})` }),
  calc: S => { const t = at(S), c = t.map(Math.floor), odd = (c[0] + c[1]) % 2;
    return `<div>파란 점 (${fmt(S.cx, 2)}, ${fmt(S.cy, 2)}) × ${N(S)} = (${t.map(x => fmt(x, 2)).join(', ')})</div><div>정수 부분, 칸 번호 <b>(${c.join(', ')})</b></div><div>소수 부분, 칸 안의 자리 <b>(${t.map(x => fmt(x % 1, 2)).join(', ')})</b></div><div>번호의 합 ${c[0] + c[1]}, ${odd ? '홀수' : '짝수'}</div>`; },
});
