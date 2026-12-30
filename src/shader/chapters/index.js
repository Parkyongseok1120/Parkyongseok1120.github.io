// 장 목록. 장 하나는 chapters/<id>.js 파일 하나이고, 순서와 묶음은 여기서 정한다.
// 파일이 아직 없는 장은 목록에 나오지 않지만 번호는 자리를 지킨다. 장 파일의 칸은 src/lab/chapters/index.js 의 설명과 같고 아래 칸을 더 쓴다.
//   predict   { q, o, a, why, to }  첫 단계 앞의 예측. to 는 예측할 때 보여 줄 값
//   terms     이 장에서 새로 풀어 주는 이름. ../glossary.js 에 있어야 한다
//   math      먼저 볼 Visual GameMath 장
//   now(이름) 이름 풀이의 "지금 값", look(이름) "그림에서 보기", home() 보는 방향까지 처음으로
const mods = import.meta.glob(['./*.js', '!./index.js'], { eager: true, import: 'default' });

/**
 * 처음 배우는 사람이 볼 순서. 큰 제목마다 작은 묶음이 있고, 앞에 나온 것만 알면 읽을 수 있는 자리에 둔다.
 * + 가 붙은 것은 처음 계획한 30장에 없던 예제이다. 화면에서는 구분하지 않는다. 문제(quiz)가 있는 것만 목록에 표시한다.
 */
const PLAN = {
  '픽셀 셰이더': [
    ['처음 보기', ['+draw', 'pixel', '+uvcolor', '+pixelgrid']],
    ['값과 색', ['+inputs', '+channel', '+colormath']],
    ['모양 그리기', ['+cut', '+circle', 'shape', '+combine', '+aspect', '+repeat']],
    ['색 움직이기', ['+motion', '+flash', '+oneline']],
  ],
  '버텍스 셰이더': [
    ['꼭짓점에서 픽셀로', ['+vinput', 'flow', '+vertexcolor', '+percalc']],
    ['꼭짓점 움직이기', ['+vmove', '+vspin', '+vcount', '+vsway', '+vline']],
  ],
  '렌더링 파이프라인': [
    ['물체 하나를 그리는 순서', ['+pipe', '+cull', '+zbuffer']],
    ['한 프레임을 만드는 순서', ['+frame']],
  ],
  '코드 읽는 법': [
    ['문법 읽기', ['+rfile', '+rsym', '+rtype', '+rcall']],
    ['흐름 읽기', ['+rname', '+rexpr', '+rback', '+rfull']],
  ],
  '생각하고 구현하는 법': [
    ['만드는 순서', ['+think', '+build', '+fixbug']],
    ['직접 써 보기', ['+wstripe', '+wring', '+wbar', '+wrim', '+wflag', '+wholo']],
  ],
  '물체 그리기': [
    ['공간', ['+localpos', 'space', 'normal', '+snow', '+fog', '+screentone']],
    ['빛', ['lambert', '+diffuse', 'specular', '+highlight', 'fresnel', '+rim', '+cel']],
    ['텍스처', ['uv', '+texture', 'worlduv', '+worldtile', 'mip', 'srgb', 'nmap', '+bump', 'deriv']],
    ['반사와 결', ['+mirror', '+matcap', '+hair']],
    ['머티리얼', ['pbr', 'unreal', 'instance', 'tile']],
    ['그리는 순서', ['depth', '+outline', 'deferred', 'lights', 'blend', '+glass']],
    ['비용', ['gpu', 'memory', 'profile']],
    ['화면 효과', ['+screenfx', 'hdr', 'bloom']],
    ['이펙트', ['+dissolve', '+shield', '+flame', 'vertex', '+wave', 'particle', 'luna']],
  ],
};
const LIST = Object.entries(PLAN).flatMap(([part, list]) => list.map(([name, ids]) => [name, ids, part]));
const ids = LIST.flatMap(([, list]) => list).filter(id => id[0] !== '+');
/** [묶음, 장, 큰 제목] */
export const GROUPS = LIST.map(([name, list, part]) => [name, list.map(id => mods[`./${id.replace('+', '')}.js`]).filter(Boolean), part]).filter(([, list]) => list.length);
export const CH = GROUPS.flatMap(([, list]) => list);
CH.forEach(c => { c.n = ids.indexOf(c.id) + 1; });

/** 먼저 볼 Visual GameMath 장. 번호가 바뀌면 scripts/check_shader.py 가 알려 준다. */
export const MATH = {
  xform: ['GameMath 8장 행렬과 벡터', '/visual-gamemath/#xform'],
  inverse: ['GameMath 10장 행렬식과 역행렬', '/visual-gamemath/#inverse'],
  trig: ['GameMath 4장 삼각함수', '/visual-gamemath/#trig'],
  vops: ['GameMath 6장 벡터의 연산', '/visual-gamemath/#vops'],
  affine: ['GameMath 11장 아핀 공간', '/visual-gamemath/#affine'],
  proj: ['GameMath 16장 투영과 절두체', '/visual-gamemath/#proj'],
  view: ['GameMath 15장 카메라와 뷰 행렬', '/visual-gamemath/#view'],
  diff: ['GameMath 17장 미분', '/visual-gamemath/#diff'],
};
