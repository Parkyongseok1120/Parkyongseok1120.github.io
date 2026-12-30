// 한 줄에 계산 하나씩 보여 주는 풀이. 장의 work 칸에 한 번 적으면 "자세히 보기"와 "직접 풀기"를 모두 만든다.
//
// work: [{
//   id, t           이름, 목록에 쓰는 제목
//   eq, note        맨 위에 적는 식과 짧은 설명 (없어도 된다)
//   given           문제에 적을 값 [[이름, v 에서 꺼내는 함수]]. 문제마다 다르면 v 를 받아 [[이름, 값]] 을 돌려주는 함수
//   vals(S)         지금 화면의 값에서 풀이에 넣을 값을 꺼낸다
//   on(S, 장)       풀이를 열 때 그림을 맞춘다
//   put(S, v, 장)   문제의 값을 그림에 넣는다
//   fin(S)          다 풀었을 때 그림을 마지막 모습으로 바꾼다
//   gen(S)          문제로 낼 값
//   next(S)         이어서 낼 문제. 없으면 gen 을 쓴다 (없어도 된다)
//   ask(v)          마지막 값만 묻는 풀이의 질문. 두 번 틀리면 앞의 줄을 보여 준다 (없으면 줄마다 묻는다)
//   tabs(v), tab(i) 같은 장면에서 고를 수 있는 풀이의 이름들과 고르기 (없어도 된다)
//   none            줄이 없을 때 적는 글
//   guess(v)        첫 줄 앞의 어림 문제 { q, a, why }. 낼 것이 없으면 null
//   steps(v)        줄 목록. 아래의 칸을 쓴다
//   end(v, 장)      마지막 줄 아래에 적는 글
//   goal(v), eps    마지막 값을 다른 방법으로 구한 것과 허용 오차. scripts/check_work.mjs 가 쓴다
// }]
//
// 줄 하나
//   say, f, put, n  하는 일, 식, 숫자를 넣은 모습, 결과. put 안의 {2} 는 2번 줄의 결과로 바뀐다
//   why             누르면 나오는 이유
//   root            이 수의 제곱근을 구하는 줄. 누르면 손으로 구하는 과정이 펴진다
//   code            이 줄이 계산하는 코드 한 줄. 앞 줄과 다르면 위에 적고, 누르면 코드 탭에서 그 줄을 표시한다
//   cut             정수 나눗셈에서 버리는 나머지. 있으면 결과의 소수 부분을 버린다
//   bar             그림 아래의 한 줄 요약에 적는 이름. 이 칸이 있는 줄만 요약에 나온다
//   tool            참이면 "계산기로 구한 값"이라고 적는다
//   trap            [[틀린 값, 알려 줄 실수]]
//   tol             허용 오차. 0.01보다 작은 값이 나오는 줄에만 적는다
import { fmt } from './engine.js';

/** 넷째 자리까지 적는다. 반올림한 값은 0.8660처럼 자리를 채우고, 딱 떨어지면 0.25처럼 줄인다. */
export function n4(v) {
  let s;
  if (v && Math.abs(v) < 1e-7) return '0.0000';
  if (v && Math.abs(v) < 5e-5) s = v.toFixed(Math.min(12, 1 - Math.floor(Math.log10(Math.abs(v))) - 1));
  else s = Math.abs(v - +v.toFixed(4)) > 1e-9 ? v.toFixed(4) : fmt(v, 4);
  return s.replace('-', '−');
}
/** 숫자 뒤에 붙는 조사. 받침이 있는 숫자(0, 1, 3, 6, 7, 8)에는 앞의 것을 쓴다. */
export const josa = (s, a, b) => `${s}${/[013678]$/.test(String(s)) ? a : b}`;
const REF = /\{(\d+)\}/g;
/** put 안의 {번호} 를 그 줄의 결과로 바꾼다. 식 가운데에 오는 음수는 괄호로 감싼다. */
const fill = (put, L) => put.replace(REF, (_, k, at) => { const s = n4(L[k - 1].n); return at && s[0] === '−' && !'√('.includes(put[at - 1]) ? `(${s})` : s; });
/** 줄들을 한 줄로 줄인다. 16 − 9 = 7, 7 ÷ 2 = 3 */
export const short = L => (L.some(s => s.bar) ? L.filter(s => s.bar) : L).map(s => `${s.bar ? s.bar + ' ' : ''}${fill(s.put, L)} = ${n4(s.n)}`).join(', ');
const from = put => [...new Set([...put.matchAll(REF)].map(m => m[1]))];

/** 제곱근을 구할 때 시작하는 두 수. 1보다 크면 정수로, 작으면 0.1이나 0.01 단위로 찾는다. */
export function around(n) { const u = n >= 1 ? 1 : 10 ** Math.floor(Math.log10(n) / 2), k = Math.floor(Math.sqrt(n) / u + 1e-9), to = x => +(x * u).toFixed(6); return [to(k), to(k + 1), to(k + .5)]; }
/** 제곱근을 손으로 구하는 줄. 넓이가 n인 직사각형의 가로와 세로를 같게 맞춰 간다. */
export function rootSteps(n) {
  const [a, b, m] = around(n), N = n4(n), L = [], twice = '제곱이 아니라 2배를 했습니다. 같은 수를 두 번 곱합니다.', whole = n >= 1 ? '정수' : `${n4(b - a)} 단위의 수`;
  const exact = Math.abs(a * a - n) < 1e-9;
  L.push({ say: exact ? `제곱해서 ${josa(N, '이', '가')} 되는 수를 찾는다` : `제곱해서 ${N}보다 작은 ${whole}를 찾는다`, f: '작은 쪽', put: `${a} × ${a}`, n: a * a, why: `${a - (b - a) > 0 ? '작은 수부터 차례로 제곱해 봅니다. ' : ''}${exact ? '딱 맞는 수가 있으면 더 계산하지 않아도 됩니다.' : `${josa(n4(b), '을', '를')} 제곱하면 ${N}보다 커지므로 ${a}에서 멈춥니다.`}`, trap: [[2 * a, twice]] });
  if (exact) { L.push({ say: '제곱한 수가 제곱근이다', f: `√${N}`, put: `${a}`, n: a, trap: [[n, `${josa(N, '은', '는')} 제곱한 값입니다. 제곱하기 전의 수가 제곱근입니다.`]] }); return L; }
  L.push({ say: '바로 다음 수도 제곱한다', f: '큰 쪽', put: `${b} × ${b}`, n: b * b, why: `이번에는 ${N}보다 큽니다. 그래서 제곱근은 ${josa(a, '과', '와')} ${b} 사이에 있습니다.`, trap: [[2 * b, twice]] });
  L.push({ say: '두 수의 가운데를 첫 값으로 잡는다', f: '첫 값', put: `(${a} + ${b}) ÷ 2`, n: m, mid: 1, why: '사이에 있는 수면 무엇으로 시작해도 됩니다. 가까울수록 빨리 끝납니다.', trap: [[a + b, '2로 나누지 않았습니다.']] });
  for (let g = m, i = 0; i < 8 && n4(g) !== n4(Math.sqrt(n)); i++) {
    const k = L.length, d = n / g, x = (g + d) / 2;
    L.push({ say: `${josa(N, '을', '를')} ${k}번 줄의 값으로 나눈다`, f: '세로', put: `${N} ÷ {${k}}`, n: d, why: `넓이가 ${N}인 직사각형의 가로를 ${k}번 줄의 값으로 잡았을 때 세로입니다. 가로와 세로가 같으면 정사각형이고, 그 한 변이 제곱근입니다.`, trap: [[g / n, '나누는 순서가 바뀌었습니다.'], [n * g, '곱했습니다. 넓이를 가로로 나눠야 세로가 나옵니다.']] });
    L.push({ say: '가로와 세로의 가운데 값을 구한다', f: '새 가로', put: `({${k}} + {${k + 1}}) ÷ 2`, n: x, mid: 1, why: '가로가 제곱근보다 크면 세로는 작습니다. 제곱근이 두 수 사이에 있으므로 가운데 값이 더 가깝습니다.', trap: [[g + d, '2로 나누지 않았습니다.']] });
    g = x;
  }
  return L;
}

const near = (a, n, tol) => Math.abs(a - n) <= (tol ?? Math.max(.01, Math.abs(n) * .005));
/** 정답을 먼저 확인하고 실수를 찾는다. w가 2이면 제곱과 2배가 같아서 순서를 바꾸면 맞은 답을 틀렸다고 한다. */
export function judge(s, a) {
  if (near(a, s.n, s.tol)) return { ok: true };
  const hit = (s.trap ?? []).find(([v]) => near(a, v, Math.min(s.tol ?? 1, Math.max(.0005, Math.abs(v) * .005))));
  return { ok: false, msg: hit?.[1] ?? (near(-a, s.n, s.tol) ? '크기는 맞고 부호가 반대입니다.' : '') };
}
/** 구한 제곱근을 다시 제곱해 본다. */
export function rootEnd(n) { const r = +n4(Math.sqrt(n)), back = fmt(r * r, 5); return `검산하면 ${r} × ${r} = ${back}입니다.${Math.abs(r * r - n) < 1e-9 ? '' : ` ${josa(n4(n), '과', '와')}의 차이는 반올림해서 생긴 것입니다.`}`; }
const parse = s => { const t = s.trim().replace(/−/g, '-').replace(',', '.'); return t && isFinite(t) ? +t : NaN; };

/** 화면. store 는 펴 둔 상태를 저장하고, ref 는 §id 를 장 번호로 바꾼다. */
export function works({ store, ref }) {
  let ch = null, box = null, w = null, q = null, sig = '', lastOpen = '', todo = null;
  /** 틀린 문제 [{ c 장, w 풀이, v 문제의 숫자, bad 틀린 줄의 번호(0부터) }]. 최근에 틀린 것이 앞에 온다. */
  let wrong = store.get('wrong', []);
  const same = (e, c, x, v) => e.c === c && e.w === x && JSON.stringify(e.v) === JSON.stringify(v);
  const keep = list => { wrong = list.slice(0, 40); store.set('wrong', wrong); };
  /** 틀린 줄이 있으면 저장하고, 모두 맞히면 지운다. */
  const mark = () => { const rest = wrong.filter(e => !same(e, ch.id, w.id, q.v)); keep(q.bad.length ? [{ c: ch.id, w: w.id, v: q.v, bad: [...q.bad] }, ...rest] : rest); };
  const mine = x => wrong.filter(e => e.c === ch.id && e.w === x.id);
  const nth = bad => bad.map(k => `${k + 1}번`).join(', ');
  const facts = (x, v) => typeof x.given === 'function' ? x.given(v) : x.given.map(([k, f]) => [k, f(v)]);
  const label = (x, e) => facts(x, e.v).map(([k, t]) => `${k} ${t}`).join(', ');
  const steps = (L, cls = '') => `<ol class="wl${cls}">${L.map((x, i) => row(x, i, L)).join('')}</ol>`;
  /** 제곱근 줄 아래에 펴지는 과정 */
  const rootHTML = n => `${steps(rootSteps(n), ' sub')}<p class="we">${rootEnd(n)}</p>`;
  const line = (s, i, L) => s.code && s.code !== L[i - 1]?.code ? `<button class="wc" data-line="${s.code}" aria-label="코드에서 보기: ${s.code}"><code>${s.code}</code></button>` : '';
  const row = (s, i, L, cls = '') => `<li${cls ? ` class="${cls}"` : ''}>${line(s, i, L)}${s.why ? `<button class="ws" data-wy="${i}" aria-expanded="false">` : '<div class="ws">'}<i>${i + 1}</i><span>${ref(s.say)}</span>${s.why ? '<em>이유</em></button>' : '</div>'}
    <div class="wf">${body(s, L)}</div>${s.why ? `<p class="wy" hidden>${ref(s.why)}</p>` : ''}${s.root ? `<button class="wx" data-wz="${i}" aria-expanded="false">√${josa(n4(s.root), '을', '를')} 손으로 구하기</button><div class="wz" hidden></div>` : ''}</li>`;
  const body = (s, L) => { const k = from(s.put), src = [k.length ? `앞 줄의 값: ${k.map(x => x + '번').join(', ')}` : '', s.tool ? '계산기로 구한 값' : '', s.cut ? `나머지 ${josa(s.cut, '은', '는')} 버립니다` : ''].filter(Boolean).join(', '); return `<span>${s.f}</span> <span>= ${fill(s.put, L)}</span> <b>= ${n4(s.n)}</b>${src ? `<small>${src}</small>` : ''}`; };
  const head = () => `${w.eq ? `<p class="wq">${w.eq}</p>` : ''}${w.note ? `<p class="note">${ref(w.note)}</p>` : ''}`;
  const given = v => `<dl class="given">${facts(w, v).map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join('')}</dl>`;

  /** 장이 그림을 그릴 때 읽는 값. done 은 끝낸 줄이고, 푸는 중이면 solving 이 참이다. */
  const tell = L => { ch.wk = w ? { id: w.id, v: q?.v ?? w.vals(ch.S), solving: !!q && !q.end, done: q ? L.slice(0, q.k) : L } : null; };
  const lines = () => w.steps(q?.v ?? w.vals(ch.S));

  function draw() {
    box.innerHTML = ch.work.map(x => {
      const on = x === w;
      return `<div class="wi"><button class="wh" data-wo="${x.id}" aria-expanded="${on}">${ref(x.t)}<span data-cnt="${x.id}"></span></button>${on ? `<div class="wb"><div class="seg"><button data-wm="see" aria-pressed="${!q}">자세히 보기</button><button data-wm="do" aria-pressed="${!!q}">직접 풀기</button></div><div class="wo"></div><div class="wv"></div></div>` : ''}</div>`;
    }).join('');
    sig = ''; old(); tell(w ? lines() : []);
  }
  /** 풀이 이름 옆의 틀린 문제 수와, 다시 풀 문제의 목록. 푸는 동안에는 목록을 감춘다. */
  function old() {
    for (const x of ch.work) { const n = mine(x).length; box.querySelector(`[data-cnt="${x.id}"]`).textContent = n ? `틀린 문제 ${n}개` : ''; }
    const el = box.querySelector('.wo'); if (!el) return;
    const list = q && !q.end ? [] : mine(w);
    el.innerHTML = list.length ? `<p><b>틀린 문제</b></p>${list.map((e, i) => `<button class="lk" data-wr="${i}"><b>${label(w, e)}</b><span>${w.ask ? '' : `틀린 줄 ${nth(e.bad)}. `}누르면 다시 풉니다</span></button>`).join('')}` : '';
  }
  /** 자세히 보기. 줄의 모양이 그대로면 숫자만 바꿔서, 펴 둔 이유와 초점이 사라지지 않게 한다. */
  function see(L) {
    const el = box.querySelector('.wv'), v = w.vals(ch.S), G = facts(w, v), tabs = w.tabs?.(v) ?? [], s = w.id + L.map(x => x.say) + G.map(g => g[0]) + tabs;
    if (s !== sig) { sig = s; el.innerHTML = L.length ? `${head()}${tabs.length > 1 ? `<div class="seg">${tabs.map((t, i) => `<button data-wt="${i}">${t}</button>`).join('')}</div>` : ''}${given(v)}${steps(L)}<p class="we"></p>` : `<p class="note">${w.none ?? ''}</p>`; }
    if (!L.length) return;
    el.querySelectorAll('[data-wt]').forEach((e, i) => e.setAttribute('aria-pressed', i === v._i));
    el.querySelectorAll('.given dd').forEach((e, i) => { const t = String(G[i][1]); if (e.textContent !== t) e.textContent = t; });
    el.querySelectorAll(':scope > .wl > li').forEach((li, i) => {
      const e = li.querySelector('.wf'), t = body(L[i], L); if (e.dataset.t === t) return; e.innerHTML = t; e.dataset.t = t;
      if (L[i].root) { const z = li.querySelector('.wz'); li.querySelector('.wx').textContent = `√${josa(n4(L[i].root), '을', '를')} 손으로 구하기`; if (!z.hidden) z.innerHTML = rootHTML(L[i].root); }
    });
    el.querySelector(':scope > .we').innerHTML = w.end ? ref(w.end(w.vals(ch.S), ch)) : '';
  }
  function solve(L) {
    const el = box.querySelector('.wv'), s = L[q.k], neg = L.some(x => x.n < 0);
    const ask = q.g && q.g.ans === undefined, one = !!w.ask, bare = one && s && q.miss < 2; // bare: 질문만 보이고 줄은 감춘다
    el.innerHTML = `${head()}${given(q.v)}
      ${q.g ? `<div class="wg"><p><b>먼저 어림하기</b> ${ref(q.g.q)}</p>${ask ? '<div class="btns"><button class="btn" data-wg="1">예</button><button class="btn" data-wg="0">아니요</button></div>' : `<p class="note"><b class="${q.g.ans === q.g.a ? 'ok' : 'bad'}">${q.g.ans === q.g.a ? '맞았습니다' : '틀렸습니다'}</b>, ${ref(q.g.why)}</p>`}</div>` : ''}
      ${ask ? '' : `<ol class="wl">${bare ? '' : L.slice(0, q.k).map((x, i) => row(x, i, L, one && i < L.length - 1 ? '' : q.bad.includes(i) ? 'n' : 'y')).join('')}${s ? `<li class="now">${line(s, q.k, L)}<div class="ws"><i>${bare ? '?' : q.k + 1}</i><span>${ref(bare ? w.ask(q.v) : s.say)}</span>${q.was.includes(q.k) ? `<em class="bad">지난번에 틀린 ${one ? '문제' : '줄'}</em>` : ''}</div>${bare ? '' : `<div class="wf"><span>${s.f}</span>${q.miss > 1 ? ` <span>= ${fill(s.put, L)}</span>` : ''}</div>`}
        <form class="ans"><input type="text" inputmode="${neg ? 'text' : 'decimal'}" autocomplete="off" aria-label="${one ? '답' : `${q.k + 1}번 줄의 답`}"><button class="btn pri">확인</button></form><div class="wm" aria-live="polite">${q.msg}</div></li>` : ''}</ol>
      ${s ? '' : q.msg && `<div class="wm">${q.msg}</div>`}${s ? `<p class="note">${one ? w.rule ?? '' : `남은 줄 ${L.length - q.k}개. 소수 넷째 자리까지 적으면 됩니다.`}${s.tool || s.root ? ' 이 줄은 계산기를 써도 됩니다.' : ''}</p>` : `<p class="we">${w.end ? ref(w.end(q.v, ch)) : ''}</p><p class="wr"><b>${one ? q.bad.length ? '틀렸습니다.' : '맞혔습니다.' : `${L.length}줄 가운데 ${L.length - q.bad.length}줄을 맞혔습니다.`}</b>${q.was.length && !q.bad.length ? ' 틀린 문제에서 지웠습니다.' : q.bad.length ? ' 이 문제는 틀린 문제에 저장했습니다.' : ''}</p><div class="btns"><button class="btn pri" data-wn>${w.one ? '다시 풀기' : w.next?.(ch.S) ? '다음 장면 풀기' : '다른 숫자로 풀기'}</button></div>`}`}`;
  }
  /** 새 문제를 낸다. e 가 있으면 저장해 둔 문제를 같은 숫자로 낸다. */
  const begin = e => {
    const last = JSON.stringify(q?.v ?? w.vals(ch.S)); let v = e?.v ?? w.next?.(ch.S), k = 0;
    if (!v) do v = w.gen(ch.S); while (JSON.stringify(v) === last && ++k < 20);
    const g = w.guess?.(v); q = { v, g: g ? { ...g } : null, k: 0, miss: 0, bad: [], was: e?.bad ?? [], msg: '', end: false }; if (w.ask) q.k = w.steps(v).length - 1; ch.halt?.(); w.put?.(ch.S, v, ch);
  };
  /** 값이 바뀌었을 때 장이 그림을 그리기 전에 부른다. */
  const ready = () => { if (w && box?.isConnected) tell(lines()); };
  const sync = () => { if (w && box?.isConnected && !q) see(lines()); };
  /** 푸는 칸을 다시 그리고 다음에 누를 곳으로 초점을 옮긴다. */
  const again = () => { const L = lines(); q.end = q.k >= L.length; if (q.end) { mark(); w.fin?.(ch.S); } tell(L); ch.up(); solve(L); old(); const t = box.querySelector('.now input, [data-wg], [data-wn]'); t?.focus({ preventScroll: true }); (t?.closest('li, .wg') ?? t)?.scrollIntoView({ block: 'nearest' }); };

  function click(e) {
    const b = e.target.closest('button'), d = b?.dataset ?? {};
    if (d.wo) {
      const x = ch.work.find(y => y.id === d.wo), open = x !== w;
      w = open ? x : null; q = null; store.set('work', open); if (open) { lastOpen = x.id; x.on?.(ch.S, ch); }
      draw(); ch.up(); box.querySelector(`[data-wo="${d.wo}"]`).focus({ preventScroll: true });
      if (open) box.querySelector('[aria-expanded="true"]').scrollIntoView({ block: 'start' });
    } else if (d.wm) {
      if ((d.wm === 'do') === !!q) return;
      if (q) { q = null; draw(); ch.up(); box.querySelector('[data-wm="see"]').focus({ preventScroll: true }); } else { w.on?.(ch.S, ch); begin(); draw(); again(); }
    } else if (d.wy) { const p = b.parentElement.querySelector('.wy'); p.hidden = !p.hidden; b.setAttribute('aria-expanded', !p.hidden); }
    else if (d.wz) { const z = b.nextElementSibling; z.hidden = !z.hidden; b.setAttribute('aria-expanded', !z.hidden); z.innerHTML = z.hidden ? '' : rootHTML(lines()[d.wz].root); }
    else if (d.wt) { w.tab(+d.wt); ch.up(); }
    else if (d.wg) { q.g.ans = d.wg === '1'; again(); }
    else if ('wn' in d) { begin(); again(); }
    else if (d.wr) { const e = mine(w)[d.wr]; w.on?.(ch.S, ch); begin(e); draw(); again(); }
  }
  function submit(e) {
    e.preventDefault(); const L = lines(), s = L[q.k], inp = e.target.querySelector('input'), a = parse(inp.value);
    if (!isFinite(a)) { q.msg = '<p>숫자로 적어 주세요.</p>'; e.target.nextElementSibling.innerHTML = q.msg; return; }
    const r = judge(s, a);
    if (r.ok) { q.k++; q.miss = 0; q.msg = ''; return again(); }
    if (++q.miss === 1) q.msg = `<p>${ref(r.msg || '무엇을 잘못했는지는 찾지 못했습니다. 넣은 숫자와 부호를 다시 확인해 보세요.')}</p>`;
    else if (q.miss === 2) q.msg = `<p>${ref(r.msg ? r.msg + ' ' : '')}${w.ask && L.length > 1 ? '앞의 계산을 위에 적었습니다. 이어서 계산해 보세요.' : '위에 숫자를 넣은 모습을 적었습니다. 그대로 계산해 보세요.'}</p>`;
    else { q.bad.push(q.k); mark(); q.k++; q.miss = 0; q.msg = w.ask ? `<p>답은 ${n4(s.n)}입니다.</p>` : `<p>앞 줄의 답은 ${n4(s.n)}입니다. 이 값으로 이어 갑니다.</p>`; }
    again();
  }

  return {
    html: c => c.work ? '<section><h3>한 줄씩 풀기</h3><div class="wk" id="wk"></div></section>' : '',
    /** 장을 열 때 부른다. 앞 장에서 풀이를 펴 두었으면 첫 풀이를 펴 둔다. */
    mount(c) {
      ch = c; box = document.querySelector('#wk'); w = q = null; ch.wk = null; if (!box) return;
      if (store.get('work', false)) w = ch.work.find(x => x.id === lastOpen) ?? ch.work[0];
      draw(); box.addEventListener('click', click); box.addEventListener('submit', submit);
    },
    ready, sync,
    /** 닫혀 있으면 편다. 부른 쪽이 이어서 ch.up 을 불러야 한다. */
    open(id) {
      if (!box || w?.id === id) return;
      w = ch.work.find(x => x.id === id); q = null; lastOpen = id; store.set('work', true); w.on?.(ch.S, ch);
      draw(); see(lines()); box.querySelector('[aria-expanded="true"]').scrollIntoView({ block: 'start' });
    },
    /** 학습 기록에 적을 틀린 문제. 풀이가 없어진 것은 뺀다. */
    wrong: byId => wrong.map((e, i) => ({ e, i, x: byId[e.c]?.work?.find(x => x.id === e.w) })).filter(o => o.x).map(({ e, i, x }) => ({ i, c: e.c, t: x.t, v: label(x, e), bad: x.ask ? '' : nth(e.bad) })),
    /** 학습 기록에서 고른 문제. 장을 연 다음 resume 이 이어서 낸다. */
    pick(i) { todo = wrong[i]; return todo?.c; },
    resume() {
      const e = todo; todo = null; if (!e || !box || e.c !== ch.id) return false;
      w = ch.work.find(x => x.id === e.w); lastOpen = w.id; store.set('work', true); w.on?.(ch.S, ch); begin(e); draw(); again(); return true;
    },
    clear() { keep([]); },
    /** 다른 단계로 넘어가면 풀던 것을 그만두고 자세히 보기로 돌아간다. */
    stop() { if (q && box?.isConnected) { q = null; draw(); } },
    /** 직접 풀기를 열어 두었는지. 문제가 넣은 값으로 직접 해 보기가 끝나지 않게 한다 */
    get on() { return !!q && !!box?.isConnected; },
    get busy() { return !!q && !q.end && !!box?.isConnected; },
  };
}
