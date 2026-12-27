// 화면에 보여 주는 HLSL 을 브라우저가 실행하는 GLSL 로 바꾼다. 읽기와 쓰기 연습이 같은 글을 보여 주고 실행하려고 쓴다.
// 이 페이지의 .hlsl 이 쓰는 문법만 다룬다. 버텍스 셰이더는 code/common.vert 를 쓰고 픽셀 셰이더와 거기서 부르는 함수만 바꾼다.
const DEFINE = `#define float2 vec2
#define float3 vec3
#define float4 vec4
#define lerp mix
#define frac fract
#define fmod mod
#define atan2 atan
#define ddx dFdx
#define ddy dFdy
#define saturate(x) clamp(x, 0.0, 1.0)
#define mul(a, b) ((a) * (b))
`;
/** 버텍스 셰이더가 넘긴 값 가운데 이름이 같은 것을 채운다. */
const FROM = { posCS: 'gl_FragCoord', posOS: 'localPos', posWS: 'posWS_', normalWS: 'normalWS_', uv: 'meshUV' };
const VARY = 'in vec3 localPos;\nin vec3 posWS;\nin vec3 normalWS;\nin vec2 meshUV;\n';

/** 숫자와 형식처럼 GLSL 이 더 엄격한 곳을 맞춘다. 줄의 수는 바꾸지 않는다. */
export const body = s => s
  .replace(/\r/g, '').replace(/\/\/[^\n]*/g, '')
  .replace(/(?<![\w.])(\d+\.?\d*|\.\d+)f\b/g, '$1')
  .replace(/(?<![\w.[])(\d+)(?![\w.\]])/g, '$1.0')
  .replace(/#line 1\.0/g, '#line 1')
  .replace(/\bhalf([234]?)\b/g, 'float$1')
  .replace(/\bfloat([234])(\s+\w+\s*=\s*)(-?[\d.]+)(\s*;)/g, 'float$1$2float$1($3)$4');

/** at 에서 시작하는 { } 의 끝 다음 자리 */
function close(s, at) { let n = 0; for (let i = s.indexOf('{', at); i < s.length; i++) { if (s[i] === '{') n++; if (s[i] === '}' && !--n) return i + 1; } return s.length; }

/** .hlsl 한 장을 픽셀 셰이더의 GLSL 로 바꾼다. */
export function port(src) {
  let s = src.replace(/\r/g, ''), uni = '';
  for (let m; (m = /cbuffer\s+\w+[^{]*\{/.exec(s));) {
    const end = close(s, m.index), inner = s.slice(m.index + m[0].length, end - 1);
    for (const [, t, names] of inner.matchAll(/^\s*(float[234]?)\s+([\w\s,]+);/gm)) uni += `uniform ${t} ${names};\n`;
    s = s.slice(0, m.index) + s.slice(end).replace(/^\s*;/, '');
  }
  const cut = re => { const m = re.exec(s); if (m) s = s.slice(0, m.index) + s.slice(close(s, m.index)).replace(/^\s*;/, ''); };
  cut(/struct\s+VSInput\b/); cut(/VSOutput\s+VSMain\s*\(/);
  const out = /struct\s+VSOutput\s*\{([^}]*)\}/.exec(s)[1], fields = [...out.matchAll(/^\s*float[234]?\s+(\w+)/gm)].map(m => m[1]);
  s = body(s).replace(/\s*:\s*(SV_\w+|TEXCOORD\w*|POSITION|NORMAL)\b/g, '');
  return `#version 300 es\nprecision highp float;\n${DEFINE}${VARY}out vec4 result_;\n${uni}#define posWS_ posWS\n#define normalWS_ normalWS\n${s}
void main()
{
    VSOutput i;
${fields.map(f => `    i.${f} = ${FROM[f]};`).join('\n')}
    result_ = PSMain(i);
}
`;
}

const OPEN = /^[ \t]*\/\/ >>> 여기에 쓰기[^\n]*\n/m, SHUT = /^[ \t]*\/\/ <<<[^\n]*$/m;
/** 연습의 .hlsl 에서 직접 쓸 부분을 꺼낸다. 앞의 들여쓰기 네 칸은 뺀다. */
export function blank(src) {
  const s = src.replace(/\r/g, ''), a = OPEN.exec(s), b = SHUT.exec(s);
  return s.slice(a.index + a[0].length, b.index).replace(/^ {4}/gm, '').trimEnd();
}
/** 직접 쓴 글을 .hlsl 의 빈칸에 넣는다. #line 이 있어서 오류의 줄 번호가 직접 쓴 글의 줄과 같다. */
export function fill(src, text) {
  const s = src.replace(/\r/g, ''), a = OPEN.exec(s), b = SHUT.exec(s);
  return `${s.slice(0, a.index)}\n#line 1\n${text.replace(/#/g, ' ')}\n;${s.slice(b.index)}`;
}
/** 버텍스 셰이더 연습. Move 함수가 돌려준 자리를 쓴다. */
export function portMove(src) {
  let s = src.replace(/\r/g, ''), uni = '';
  for (let m; (m = /cbuffer\s+\w+[^{]*\{/.exec(s));) {
    const end = close(s, m.index), inner = s.slice(m.index + m[0].length, end - 1);
    for (const [, t, names] of inner.matchAll(/^\s*(float[234]?)\s+([\w\s,]+);/gm)) uni += `uniform ${t} ${names};\n`;
    s = s.slice(0, m.index) + s.slice(end).replace(/^\s*;/, '');
  }
  const m = /float3\s+Move\s*\(/.exec(s), move = s.slice(m.index, close(s, m.index));
  return `#version 300 es\n${DEFINE}uniform mat4 World, View, Proj;\n${uni}layout(location = 0) in vec3 posOS;\nlayout(location = 1) in vec3 normalOS;\nlayout(location = 2) in vec2 uv;\nout vec3 localPos;\nout vec2 meshUV;\nout vec3 posWS;\nout vec3 normalWS;\nstruct VSInput { vec3 posOS; vec3 normalOS; vec2 uv; };
${body(move)}
void main()
{
    VSInput v; v.posOS = posOS; v.normalOS = normalOS; v.uv = uv;
    vec4 p = World * vec4(Move(v), 1.0);
    gl_Position = Proj * (View * p); localPos = posOS; meshUV = uv; posWS = p.xyz; normalWS = normalOS;
}
`;
}

/** 자주 만나는 오류를 고치는 말로 바꾼다. log 는 드라이버가 준 글이다. */
export function hint(log, text) {
  if (/\b(for|while|do)\b/.test(text)) return '이 연습에서는 반복문을 쓰지 않습니다.';
  const name = /'([A-Za-z_]\w*)' : undeclared identifier/.exec(log)?.[1];
  if (name) return `${name}이라는 이름을 찾을 수 없습니다. 철자와 대문자를 확인하고, 처음 쓰는 이름이면 앞에 float 같은 형식을 적습니다.`;
  if (/no matching overloaded function/.test(log)) return `${/'(\w+)' : no matching/.exec(log)?.[1] ?? '함수'}에 넣은 값의 개수나 칸 수가 맞지 않습니다.`;
  if (/vector field selection|illegal vector|field selection requires/.test(log)) return '점 뒤에 적은 칸이 그 값에 없습니다. float2에는 x와 y만 있습니다.';
  if (/return.*(match|type|convert)|convert.*return/i.test(log)) return '내보내는 값의 칸 수가 맞지 않습니다. 색은 float4(색, 1)처럼 네 칸으로 적습니다.';
  if (/cannot convert|dimension mismatch|wrong operand/.test(log)) return '칸 수가 다른 값을 넣었습니다. float3 자리에는 숫자 세 개가 필요합니다.';
  if (/return|does not return/.test(log) && !/\breturn\b/.test(text)) return '마지막에 return이 필요합니다.';
  if (/redefinition/.test(log)) return '같은 이름을 두 번 만들었습니다. 두 번째부터는 앞의 float을 뺍니다.';
  if (/syntax error/.test(log)) return '문법이 맞지 않습니다. 이 줄이나 바로 윗줄에 세미콜론과 괄호가 있는지 확인합니다.';
  return '이 줄에서 멈췄습니다. 바로 앞에 고친 곳부터 확인합니다.';
}
