// C++, HLSL, GLSL 코드에 색을 입힌다. 주석, 문자열, 전처리기, 숫자, 예약어, 형식, 함수 이름만 구분한다.
const CPP = 'alignas|auto|bool|break|case|class|const|constexpr|continue|default|do|double|else|enum|explicit|false|float|for|if|inline|int|long|namespace|new|noexcept|nullptr|operator|private|public|return|short|sizeof|static|static_cast|std|struct|switch|template|this|true|typename|uint32|int32|uint8|unsigned|using|void|while';
// 언리얼 코드는 접두사로 형식을 알아보고, 직접 구현한 코드는 거기서 만든 형식의 이름만 찾는다
const UE = '[FTUAEI][A-Z]\\w+', OWN = 'Vec[23]|Mat[234]?|Complex|Quat|Euler|Axes|Camera|Plane|Body|FixedClock|PointMass|Mesh|Traveler';
// 셰이더는 float3 이나 vec3 처럼 이름이 정해진 형식을 찾는다. 콜론 뒤의 시맨틱도 형식과 같은 색으로 쓴다
const HK = 'break|case|cbuffer|const|continue|discard|do|else|false|flat|for|if|in|inout|layout|location|out|precision|highp|mediump|register|return|static|struct|switch|true|uniform|void|while';
const HT = '(?:float|half|int|uint|bool)(?:[1-4](?:x[1-4])?)?|[iub]?vec[2-4]|mat[2-4]|Texture2D|TextureCube|SamplerState|sampler2D|samplerCube|SV_\\w+|POSITION|NORMAL|TANGENT|TEXCOORD\\d|COLOR\\d?';
const re = (TY, KW = CPP) => new RegExp(`(//[^\\n]*|/\\*[\\s\\S]*?\\*/)|("(?:[^"\\\\\\n]|\\\\.)*")|(^[ \\t]*#[^\\n]*)|\\b(\\d[\\d.']*(?:e[+-]?\\d+)?f?)(?!\\w)|\\b(${KW})\\b|\\b(${TY})\\b|\\b([A-Za-z_]\\w*)(?=\\()`, 'gm');
const RE = { cpp: re(OWN), ue: re(UE), hlsl: re(HT, HK), glsl: re(HT, HK) };
const CL = ['cc', 'cs', 'cp', 'cn', 'ck', 'ct', 'cf'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** 이름 풀이가 있는 이름을 단추로 바꾼다. Tab 키로는 같은 이름의 첫 번째에만 멈춘다. */
const link = (s, cls, nm, seen) => s.replace(/[A-Za-z_]\w*/g, (w) => { if (!nm.has(w)) return cls ? `<span class="${cls}">${w}</span>` : w; const first = !seen.has(w); seen.add(w); return nm.html(w, cls, first); });

/** nm(이름 풀이)을 넘기면 줄마다 .ln 으로 감싸고 이름을 누를 수 있게 한다. */
export function highlight(src, lang = 'cpp', nm = null) {
  if (nm) {
    const seen = new Set(); let out = '', at = 0;
    for (const m of src.matchAll(RE[lang])) {
      const k = CL[m.slice(1).findIndex((x) => x !== undefined)];
      out += link(esc(src.slice(at, m.index)), '', nm, seen) + ('ck ct cf'.includes(k) ? link(m[0], k, nm, seen) : `<span class="${k}">${esc(m[0])}</span>`);
      at = m.index + m[0].length;
    }
    return (out + link(esc(src.slice(at)), '', nm, seen)).split('\n').map((l) => `<span class="ln">${l}\n</span>`).join('');
  }
  let out = '', at = 0;
  for (const m of src.matchAll(RE[lang])) {
    const k = CL[m.slice(1).findIndex((x) => x !== undefined)];
    out += esc(src.slice(at, m.index)) + `<span class="${k}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + esc(src.slice(at));
}
