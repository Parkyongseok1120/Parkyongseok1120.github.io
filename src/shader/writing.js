// HLSL 을 직접 써서 목표 그림과 맞추는 연습의 틀. 답은 code/<id>.hlsl 의 ">>> 여기에 쓰기" 와 "<<<" 사이에 있고, 목표 그림도 그 답으로 그린다.
import { $, store } from '../lab/engine.js';
import { highlight } from '../lab/highlight.js';
import { example } from './example.js';
import { port, portMove, blank, fill, hint } from './hlsl.js';
import vs from './code/common.vert?raw';

const SIZE = 96;
/**
 * src    답이 들어 있는 .hlsl 의 글
 * start  처음에 들어 있는 글
 * use    [[이름, 형식, 뜻]] 쓸 수 있는 값
 * tests  [{ 값 이름: 값 }] 막대의 값을 이렇게 바꿔 가며 목표와 견준다. 숫자를 그대로 적은 답을 거른다
 * kind   'ps' 는 PSMain 의 안쪽을, 'vs' 는 Move 의 안쪽을 쓴다. 'vs' 면 paint 에 픽셀 셰이더의 GLSL 을 넣는다
 */
export function writing({ src, start, use, tests, kind = 'ps', paint, uniforms, mesh, missions = [], ...rest }) {
  const make = kind === 'ps' ? t => [vs, port(t)] : t => [portMove(t), paint], goal = make(src), answer = blank(src), key = `code-${rest.id}`;
  let mine = false, bad = null, near = 0, wait = 0, ran = false, hit = false;
  const ex = example({
    pics: [['goal', '목표'], ['mine', '내 그림']], shapes: [['only', '물체', mesh]], uniforms, hint: '왼쪽에 코드를 쓰면 바로 그려집니다. 막히면 설명의 다음 단계를 봅니다',
    passes: [{ vs: goal[0], fs: goal[1], on: (S, k) => k === 'goal' }, { vs: goal[0], fs: goal[1], on: (S, k) => k === 'mine' && !!mine }],
    missions: [{ t: '오류 없이 그림이 나오게 고치기', c: () => ran }, { t: '목표와 똑같은 그림 만들기', c: () => hit }, ...missions],
    calc: () => `<dl class="use">${use.map(([n, t, d]) => `<div><dt><code>${n}</code> ${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`,
    ...rest,
  });
  return {
    ...ex, calcName: '쓸 수 있는 값',
    viz: `<div class="wrt"><div class="ed"><p class="sig"><code></code></p><div class="pad"><pre aria-hidden="true"><code></code></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="셰이더 코드. Esc를 누른 다음 Tab을 누르면 빠져나갑니다"></textarea></div>
      <div class="out" role="status"><p></p><div class="btns"><button class="btn" data-w="start">처음 코드로</button><button class="btn" data-w="answer">답 넣기</button></div></div></div><div class="pic">${ex.viz}</div></div>`,
    init(ch) {
      ex.init.call(ch, ch);
      const S = ch.S, box = $('.wrt'), area = box.querySelector('textarea'), back = box.querySelector('.pad pre'), msg = box.querySelector('.out p'), [goalScene, scene] = ch.scenes; mine = ran = hit = false; bad = null;
      box.querySelector('.sig code').innerHTML = highlight(kind === 'ps' ? 'float4 PSMain(VSOutput i) : SV_Target' : 'float3 Move(VSInput v)', 'hlsl');
      const small = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); small.canvas.width = small.canvas.height = SIZE;
      const paper = () => { back.firstChild.innerHTML = highlight(area.value, 'hlsl').split('\n').map(l => `<span>${l || ' '}\n</span>`).join(''); if (bad?.line) back.firstChild.children[bad.line - 1]?.classList.add('no'); back.scrollTop = area.scrollTop; back.scrollLeft = area.scrollLeft; };
      const grab = (s, u) => { const c = s.draw(SIZE, SIZE, 'only', u); small.clearRect(0, 0, SIZE, SIZE); if (c) small.drawImage(c, 0, 0, SIZE, SIZE); return small.getImageData(0, 0, SIZE, SIZE).data; };
      /** 목표와 다른 픽셀의 비율. 값을 바꿔 가며 가장 많이 다른 것을 쓴다. */
      const differ = () => Math.max(...(tests ?? [{}]).map(t => {
        const u = { ...ch.u, ...uniforms({ ...S, ...t }) }, a = grab(goalScene, u), b = grab(scene, u); let n = 0, off = 0;
        for (let i = 0; i < a.length; i += 4) { if (!a[i + 3] && !b[i + 3]) continue; n++; if (Math.max(...[0, 1, 2, 3].map(k => Math.abs(a[i + k] - b[i + k]))) > 14) off++; }
        return n ? off / n : 1;
      }));
      const run = () => {
        const loop = area.value.replace(/\/\/.*/g, '').split('\n').findIndex(l => /\b(for|while|do|goto)\b/.test(l)); // 끝나지 않는 반복문은 그래픽 카드를 멈추게 하므로 실행하기 전에 막는다
        const [v, f] = make(fill(src, area.value)), e = loop >= 0 ? { line: loop + 1, log: '' } : scene.ok ? scene.use(v, f) : null;
        bad = e ? { line: Math.min(e.line, area.value.split('\n').length), why: hint(e.log, area.value) } : null; mine = !bad && scene.ok; ran ||= mine && area.value !== start; hit = false;
        paper(); ch.up();
        if (mine && ch.u) { const d = differ(); near = Math.floor((1 - d) * 100); hit = d < .02; ch.up(); }
        msg.className = bad ? 'no' : hit ? 'ok' : ''; msg.textContent = !scene.ok ? '이 브라우저에서는 코드를 실행할 수 없습니다.' : bad ? `${bad.line ? `${bad.line}번째 줄. ` : ''}${bad.why}` : hit ? '목표와 같습니다.' : `목표와 같은 픽셀 ${near}%`;
      };
      const later = () => { paper(); clearTimeout(wait); wait = setTimeout(() => { ch.hand(); run(); store.set(key, area.value); }, 350); };
      let free = false;
      area.value = store.get(key, start); area.addEventListener('input', later); area.addEventListener('scroll', paper);
      area.addEventListener('keydown', e => {
        if (e.key === 'Escape') { free = true; return; }
        if (e.key === 'Tab' && !free) { e.preventDefault(); area.setRangeText('    ', area.selectionStart, area.selectionEnd, 'end'); later(); }
        if (e.key !== 'Shift') free = false;
      });
      box.addEventListener('click', e => { const k = e.target.dataset?.w; if (!k) return; area.value = k === 'start' ? start : answer; clearTimeout(wait); ch.hand(); run(); store.set(key, area.value); });
      const leave = ch.leave; ch.leave = () => { clearTimeout(wait); leave(); };
      requestAnimationFrame(() => requestAnimationFrame(run));
    },
  };
}
