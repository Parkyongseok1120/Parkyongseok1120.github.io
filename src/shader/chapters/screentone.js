// 공간 예제. 무늬를 메시의 UV 대신 화면의 픽셀 자리로 찍는다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example } from '../example.js';
import { ball, crate } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/screentone.frag?raw';

const spin = (u, v) => ({ yaw: ((v.yaw + 360 * u + 180) % 360 + 360) % 360 - 180 });

export default example({
  id: 'screentone',
  short: '화면 무늬',
  title: '화면에 붙는 무늬',
  lead: `화면의 픽셀 자리로 점을 찍으면 물체의 모양이나 거리와 상관없이 점의 크기가 똑같아서 만화의 망점처럼 보입니다.`,
  terms: ['SV_Position', 'screenUV', 'ViewSize', 'uv', 'Count', 'UseScreen', 'spot', 'inCell', 'frac'],
  pics: [['uv', '메시의 UV'], ['screen', '화면 위치']],
  shapes: [['ball', '공', ball()], ['crate', '상자', crate()]],
  params: [['count', '점의 수', 10, 80, 1], ['yaw', '회전', -180, 180, 1, '°'], ['dist', '카메라 거리', 3.5, 12, .1], ['around', '빛 방향', -180, 180, 1, '°']],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ PaperColor: [.98, .94, .86], InkColor: [.16, .14, .3], Count: S.count, UseScreen: k === 'screen' ? 1 : 0 }),
  view: { dist: 5, yaw: -30, pitch: 16 },
  play: () => ({ ms: 8000, lin: true, at: spin }),
  state: { count: 40, dist: 5, around: 85, up: 35 },
  story: [
    { h: '메시의 UV로 찍기', t: `점을 {{uv}}로 찍으면 표면에 그려진 것처럼 붙습니다. 공의 위와 아래로 갈수록 점이 찌그러지고 좁아집니다.`, to: { shape: 'ball', count: 40, yaw: 0, dist: 5, around: 85, pic: 'uv' } },
    { h: '화면 위치로 찍기', t: `픽셀 셰이더의 {{SV_Position}}에는 지금 칠하는 픽셀이 화면의 몇 번째인지 들어옵니다. 이 값으로 찍으면 모든 점이 같은 크기의 원입니다.`, to: { shape: 'ball', count: 40, yaw: 0, dist: 5, around: 85, pic: 'screen' } },
    { h: '멀어져도 같은 크기', t: `카메라가 멀어지면 UV로 찍은 점은 물체와 함께 작아집니다. 화면 위치로 찍은 점은 크기가 그대로이고 물체 안에 들어가는 수가 줄어듭니다.`, to: { shape: 'ball', count: 40, yaw: 0, dist: 4, around: 85, pic: 'screen' }, then: { dist: 10 } },
    { h: '돌려도 멈춰 있음', t: `물체를 돌려도 화면 위치의 점은 제자리에 있습니다. 표면에 붙어 있지 않아서 물체가 무늬 뒤에서 움직이는 것처럼 보일 수 있습니다.`, to: { shape: 'crate', count: 30, yaw: 0, dist: 5, around: 150, pic: 'screen' }, then: { yaw: 120 } },
    { h: '밝기를 점의 크기로', t: `어두운 곳일수록 원의 반지름을 키웁니다. 색을 두 개만 써도 멀리서 보면 밝기가 부드럽게 바뀝니다.`, to: { shape: 'ball', count: 60, yaw: 0, dist: 5, around: 0, pic: 'screen' }, then: { around: 120 } },
  ],
  why: [
    ['세로 길이로만 나누는 이유', `가로는 가로 길이로, 세로는 세로 길이로 나누면 둘 다 0~1이 됩니다. 화면은 가로가 더 길어서 원이 옆으로 퍼지므로 한쪽 길이로만 나눕니다.`],
    ['버텍스와 픽셀에서 뜻이 다름', `버텍스 셰이더가 내보낸 SV_Position은 클립 공간의 위치입니다. GPU가 w로 나누고 화면 크기에 맞춰서, 픽셀 셰이더에는 픽셀 자리로 들어옵니다.`],
    ['움직임이 어색할 때', `물체의 원점이 화면에서 있는 자리를 빼면 물체를 옮겨도 무늬가 따라옵니다. 회전은 여전히 따라가지 못합니다.`],
  ],
  uses: [
    ['만화풍 그림자', '그림자에 망점이나 빗금을 넣습니다.'],
    ['디더링', '픽셀을 골라서 버려 반투명처럼 보이게 합니다.'],
    ['화면 효과', '물에 비친 모습이나 열기로 일그러진 화면은 화면 위치로 뒤의 색을 읽습니다.'],
  ],
  mistakes: [
    '픽셀 수를 그대로 씁니다. 해상도가 바뀌면 점의 수와 크기도 바뀝니다.',
    '버텍스 셰이더에서 화면 위치를 나눠 넘깁니다. 원근이 있는 면에서 값이 휘므로 픽셀에서 나눕니다.',
    '점을 너무 촘촘하게 찍습니다. 한 칸이 몇 픽셀보다 작으면 무늬가 얼룩처럼 보입니다.',
  ],
  missions: [
    { t: '카메라 거리를 9 넘게 벌려 두 그림의 점 비교하기', c: S => S.dist > 9 },
    { t: '점의 수를 20 아래로 줄여 큰 망점 만들기', c: S => S.count <= 20 },
    { t: '상자를 90° 넘게 돌려 점이 멈춰 있는지 보기', c: S => S.shape === 'crate' && Math.abs(S.yaw) >= 90 },
  ],
  now: S => ({ Count: fmt(S.count, 0), screenUV: '세로로 0 ~ 1' }),
  calc: S => `<div>화면의 세로를 ${fmt(S.count, 0)}칸으로 나눕니다</div><div>세로가 1080픽셀이면 한 칸은 1080 ÷ ${fmt(S.count, 0)} = <b>${fmt(1080 / S.count, 1)}픽셀</b></div><div>세로가 2160픽셀이면 <b>${fmt(2160 / S.count, 1)}픽셀</b>이라서 화면에서 보이는 크기는 같습니다</div>`,
});
