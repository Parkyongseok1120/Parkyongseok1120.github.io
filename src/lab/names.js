// 이름 풀이. 코드나 설명에 나온 이름을 누르면 그 줄 바로 아래에 뜻을 펼친다. 한 번에 하나만 열린다.
// 이름 하나의 칸: p 나눠 읽기, t 뜻, e 예, f 온 곳, r 범위, sp 공간, look 그림에서 강조할 수 있는지
import { tag } from './compare.js';

/** can 은 지금 장이 그림에서 이름을 강조할 수 있는지 돌려준다. */
export function names({ dict, own, now, look, can }) {
  let btn = null, card = null;
  const forget = () => { btn = card = null; look(''); };
  const close = (back = false) => {
    if (!btn) return;
    const b = btn; card.remove(); b.setAttribute('aria-expanded', 'false'); forget();
    if (back) b.focus();
  };
  const refresh = () => {
    if (!btn) return;
    if (!btn.isConnected) return forget(); // 단계를 넘기면 글을 새로 그려서 칸도 사라진다
    const v = now(btn.dataset.term), e = card.querySelector('[data-now]'); e.hidden = !v; e.querySelector('dd').textContent = v ?? '';
  };
  return {
    has: n => Object.hasOwn(dict, n),
    /** 글 속에 넣는 이름 단추. tab 이 거짓이면 Tab 키로는 멈추지 않는다. */
    html: (n, cls = '', tab = true) => `<button type="button" class="tm${cls && ' ' + cls}" data-term="${n}" aria-expanded="false"${tab ? '' : ' tabindex="-1"'}>${n}</button>`,
    close, refresh,
    toggle(b) {
      const same = b === btn; close(); if (same) return;
      const n = b.dataset.term, d = own?.(n) ?? dict[n]; btn = b; b.setAttribute('aria-expanded', 'true');
      card = document.createElement('div'); card.className = 'ncard'; card.setAttribute('role', 'group'); card.setAttribute('aria-label', `${n} 풀이`);
      card.innerHTML = `<p class="nt"><b>${n}</b>${d.sp ? tag(d.sp) : ''}</p>${d.p ? `<p class="np">${d.p}</p>` : ''}
        <dl>${[['뜻', d.t], ['예', d.e], ['온 곳', d.f], ['범위', d.r]].filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}<div data-now hidden><dt>지금 값</dt><dd></dd></div></dl>
        <div class="btns">${d.look && can() ? '<button type="button" class="btn" data-look aria-pressed="false">그림에서 보기</button>' : ''}<button type="button" class="btn" data-shut>닫기</button></div>`;
      (b.closest('.rd') ?? b.closest('.ln, p, li')).after(card); refresh();
      card.querySelector('[data-look]')?.addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); look(on ? n : ''); });
      card.querySelector('[data-shut]').addEventListener('click', () => close(true));
      card.scrollIntoView({ block: 'nearest' });
    },
  };
}
