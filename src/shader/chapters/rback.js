// 코드 읽는 법. return 에서 시작해 거꾸로 올라가면서 중간 값을 하나씩 화면에 꺼내 본다.
import { fmt } from '../../lab/engine.js';
import { chip } from '../example.js';
import { reading } from '../reading.js';
import { knot } from '../mesh.js';
import src from '../code/rback.hlsl?raw';

const C = { base: [.36, .72, .98], shadow: [.1, .16, .42], rim: [1, .86, .5] };
export default reading({
  id: 'rback', src, part: 'float4 PSMain',
  short: '거꾸로 읽기',
  title: '결과에서 거꾸로 올라가기',
  lead: `마지막 줄에서 시작해 이름이 만들어진 줄로 한 칸씩 올라갑니다. 중간 값을 화면에 꺼내 보면 무엇을 하는 줄인지 눈으로 확인됩니다.`,
  terms: ['light', 'V', 'N', 'RimPower', 'lerp', 'step'],
  pics: [['out', '이 코드가 그린 그림']], mesh: knot(),
  choices: [['show', '화면에 볼 값', [['', 'color'], ['rim', 'rim'], ['base', 'base'], ['band', 'band'], ['light', 'light'], ['n', 'N']]]],
  show: { rim: 'float3(rim, rim, rim)', base: 'base', band: 'float3(band, band, band)', light: 'float3(light, light, light)', n: 'N * 0.5 + 0.5' },
  params: [['around', '빛의 방향', -180, 180, 1, '°'], ['up', '빛의 높이', -30, 80, 1, '°'], ['power', 'RimPower', 1, 8, .1]],
  uniforms: S => ({ BaseColor: C.base, ShadowColor: C.shadow, RimColor: C.rim, RimPower: S.power }),
  view: { dist: 4.4, yaw: -30, pitch: 14 }, ground: null,
  state: { power: 2.5, around: 30, up: 40 },
  lines: [
    ['float light =', '표면이 빛을 마주 보는 정도입니다. 0에서 1 사이로 부드럽게 변합니다.'],
    ['float band = step(0.4, light);', 'light가 0.4보다 크면 1, 작으면 0입니다. 부드러운 밝기가 두 단계로 나뉩니다.'],
    ['float3 base = lerp(ShadowColor, BaseColor, band);', 'band가 0이면 그늘의 색, 1이면 물체의 색을 고릅니다.'],
    ['float rim =', '카메라를 옆으로 비껴 보는 면일수록 1에 가깝습니다. RimPower가 크면 테두리가 가늘어집니다.'],
    ['float3 color = lerp(base, RimColor, rim);', 'rim이 큰 곳일수록 base 대신 테두리 색이 많이 보입니다.'],
  ],
  find: [['밝기를 두 단계로 끊는 줄 누르기', 'float band'], ['카메라 방향을 만드는 줄 누르기', 'float3 V']],
  missions: [{ t: '화면에 볼 값을 바꾸며 중간 값 세 개 보기', c: S => { if (S.show) (S.saw ??= {})[S.show] = 1; return Object.keys(S.saw ?? {}).length > 2; } }],
  story: [
    { h: '마지막 줄부터', t: `return에 쓰인 이름은 color 하나입니다. 그래서 바로 다음 질문은 "color는 어디서 만들었나"입니다. 바로 윗줄에 있습니다.`, to: { hi: 'return float4', tok: 'color', show: '' } },
    { h: '재료 두 개', t: `color는 base와 RimColor를 rim의 비율로 섞은 것입니다. RimColor는 머티리얼의 값이니 찾을 것은 base와 rim 두 개로 줄었습니다.`, to: { hi: 'float3 color', show: '' } },
    { h: 'rim 꺼내 보기', t: `rim만 화면에 내보내면 테두리만 하얗습니다. 식을 다 풀지 않아도 "테두리를 찾는 값"이라는 것을 알 수 있습니다.`, to: { hi: 'float rim', show: 'rim' } },
    { h: 'base 꺼내 보기', t: `base는 두 가지 색으로 나뉜 물체입니다. 어디서 나뉘는지는 band가 정합니다. 이제 band를 찾으러 올라갑니다.`, to: { hi: 'float3 base', tok: 'band', show: 'base' } },
    { h: '밝기까지 도착', t: `band는 light를 0.4에서 자른 것입니다. light는 앞에서 여러 번 본 밝기 계산입니다. 아는 줄이 나오면 거기서 멈춥니다.`, to: { hi: 'float light ;; float band', show: 'light' }, then: { show: 'band' } },
    { h: '한 문장으로 정리', t: `다 읽었으면 자기 말로 한 문장을 만들어 봅니다. "밝기를 두 단계로 칠하고 테두리에 노란 빛을 더한다"입니다. 막히는 곳이 있으면 그 줄이 다시 볼 곳입니다.`, to: { hi: '', show: '' } },
  ],
  why: [
    ['거꾸로 읽는 이유', `위에서부터 읽으면 이 값이 무엇에 쓰일지 모르는 채로 기억해야 합니다. 거꾸로 읽으면 항상 "무엇을 만들려고 필요한 값인지" 알고 봅니다.`],
    ['음수와 1보다 큰 값', `화면에는 0보다 작으면 검정, 1보다 크면 흰색으로만 나옵니다. 방향처럼 음수가 있는 값은 0.5를 곱하고 0.5를 더해서 봅니다.`],
  ],
  uses: [['처음 받은 프로젝트', '머티리얼 그래프도 최종 출력에서 거꾸로 따라가면 같은 방법으로 읽을 수 있습니다.'], ['버그 찾기', '중간 값이 어느 줄부터 이상해지는지 찾습니다.']],
  mistakes: ['모르는 줄이 나오면 멈춥니다. 화면에 꺼내 보고 이름만 붙인 다음 넘어가도 됩니다.', '중간 값을 보려고 코드를 많이 지웁니다. 마지막 return 한 줄만 바꾸면 됩니다.'],
  now: S => ({ RimPower: fmt(S.power, 1) }),
  calc: S => `<div>화면에 나온 값 <b>${{ '': 'color', rim: 'rim', base: 'base', band: 'band', light: 'light', n: 'N * 0.5 + 0.5' }[S.show]}</b></div>${chip(C.base, 'BaseColor')}${chip(C.shadow, 'ShadowColor')}${chip(C.rim, 'RimColor')}`,
});
