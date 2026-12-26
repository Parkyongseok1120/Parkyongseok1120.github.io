// 장 목록. 장 하나는 chapters/<id>.js 파일 하나이고, 순서와 묶음은 여기서 정한다.
// 파일이 아직 없는 장은 목록에 나오지 않지만 번호는 자리를 지킨다. 장 파일의 칸은 src/lab/chapters/index.js 의 설명과 같고 아래 칸을 더 쓴다.
//   predict   { q, o, a, why, to }  첫 단계 앞의 예측. to 는 예측할 때 보여 줄 값
//   terms     이 장에서 새로 풀어 주는 이름. ../glossary.js 에 있어야 한다
//   math      먼저 볼 Visual GameMath 장
//   now(이름) 이름 풀이의 "지금 값", look(이름) "그림에서 보기", home() 보는 방향까지 처음으로
const mods = import.meta.glob(['./*.js', '!./index.js'], { eager: true, import: 'default' });

const PLAN = [
  ['셰이더 읽기', ['pixel', 'shape', 'flow']],
  ['공간', ['space', 'normal']],
  ['빛', ['lambert', 'specular', 'fresnel']],
  ['텍스처', ['uv', 'worlduv', 'mip', 'srgb', 'nmap', 'deriv']],
  ['머티리얼', ['pbr', 'unreal', 'instance', 'tile']],
  ['그리는 순서', ['depth', 'deferred', 'lights', 'blend']],
  ['비용', ['gpu', 'memory', 'profile']],
  ['화면 효과', ['hdr', 'bloom']],
  ['이펙트', ['vertex', 'particle', 'luna']],
];
/** 장의 순서와 따로 보는 예제. 문제가 없고 진도에 세지 않는다. 기초는 장보다 먼저, 나머지는 장 다음에 나온다. */
const EXTRA = [
  ['기초 예제', ['uvcolor', 'circle', 'vertexcolor', 'texture', 'diffuse', 'flash']],
  ['공간 예제', ['localpos', 'snow', 'worldtile', 'screentone', 'fog']],
  ['표면과 화면 예제', ['highlight', 'bump', 'glass', 'screenfx']],
  ['응용 예제', ['cel', 'outline', 'rim', 'dissolve', 'wave']],
];
const EXAMPLES = EXTRA.flatMap(([, list]) => list), [basic, ...more] = EXTRA.map(([name, list]) => [name, list.map(id => mods[`./${id}.js`])]);
const ids = PLAN.flatMap(([, list]) => list);
export const TOTAL = ids.length;
export const GROUPS = PLAN.map(([name, list]) => [name, list.map(id => mods[`./${id}.js`]).filter(Boolean)]).filter(([, list]) => list.length);
GROUPS.unshift(basic);
GROUPS.push(...more);
export const CH = GROUPS.flatMap(([, list]) => list);
CH.forEach(c => { c.n = ids.indexOf(c.id) + 1; c.no = `${EXAMPLES.indexOf(c.id) + 1}번`; });

/** 먼저 볼 Visual GameMath 장. 번호가 바뀌면 scripts/check_shader.py 가 알려 준다. */
export const MATH = {
  xform: ['GameMath 6장 행렬과 벡터', '/visual-gamemath/#xform'],
  inverse: ['GameMath 8장 행렬식과 역행렬', '/visual-gamemath/#inverse'],
  trig: ['GameMath 2장 삼각함수', '/visual-gamemath/#trig'],
  vops: ['GameMath 4장 벡터의 연산', '/visual-gamemath/#vops'],
  view: ['GameMath 13장 카메라와 뷰 행렬', '/visual-gamemath/#view'],
  diff: ['GameMath 15장 미분', '/visual-gamemath/#diff'],
};
