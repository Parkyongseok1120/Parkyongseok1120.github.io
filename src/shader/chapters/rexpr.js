// 코드 읽는 법. 괄호가 겹친 식을 안쪽부터 읽는다.
import { fmt, D2R } from '../../lab/engine.js';
import { reading } from '../reading.js';
import { ball } from '../mesh.js';
import src from '../code/rexpr.hlsl?raw';

const step = S => { const d = Math.cos(S.angle * D2R), f = Math.max(0, Math.min(1, d)); return { d, f, m: f * S.power, r: f * S.power + S.ambient }; };
export default reading({
  id: 'rexpr', src, part: 'float4 PSMain',
  short: '긴 식 읽기',
  title: '괄호는 안쪽부터',
  lead: `괄호가 여러 번 겹친 줄은 가장 안쪽부터 읽습니다. 한 겹마다 이름을 붙이면 여러 줄의 쉬운 코드가 됩니다.`,
  terms: ['normalize', 'dot', 'saturate', 'Strength', 'Ambient'],
  pics: [['out', '이 코드가 그린 그림']], mesh: ball(),
  choices: [['show', '화면에 볼 값', [['', '결과'], ['n', 'N'], ['d', 'facing'], ['f', 'front'], ['s', 'same']]]],
  show: { n: 'N * 0.5 + 0.5', d: 'float3(facing, facing, facing)', f: 'float3(front, front, front)', s: 'float3(same, same, same)' },
  params: [['power', 'Strength', 0, 1.5, .01], ['ambient', 'Ambient', 0, .6, .01], ['angle', '표면과 빛 사이의 각도', 0, 180, 1, '°']],
  uniforms: S => ({ BaseColor: [.95, .58, .32], Strength: S.power, Ambient: S.ambient }),
  view: { dist: 3.6, yaw: 0, pitch: 18 }, ground: null, play: () => null,
  state: { power: .8, ambient: .2, angle: 60 },
  lines: [
    ['float light =', '노멀의 길이를 맞추고, 빛의 방향과 비교하고, 음수를 0으로 바꾸고, 세기를 곱하고, 기본 밝기를 더합니다.'],
    ['float facing = dot(N, LightDir);', '두 방향을 비교합니다. 마주 보면 1, 직각이면 0, 등지면 −1입니다.'],
    ['float front = saturate(facing);', '음수를 0으로 바꿉니다. 빛을 등진 면이 모두 0이 됩니다.'],
    ['float same = front * Strength + Ambient;', '곱하기를 먼저 하고 더하기를 나중에 합니다.'],
    ['float3 color = BaseColor * light;', '물체의 색에 밝기를 곱합니다.'],
  ],
  find: [['음수를 0으로 바꾸는 줄 누르기', 'float front'], ['한 줄로 쓴 긴 식 누르기', 'float light']],
  missions: [{ t: '빛을 등진 각도를 넣고 facing이 음수인지 보기', c: S => S.angle > 95 }],
  story: [
    { h: '괄호 짝 맞추기', t: `이 줄에는 괄호가 세 겹 있습니다. 함수 이름을 바깥부터 읽으면 saturate, dot, normalize입니다. 실행은 반대로 가장 안쪽의 normalize부터 됩니다.`, to: { hi: 'float light =', show: '' } },
    { h: '가장 안쪽', t: `normalize(i.normalWS)만 떼어 읽습니다. 노멀의 길이를 1로 맞춘 값이고, 여기에 N이라는 이름을 붙이면 다음부터 짧게 읽을 수 있습니다.`, to: { hi: 'float light = ;; float3 N', show: 'n' } },
    { h: '한 겹 밖으로', t: `안쪽을 N으로 바꾸면 dot(N, LightDir)가 남습니다. 두 방향을 비교한 숫자 하나입니다. 색으로 보면 빛을 마주 보는 쪽이 밝습니다.`, to: { hi: 'float light = ;; float facing', show: 'd' } },
    { h: '한 겹 더 밖으로', t: `{{saturate}}가 0보다 작은 값을 0으로, 1보다 큰 값을 1로 바꿉니다. 화면에는 음수도 검게 나와서 앞 단계와 똑같아 보입니다. 다음에 더하기를 하면 차이가 나타납니다.`, to: { hi: 'float light = ;; float front', show: 'f' } },
    { h: '곱하기와 더하기', t: `괄호가 끝나면 곱하기를 먼저, 더하기를 나중에 합니다. {{Strength}}가 밝기의 폭을 정하고 {{Ambient}}가 전체를 들어 올립니다.`, to: { hi: 'float light = ;; float same', show: 's', ambient: 0 }, then: { ambient: .35 } },
    { h: '나누어 쓰기', t: `두 가지는 결과가 같습니다. 남의 코드가 한 줄에 몰려 있으면 이렇게 이름을 붙여 나누어 적어 봅니다. 중간 값을 화면에서 볼 수도 있습니다.`, to: { hi: 'float light = ;; float3 N >> float same', show: '' } },
  ],
  why: [
    ['느려지지 않을까', `이름을 붙여 나누어도 속도는 거의 같습니다. 컴파일러가 필요 없는 이름을 정리합니다. 읽기 쉬운 쪽으로 적으면 됩니다.`],
    ['계산하는 순서', `괄호가 가장 먼저이고, 곱하기와 나누기, 더하기와 빼기, 비교 순서입니다. 헷갈리면 괄호를 더 적어도 됩니다.`],
  ],
  uses: [['예제 코드 읽기', '인터넷의 셰이더는 한 줄에 몰아 쓴 것이 많아서 나누어 적으면 이해가 빠릅니다.'], ['값 확인하기', '이름을 붙이면 그 값만 화면에 내보낼 수 있습니다.']],
  mistakes: ['왼쪽부터 차례로 읽습니다. 함수가 겹치면 가장 안쪽이 먼저입니다.', 'front * Strength + Ambient를 Strength + Ambient부터 계산합니다. 곱하기가 먼저입니다.'],
  now: S => { const v = step(S); return { dot: fmt(v.d, 2), saturate: fmt(v.f, 2), Strength: fmt(S.power, 2), Ambient: fmt(S.ambient, 2) }; },
  calc: S => { const v = step(S); return `<div>각도가 ${Math.round(S.angle)}°인 픽셀</div><div>dot(N, LightDir) = <b>${fmt(v.d, 2)}</b></div><div>saturate(${fmt(v.d, 2)}) = <b>${fmt(v.f, 2)}</b></div><div>${fmt(v.f, 2)} × ${fmt(S.power, 2)} = <b>${fmt(v.m, 2)}</b></div><div>${fmt(v.m, 2)} + ${fmt(S.ambient, 2)} = <b>${fmt(v.r, 2)}</b></div>`; },
});
