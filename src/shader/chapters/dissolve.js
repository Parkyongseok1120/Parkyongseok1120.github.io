// 예제. 노이즈 값이 기준보다 작은 픽셀을 버려 물체를 조금씩 없앤다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { ball, box, knot } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/dissolve.frag?raw';

const BASE = [.4, .62, .72], EDGE = [1, .58, .16];
const width = S => S.edge * Math.min(1, S.amount * 10);

export default example({
  id: 'dissolve',
  short: '디졸브',
  title: '디졸브',
  lead: `디졸브는 픽셀마다 정해 둔 노이즈 값과 기준을 비교해 물체를 조금씩 없애는 방법입니다.`,
  terms: ['Amount', 'EdgeWidth', 'NoiseScale', 'EdgeColor', 'clip', 'Noise', 'Hash', 'step'],
  pics: [['noise', '노이즈 값'], ['cut', '디졸브']],
  shapes: [['knot', '매듭', knot()], ['ball', '공', ball()], ['box', '상자', box()]],
  params: [['amount', '사라진 정도', 0, 1, .01], ['edge', '테두리 폭', 0, .2, .005], ['size', '무늬 촘촘함', 1, 8, .1], ['yaw', '회전', -180, 180, 1, '°']],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ BaseColor: BASE, EdgeColor: EDGE, Amount: S.amount, EdgeWidth: S.edge, NoiseScale: S.size, ShowNoise: k === 'noise' ? 1 : 0 }),
  view: { dist: 5.4, yaw: -52, pitch: 18 },
  play: () => ({ ms: 5000, lin: true, at: u => ({ amount: u < .5 ? 2 * u : 2 - 2 * u }) }),
  state: { amount: 0, edge: .05, size: 3 },
  story: [
    { h: '픽셀마다 다른 값', t: `{{Noise}}는 자리를 넣으면 0~1 가운데 하나를 돌려주는 함수입니다. 가까운 자리끼리는 비슷한 값이 나와서 구름 같은 무늬가 됩니다. 어두운 곳일수록 작은 값입니다.`, to: { shape: 'knot', amount: 0, edge: 0, size: 3, yaw: 0, pic: 'noise' } },
    { h: '작은 값부터 버리기', t: `노이즈 값이 {{Amount}}보다 작은 픽셀은 {{clip}}으로 버립니다. Amount를 올리면 어두운 곳부터 차례로 사라집니다.`, to: { shape: 'knot', amount: 0, edge: 0, pic: 'cut' }, then: { amount: .5 } },
    { h: '테두리 빛내기', t: `Amount보다 조금 큰 값은 곧 사라질 곳입니다. 그 폭을 {{EdgeWidth}}로 정하고 밝은 색을 칠하면 타들어 가는 것처럼 보입니다.`, to: { amount: .45, edge: 0, pic: 'cut' }, then: { edge: .07 } },
    { h: '무늬의 크기', t: `위치에 {{NoiseScale}}을 곱하면 무늬의 크기가 바뀝니다. 값이 작으면 큰 덩어리로 사라지고, 크면 잘게 흩어집니다.`, to: { shape: 'ball', amount: .45, edge: .05, size: 1.5, pic: 'cut' }, then: { size: 7 } },
    { h: '물체에 붙은 무늬', t: `노이즈에는 물체 기준 위치인 {{posOS}}를 넣었습니다. 물체를 돌려도 무늬가 같이 돌아서 구멍이 미끄러지지 않습니다.`, to: { shape: 'box', amount: .42, edge: .05, size: 3, yaw: 0, pic: 'cut' }, then: { yaw: 120 } },
  ],
  why: [
    ['반투명을 쓰지 않는 이유', `반투명한 물체는 뒤에 있는 것부터 순서대로 그려야 하고, 겹친 만큼 픽셀을 여러 번 칠합니다. clip은 픽셀을 그리거나 버리거나 둘 중 하나라서 순서를 맞출 필요가 없습니다.`],
    ['처음에 테두리를 줄이는 이유', `Amount가 0이어도 노이즈 값이 EdgeWidth보다 작은 곳은 있습니다. 그대로 두면 시작하기 전부터 테두리 색이 보입니다. 그래서 Amount가 0.1이 될 때까지 폭을 0에서 키웁니다.`],
    ['clip의 비용', `픽셀을 버리는 셰이더는 색을 정하기 전에 깊이부터 비교해 건너뛰는 최적화가 줄어듭니다. 사라지는 동안에만 이 머티리얼로 바꾸고 평소에는 원래 것을 씁니다.`],
  ],
  uses: [
    ['적이 사라질 때', '죽은 뒤에 Amount를 0에서 1로 올립니다.'],
    ['나타날 때', '1에서 0으로 내리면 같은 셰이더로 소환 효과가 됩니다.'],
    ['한쪽부터 사라지기', '노이즈에 높이를 더하면 발끝부터 사라집니다.'],
  ],
  mistakes: [
    '노이즈에 월드 위치를 넣습니다. 물체가 움직이면 구멍이 표면에서 미끄러집니다.',
    '그림자에는 넣지 않습니다. 물체는 사라졌는데 그림자가 온전하게 남습니다.',
    '한쪽 면만 그립니다. 구멍으로 보이는 안쪽 면이 비어 보입니다.',
  ],
  missions: [
    { t: '물체가 모두 사라질 때까지 값 올리기', c: S => S.amount >= .98 },
    { t: '테두리 폭을 0.15 이상으로 넓혀 보기', c: S => S.edge >= .15 && S.amount > .2 && S.amount < .8 },
    { t: '무늬 촘촘함을 6 이상으로 올리고 절반쯤 없애기', c: S => S.size >= 6 && S.amount > .35 && S.amount < .65 },
  ],
  now: S => ({ Amount: fmt(S.amount, 2), EdgeWidth: fmt(S.edge, 3), NoiseScale: fmt(S.size, 1), width: fmt(width(S), 3) }),
  calc: S => { const a = S.amount, b = a + width(S); return `<div>노이즈 값 n에 따라 칠하는 방법</div><div>n &lt; <b>${fmt(a, 2)}</b>: 버림</div>${chip(EDGE, `${fmt(a, 2)} ≤ n &lt; ${fmt(b, 3)}: 테두리 색`)}${chip(BASE, `${fmt(b, 3)} ≤ n: 원래 색`)}`; },
});
