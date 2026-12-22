// 오른쪽 칸 너비 조절 막대. 끌거나 방향키로 바꾸고, 두 번 누르면 처음 너비로 돌아간다. 너비는 이 브라우저에 기억한다.
/** bar: 막대, host: 너비 변수(prop)를 둘 요소, pane: 너비가 바뀌는 칸, key: 기억할 이름 */
export function wireSplitter(bar, { host, prop, pane, key, min = 320, max = 0.6 }) {
  const set = (w) => {
    if (w == null) host.style.removeProperty(prop);
    else host.style.setProperty(prop, `${Math.round(Math.min(Math.max(w, min), innerWidth * max))}px`);
    try { if (w == null) localStorage.removeItem(key); else localStorage.setItem(key, String(Math.round(w))); } catch { /* ignore */ }
  };
  try { const w = Number(localStorage.getItem(key)); if (w) set(w); } catch { /* ignore */ }
  const width = () => pane.getBoundingClientRect().width;
  Object.assign(bar, { tabIndex: 0, title: '끌어서 너비를 바꿉니다. 두 번 누르면 처음 너비로 돌아갑니다.' });
  bar.setAttribute('role', 'separator');
  bar.setAttribute('aria-orientation', 'vertical');
  bar.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    bar.setPointerCapture(e.pointerId);
    const from = width() + e.clientX;
    const move = (ev) => set(from - ev.clientX);
    const stop = () => { document.body.classList.remove('resizing'); bar.removeEventListener('pointermove', move); };
    document.body.classList.add('resizing');
    bar.addEventListener('pointermove', move);
    bar.addEventListener('lostpointercapture', stop, { once: true });
  });
  bar.addEventListener('dblclick', () => set(null));
  bar.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    set(width() + (e.key === 'ArrowLeft' ? 24 : -24));
  });
}
