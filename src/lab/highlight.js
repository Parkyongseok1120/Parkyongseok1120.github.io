// C++ 코드에 색을 입힌다. 주석, 문자열, 전처리기, 숫자, 예약어, 형식, 함수 이름만 구분한다.
const KW = 'alignas|auto|bool|break|case|class|const|constexpr|continue|default|do|double|else|enum|explicit|false|float|for|if|inline|int|long|namespace|new|noexcept|nullptr|operator|private|public|return|short|sizeof|static|static_cast|std|struct|switch|template|this|true|typename|uint32|int32|uint8|unsigned|using|void|while';
// 언리얼 코드는 접두사로 형식을 알아보고, 직접 구현한 코드는 거기서 만든 형식의 이름만 찾는다
const UE = '[FTUAEI][A-Z]\\w+', OWN = 'Vec[23]|Mat[234]?|Complex|Quat|Euler|Axes|Camera|Plane|Body|FixedClock|PointMass|Mesh|Traveler';
const re = TY => new RegExp(`(//[^\\n]*|/\\*[\\s\\S]*?\\*/)|("(?:[^"\\\\\\n]|\\\\.)*")|(^[ \\t]*#[^\\n]*)|\\b(\\d[\\d.']*(?:e[+-]?\\d+)?f?)(?!\\w)|\\b(${KW})\\b|\\b(${TY})\\b|\\b([A-Za-z_]\\w*)(?=\\()`, 'gm');
const RE = { cpp: re(OWN), ue: re(UE) };
const CL = ['cc', 'cs', 'cp', 'cn', 'ck', 'ct', 'cf'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function highlight(src, lang = 'cpp') {
  let out = '', at = 0;
  for (const m of src.matchAll(RE[lang])) {
    const k = CL[m.slice(1).findIndex((x) => x !== undefined)];
    out += esc(src.slice(at, m.index)) + `<span class="${k}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + esc(src.slice(at));
}
