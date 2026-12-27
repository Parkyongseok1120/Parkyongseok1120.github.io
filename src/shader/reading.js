// 코드를 크게 놓고 읽는 장의 틀. 왼쪽이 코드, 오른쪽이 그 코드가 그린 그림이다. 그림은 보여 주는 HLSL 을 그대로 바꿔서 그린다(hlsl.js).
// 줄을 누르면 아래에 읽는 법이 나오고, 이름을 누르면 같은 이름이 모두 표시된다.
import { $ } from '../lab/engine.js';
import { highlight } from '../lab/highlight.js';
import { example } from './example.js';
import { port } from './hlsl.js';
import vs from './code/common.vert?raw';

/** 어느 셰이더에나 나오는 줄의 읽는 법. 장의 lines 에 없으면 여기에서 찾는다. */
export const COMMON = [
  ['cbuffer Object', '물체마다 바뀌는 값을 받는 자리입니다. 값은 CPU가 넣습니다. register(b0)은 0번 칸이라는 뜻입니다.'],
  ['cbuffer Camera', '카메라의 값을 받는 자리입니다. 한 화면을 그리는 동안 모든 물체가 같은 값을 씁니다.'],
  ['cbuffer Light', '빛의 값을 받는 자리입니다.'],
  ['cbuffer Material', '머티리얼에서 정한 색과 숫자를 받는 자리입니다. 바깥에서 바꿀 수 있는 값은 거의 여기에 있습니다.'],
  ['float4x4 World;', '물체를 월드에 놓는 행렬입니다. 숫자가 네 줄 네 칸 들어 있습니다.'],
  ['float4x4 NormalMatrix;', '노멀을 월드 기준으로 바꾸는 행렬입니다.'],
  ['float4x4 View;', '월드의 위치를 카메라에서 잰 위치로 바꾸는 행렬입니다.'],
  ['float4x4 Proj;', '카메라에서 잰 위치를 화면에 놓을 위치로 바꾸는 행렬입니다.'],
  ['float3 CameraPos;', '카메라가 있는 자리입니다. 숫자 세 개입니다.'],
  ['float3 LightDir;', '표면에서 빛으로 가는 방향입니다. 숫자 세 개입니다.'],
  ['float3 BaseColor;', '물체의 색입니다. 빨강, 초록, 파랑이 하나씩 들어 있습니다.'],
  ['float3 RimColor;', '테두리에 칠할 색입니다.'], ['float3 ShadowColor;', '그늘에 칠할 색입니다.'], ['float3 BorderColor;', '바깥 테두리의 색입니다.'],
  ['float3 ColorA;', '첫 번째 색입니다.'], ['float3 ColorB;', '두 번째 색입니다.'], ['float3 CircleColor;', '원의 색입니다.'], ['float3 BackColor;', '바탕의 색입니다.'],
  ['float RimPower;', '테두리를 얼마나 가늘게 할지 정하는 숫자입니다.'], ['float Ambient;', '빛을 받지 않는 곳의 밝기입니다.'], ['float Times;', '반복할 횟수입니다.'], ['float Speed;', '움직이는 빠르기입니다.'], ['float Time;', '게임이 시작된 뒤 지난 시간입니다. 매 프레임 바뀝니다.'],
  ['float Width;', '폭입니다.'], ['float Radius;', '원의 반지름입니다.'], ['float Strength;', '빛의 세기입니다.'],
  ['struct VSInput', '꼭짓점 하나에 들어 있는 값의 목록입니다. 메시에 저장된 값입니다.'],
  ['struct VSOutput', '버텍스 셰이더가 픽셀 셰이더에 넘길 값의 목록입니다.'],
  ['float3 posOS :', '꼭짓점의 위치입니다. 콜론 뒤의 POSITION은 메시에서 위치를 가져오라는 이름표입니다.'],
  ['float3 normalOS :', '꼭짓점의 노멀입니다. NORMAL이라는 이름표로 메시에서 가져옵니다.'],
  ['float4 posCS :', '화면에 놓을 위치입니다. SV_Position은 GPU가 직접 읽는 자리라는 이름표입니다.'],
  ['float2 uv :', '표면의 자리입니다. TEXCOORD0은 0번 칸으로 주고받는다는 이름표입니다.'],
  ['float3 posWS :', '월드에서 잰 위치입니다. 픽셀 셰이더에는 섞인 값이 들어옵니다.'],
  ['float3 normalWS :', '월드 기준의 노멀입니다. 픽셀 셰이더에는 섞인 값이 들어옵니다.'],
  ['VSOutput VSMain(VSInput v)', '꼭짓점마다 실행되는 함수입니다. v를 받아서 VSOutput을 돌려줍니다.'],
  ['VSOutput o;', '내보낼 값을 담을 빈 묶음을 만듭니다.'],
  ['float4 p = mul(World', '꼭짓점의 위치를 월드 기준으로 바꿔서 p에 담습니다.'],
  ['o.posCS = mul(Proj, mul(View, p))', '월드의 위치에 View와 Proj를 차례로 곱해서 화면의 자리를 구합니다.'],
  ['o.posCS =', '위치에 World, View, Proj를 차례로 곱해서 화면의 자리를 구합니다. 오른쪽 안쪽부터 곱합니다.'],
  ['o.posWS =', 'p의 앞 세 칸만 꺼내서 픽셀로 넘깁니다.'],
  ['o.normalWS =', '노멀을 월드 기준으로 바꿔서 픽셀로 넘깁니다.'],
  ['o.uv =', 'uv는 바꿀 것이 없어서 그대로 넘깁니다.'],
  ['return o;', '채운 묶음을 내보냅니다.'],
  ['float4 PSMain(VSOutput i) : SV_Target', '픽셀마다 실행되는 함수입니다. i를 받아서 색(float4)을 돌려줍니다. SV_Target은 화면에 쓸 색이라는 이름표입니다.'],
  ['float3 N = normalize(i.normalWS);', '들어온 노멀의 길이를 1로 맞춰서 N에 담습니다.'],
  ['float3 V = normalize(CameraPos - i.posWS);', '카메라에서 이 픽셀의 자리를 빼면 카메라 쪽을 보는 방향이 나옵니다. 길이를 1로 맞춥니다.'],
  ['return float4(color, 1);', 'color 뒤에 불투명도 1을 붙여서 이 픽셀의 색으로 내보냅니다.'],
];
const clean = s => s.replace(/\s+/g, ' ').trim();
/** 색을 입힌 줄에서 이름마다 <i data-w> 를 씌운다. 주석은 그대로 둔다. */
const words = html => { let skip = false; return html.split(/(<[^>]+>|&\w+;)/).map(x => { if (x[0] === '<') { if (x.includes('"cc"')) skip = true; else if (x === '</span>') skip = false; return x; } return skip || x[0] === '&' ? x : x.replace(/[A-Za-z_]\w*/g, w => `<i data-w="${w}">${w}</i>`); }).join(''); };

/**
 * src     .hlsl 의 글
 * part    이 줄부터 보여 준다. 앞의 줄은 코드 탭에서 볼 수 있다
 * lines   [[줄의 앞부분, 읽는 법]] 줄을 누르면 나온다. 주석과 괄호만 있는 줄은 없어도 된다
 * find    [[할 일, 줄의 앞부분]] 맞는 줄을 찾아 누르는 과제
 * show    { 값: 식 } S.show 가 이 값이면 마지막 return 대신 그 식을 색으로 내보낸다
 * 단계의 to 에 적는 것: hi 는 표시할 줄('앞부분' 이나 '첫 줄 >> 끝 줄', 끝 줄에 } 를 적으면 묶음의 끝까지, 여러 곳이면 ' ;; ' 로 나눈다), tok 은 표시할 이름
 */
export function reading({ src, part = '', lines, find = [], show = {}, missions = [], calc, state, apply, ...rest }) {
  const all = src.replace(/\r/g, '').trimEnd().split('\n'), text = part ? all.slice(all.findIndex(l => l.startsWith(part))) : all, flat = text.map(clean);
  const from = (p, at = 0) => { const k = flat.findIndex((l, i) => i >= at && l.startsWith(clean(p))); if (k < 0) throw new Error(`${rest.id}: 코드에 없는 줄 ${p}`); return k; };
  const shut = i => { const e = /^\s*/.exec(text[i])[0] + '}'; return flat.findIndex((l, k) => k >= i && text[k].startsWith(e)); }, runs = on => on.reduce((r, i) => { if (r.at(-1)?.[1] === i - 1) r.at(-1)[1] = i; else r.push([i, i]); return r; }, []).map(([a, b]) => a === b ? a + 1 : `${a + 1}~${b + 1}`).join(', ');
  const spans = hi => hi ? hi.split(' ;; ').flatMap(h => { const [a, b] = h.split(' >> '), i = from(a), j = !b ? i : b === '}' ? shut(i) : from(b, i); return Array.from({ length: j - i + 1 }, (_, k) => i + k); }) : [];
  const note = i => { const k = [...lines, ...COMMON].find(([p]) => flat[i].startsWith(clean(p))); return k ? k[1] : /^\/\//.test(flat[i]) ? '사람이 읽으려고 적은 설명입니다. 두 줄 빗금 뒤는 실행되지 않습니다.' : /^\{/.test(flat[i]) ? '여기부터 한 묶음입니다.' : /^\}/.test(flat[i]) ? '여기까지가 한 묶음입니다.' : ''; };
  const alone = Object.entries(show).map(([k, e]) => ({ vs, fs: port(src.replace(/return float4\([^;]*\);(?![\s\S]*return float4)/, `return float4(${e}, 1);`)), on: S => S.show === k }));
  const ex = example({
    passes: [{ vs, fs: port(src), on: S => !(S.show in show) }, ...alone], hint: '줄을 누르면 읽는 법이, 이름을 누르면 같은 이름이 모두 나옵니다', shapes: [['only', '물체', rest.mesh]],
    ...rest, calc: calc ?? (S => { const i = pickLine(S); return `<div>${i < 0 ? '왼쪽에서 읽을 줄을 누릅니다.' : `${i + 1}번째 줄을 읽고 있습니다.`}</div>`; }),
    missions: [...find.map(([t, p]) => ({ t, c: S => S.sel !== '' && flat[+S.sel].startsWith(clean(p)) })), ...missions], state: { hi: '', sel: '', tok: '', show: '', ...state },
  });
  const pickLine = S => S.sel !== '' ? +S.sel : spans(S.hi)[0] ?? -1;
  const code = highlight(text.join('\n'), 'hlsl').split('\n').map((l, i) => `<span class="ln" data-ln="${i}"><b>${i + 1}</b>${words(l) || ' '}\n</span>`).join('');
  return {
    ...ex, src: { flat, note, spans },
    viz: `<div class="rdr"><pre class="src" tabindex="0" aria-label="코드. 위아래 화살표로 줄을 고릅니다"><code>${code}</code></pre><div class="pic">${ex.viz}<p class="ret" hidden></p></div><div class="did" aria-live="polite"><code></code><p></p></div></div>`,
    apply(S, st) { if (st && 'hi' in st) { S.sel = ''; if (!('tok' in st)) S.tok = ''; } ex.apply.call(this, S, st); apply?.(S, st); },
    init(ch) {
      ex.init.call(ch, ch);
      const S = ch.S, box = $('.rdr .src'), ln = [...box.querySelectorAll('.ln')], draw = ch.render; let was = null;
      const choose = (i, w = '') => { ch.hand(); S.sel = String(i); S.tok = w; ch.up(); };
      box.addEventListener('click', e => { const l = e.target.closest('.ln'); if (l && !String(getSelection())) choose(+l.dataset.ln, e.target.dataset?.w ?? ''); });
      box.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); let i = pickLine(S) + d; while (flat[i] === '') i += d; if (ln[i]) choose(i); });
      ch.render = () => {
        const on = spans(S.hi), me = pickLine(S), key = `${S.hi}|${S.sel}`;
        box.classList.toggle('dim', on.length > 0);
        ln.forEach((l, i) => { l.classList.toggle('on', on.includes(i)); l.classList.toggle('sel', i === me && S.sel !== ''); });
        box.querySelectorAll('[data-w]').forEach(w => w.classList.toggle('same', !!S.tok && w.dataset.w === S.tok));
        const r = $('.rdr .ret'); r.hidden = !show[S.show]; if (show[S.show]) r.innerHTML = `<span>마지막 줄을 바꾼 것</span><code>${highlight(`return float4(${show[S.show]}, 1);`, 'hlsl')}</code>`;
        const n = me < 0 ? '' : note(me), many = S.sel === '' && on.length > 1;
        $('.rdr .did code').innerHTML = me < 0 || many ? '' : highlight(flat[me], 'hlsl'); $('.rdr .did p').textContent = many ? `${runs(on)}번째 줄입니다. 줄을 하나씩 누르면 읽는 법이 나옵니다.` : n;
        if (key !== was) { was = key; const t = ln[me]; if (t) { const a = t.offsetTop, b = ln[on.at(-1) ?? me].offsetTop + t.offsetHeight, h = box.clientHeight; if (S.sel !== '') { if (a < box.scrollTop + 8 || a > box.scrollTop + h - 40) box.scrollTop = a - h / 2; } else box.scrollTop = Math.max(0, b - a > h - 40 ? a - 24 : (a + b - h) / 2); } }
        draw();
      };
    },
  };
}
