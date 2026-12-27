// 직접 써 보기 5. 깃발 흔들기. 픽셀 대신 꼭짓점을 옮긴다.
import { fmt } from '../../lab/engine.js';
import { writing } from '../writing.js';
import { panel } from '../mesh.js';
import { port } from '../hlsl.js';
import src from '../code/wflag.hlsl?raw';

export default writing({
  id: 'wflag', src, mesh: panel(32), kind: 'vs', paint: port(src.replace(/float3 Move\([\s\S]*?\n\}/, '')),
  short: '깃발',
  title: '깃발 직접 쓰기',
  lead: `이번에는 버텍스 셰이더입니다. 꼭짓점을 앞뒤로 옮겨서 왼쪽이 묶인 깃발을 흔듭니다.`,
  terms: ['posOS', 'Amplitude', 'Frequency', 'Speed', 'Time', 'sin'],
  start: `float3 p = v.posOS;\nreturn p;`,
  use: [['v.posOS', 'float3', '꼭짓점의 위치. x가 앞뒤, z가 위아래입니다'], ['v.uv', 'float2', '왼쪽 끝이 0, 오른쪽 끝이 1입니다'], ['Amplitude', 'float', '흔들리는 폭'], ['Frequency', 'float', '물결의 개수를 정하는 값'], ['Speed', 'float', '빠르기'], ['Time', 'float', '지난 시간']],
  params: [['amp', 'Amplitude', 0, .6, .01], ['freq', 'Frequency', 2, 14, .1], ['speed', 'Speed', 0, 5, .1], ['time', 'Time', 0, 6, .01]],
  uniforms: S => ({ Amplitude: S.amp, Frequency: S.freq, Speed: S.speed, Time: S.time }),
  tests: [{ amp: .35, freq: 7, time: 0 }, { amp: .35, freq: 7, speed: 3, time: 1 }, { amp: .5, freq: 4, time: .4 }],
  view: { dist: 4, yaw: 48, pitch: 20 }, ground: null, play: () => ({ ms: 6000, lin: true, at: u => ({ time: 6 * u }) }), state: { amp: .35, freq: 7, speed: 3, time: 0 },
  story: [
    { h: '무엇을 옮길까', t: `모양이 바뀌므로 색이 아니라 자리를 고칩니다. 깃발은 앞뒤로 흔들리니 바꿀 칸은 p.x 하나입니다.` },
    { h: '물결 만들기', t: `가로 자리마다 다른 값을 {{sin}}에 넣어야 물결이 됩니다. v.uv.x에 Frequency를 곱해서 넣고, 결과를 p.x에 더합니다. 폭은 Amplitude를 곱해 정합니다.` },
    { h: '흐르게 하기', t: `sin 안에 Time과 Speed를 곱한 값을 더합니다. [재생]을 누르면 두 깃발이 같이 움직여야 합니다.` },
    { h: '왼쪽 묶기', t: `지금은 묶인 쪽도 흔들립니다. 왼쪽이 0이고 오른쪽이 1인 값을 하나 더 곱하면 됩니다. v.uv.x가 바로 그 값입니다.` },
  ],
  why: [['꼭짓점이 많아야 하는 이유', `이 판은 가로세로 32칸으로 나뉘어 있습니다. 네 꼭짓점뿐인 판이라면 같은 코드로도 물결이 나오지 않습니다.`]],
  uses: [['깃발과 천', '묶인 쪽은 두고 끝으로 갈수록 크게 흔듭니다.'], ['물고기', '머리는 두고 꼬리로 갈수록 크게 흔듭니다.']],
  mistakes: ['p.x = 로 덮어씁니다. 원래 위치가 사라지므로 +=로 더합니다.', 'Time만 sin에 넣습니다. 깃발 전체가 한 덩어리로 앞뒤로 움직입니다.'],
  now: S => ({ Amplitude: fmt(S.amp, 2), Frequency: fmt(S.freq, 1), Speed: fmt(S.speed, 1), Time: fmt(S.time, 2) }),
});
