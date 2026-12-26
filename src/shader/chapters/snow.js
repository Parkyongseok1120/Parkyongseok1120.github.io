// 공간 예제. 노멀의 Z로 위를 보는 면을 찾는다. 로컬과 월드의 차이가 기울일 때 드러난다. 칸의 설명은 ../example.js 에 있다.
import { D2R, fmt } from '../../lab/engine.js';
import { example } from '../example.js';
import { ball, box, knot } from '../mesh.js';
import vs from '../code/snow.vert?raw';
import fs from '../code/snow.frag?raw';

export default example({
  id: 'snow',
  short: '눈 쌓기',
  title: '위에만 눈 쌓기',
  lead: `눈은 하늘을 보는 면에 쌓이므로, 표면의 방향을 월드 기준으로 재야 합니다.`,
  terms: ['normalOS', 'normalWS', 'up', 'SnowLine', 'SnowColor', 'UseWorldNormal', 'smoothstep'],
  pics: [['os', '로컬 노멀'], ['ws', '월드 노멀']],
  shapes: [['box', '상자', box()], ['ball', '공', ball()], ['knot', '매듭', knot()]],
  params: [['tilt', '기울이기', -180, 180, 1, '°'], ['line', '쌓이는 기준', -1, 1, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ BaseColor: [.36, .42, .5], SnowColor: [.95, .97, 1], SnowLine: S.line, UseWorldNormal: k === 'ws' ? 1 : 0 }),
  view: { dist: 5.8, yaw: -40, pitch: 36 },
  ground: -1.45,
  play: () => ({ ms: 6000, lin: true, at: (u, v) => ({ tilt: ((v.tilt + 360 * u + 180) % 360 + 360) % 360 - 180 }) }),
  state: { line: .5, around: 65, up: 66 },
  story: [
    { h: '위를 보는 면 찾기', t: `노멀의 Z는 위쪽을 똑바로 보면 1, 옆을 보면 0, 아래를 보면 −1입니다. 이 값이 기준보다 큰 곳에만 눈의 색을 칠합니다.`, to: { shape: 'ball', tilt: 0, line: .5, pic: 'ws' } },
    { h: '기울이면 드러남', t: `상자를 기울이면 {{normalOS}}로 고른 눈은 상자를 따라 돌아갑니다. {{normalWS}}로 고른 눈은 지금 하늘을 보는 면으로 옮겨 갑니다.`, to: { shape: 'box', tilt: 0, line: .5, pic: 'os' }, then: { tilt: -70 } },
    { h: '쌓이는 기준 바꾸기', t: `{{SnowLine}}을 낮추면 옆으로 누운 면까지 눈이 내려옵니다. 1에 가까우면 거의 평평한 곳에만 남습니다.`, to: { shape: 'knot', tilt: -30, line: .8, pic: 'ws' }, then: { line: .25 } },
    { h: '경계 부드럽게', t: `{{smoothstep}}은 기준의 앞뒤 0.08만큼에서 두 색을 섞습니다. 공에서는 경계가 부드럽게 보이고, 상자는 면마다 노멀이 하나라서 면 전체가 같은 색입니다.`, to: { shape: 'ball', tilt: -30, line: .3, pic: 'ws' } },
  ],
  why: [
    ['옆으로만 돌릴 때', `Z축으로 돌리면 노멀의 Z가 바뀌지 않습니다. 그래서 두 그림이 같고, 잘못 쓴 것을 놓치기 쉽습니다.`],
    ['눈의 두께', `이 예제는 색만 바꿉니다. 두께까지 보이려면 버텍스 셰이더에서 눈이 쌓인 꼭짓점을 위로 조금 밀어야 합니다.`],
    ['지붕 아래의 바닥', `노멀만으로는 위가 막혀 있는지 알 수 없습니다. 지붕 아래에도 눈이 쌓이므로 그런 곳은 마스크를 칠해 빼 줍니다.`],
  ],
  uses: [
    ['눈과 먼지', '어떤 모양으로 놓아도 윗면에만 쌓입니다.'],
    ['이끼', '돌을 돌려 놓아도 위쪽에 이끼가 낍니다.'],
    ['지형', '평평한 곳은 풀, 가파른 곳은 바위로 나눕니다.'],
  ],
  mistakes: [
    '로컬 노멀을 씁니다. 물체를 똑바로 세웠을 때는 맞아 보이지만 기울이면 틀립니다.',
    '보간된 노멀을 정규화하지 않습니다. Z가 작아져 눈이 덜 쌓입니다.',
    '돌 하나를 돌려 여러 번 놓으면서 눈을 텍스처에 그려 둡니다. 거꾸로 놓은 돌은 바닥에 눈이 붙습니다.',
  ],
  missions: [
    { t: '상자를 거꾸로(170° 이상) 뒤집어 두 그림 비교하기', c: S => S.shape === 'box' && Math.abs(S.tilt) >= 170 },
    { t: '기준을 0.9 이상으로 올려 꼭대기에만 남기기', c: S => S.line >= .9 },
    { t: '매듭의 옆면까지 눈이 내려오게 만들기', c: S => S.shape === 'knot' && S.line <= 0 },
  ],
  now: S => ({ SnowLine: fmt(S.line, 2), up: `상자 윗면에서 로컬 1, 월드 ${fmt(Math.cos(S.tilt * D2R), 2)}` }),
  calc: S => { const z = Math.cos(S.tilt * D2R), amount = x => { const t = Math.min(1, Math.max(0, (x - S.line + .08) / .16)); return t * t * (3 - 2 * t); };
    return `<div>상자의 원래 윗면을 ${fmt(S.tilt, 0)}° 기울였을 때</div><div>로컬 노멀의 Z = 1.00, 눈 <b>${fmt(amount(1) * 100, 0)}%</b></div><div>월드 노멀의 Z = cos ${fmt(S.tilt, 0)}° = ${fmt(z, 2)}, 눈 <b>${fmt(amount(z) * 100, 0)}%</b></div>
      <div>기준 ${fmt(S.line, 2)}에서 0.08 넘게 크면 100%</div>`; },
});
