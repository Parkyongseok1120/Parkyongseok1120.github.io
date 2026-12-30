// 한 줄씩 푸는 풀이를 검사한다. 장마다 문제를 200개씩 뽑고, 화면의 막대로 만들 수 있는 값도 넣어 본다.
//   node scripts/check_work.mjs
// 보는 것
//   1. 줄마다 say, f, put, n 이 있고 결과가 숫자다
//   2. put 을 그대로 계산하면 n 이 나온다. 앞 줄의 값은 {번호} 로 적어야 하므로, 갑자기 나오는 숫자는 여기서 걸린다
//   3. 마지막 줄의 값이 다른 방법으로 구한 값(goal)과 같다
//   4. 정답을 넣으면 맞고, 화면에 보이는 넷째 자리 값을 넣어도 맞다. 실수(trap)의 값은 정답이 아니면 설명이 나온다
import { readdirSync, readFileSync } from 'node:fs';

// engine.js 가 읽는 브라우저 기능을 비워 둔다
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.document = { createElement: () => ({ getContext: () => ({}) }), querySelector: () => null, querySelectorAll: () => [] };
const { judge, n4, rootSteps } = await import('../src/lab/work.js');

const dir = new URL('../src/lab/chapters/', import.meta.url), bad = new Set(); let total = 0, traps = 0, silent = 0;
/** 화면에 적는 식을 계산한다. 쓸 수 있는 글자가 아니면 오류를 낸다. */
function calc(put, L, at) {
  const js = put.replace(/\{(\d+)\}/g, (_, k) => { if (+k > at) throw Error(`아직 풀지 않은 ${k}번 줄을 씀`); return `(${L[k - 1].n})`; })
    .replace(/√(\([^()]+\)|[\d.]+)/g, 'Math.sqrt($1)').replace(/(cos|sin) ([\d.]+)°/g, 'Math.$1($2*Math.PI/180)')
    .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'Math.PI').replace(/saturate\(/g, 'SAT(');
  if (!/^(SAT\(|Math\.(sqrt|cos|sin|PI)|[\d.e+\-*/() ])+$/.test(js)) throw Error(`계산할 수 없는 식 ${put}`);
  return Function('SAT', `return ${js}`)(x => Math.min(1, Math.max(0, x)));
}
function check(name, w, v) {
  const L = w.steps(v), say = m => bad.add(`${name}: ${m} ${JSON.stringify(v)}`); total++;
  L.forEach((s, i) => {
    const no = `${i + 1}번 줄`;
    if (!s.say || !s.f || !s.put || typeof s.n !== 'number') return say(`${no}에 빠진 칸이 있음`);
    if (!isFinite(s.n)) return say(`${no}의 결과가 숫자가 아님`);
    try { const r = calc(s.put, L, i); if (!(Math.abs(r - s.n) <= 1e-9 * Math.max(1, Math.abs(s.n)))) say(`${no}의 식을 계산하면 ${r}, 적은 값은 ${s.n}`); } catch (e) { say(`${no} ${e.message}`); }
    if (!judge(s, s.n).ok) say(`${no}의 정답이 틀린 것으로 나옴`);
    if (!judge(s, +n4(s.n).replace('−', '-')).ok) say(`${no}에 보이는 값 ${n4(s.n)}을 넣으면 틀린 것으로 나옴`);
    for (const [x, msg] of s.trap ?? []) { traps++; if (!isFinite(x)) continue; const r = judge(s, x); if (r.ok) silent++; else if (!r.msg) say(`${no}의 실수 ${x}에 설명이 나오지 않음`); if (!msg) say(`${no}의 실수에 글이 없음`); }
  });
  const g = w.goal?.(v), last = L.at(-1).n;
  if (g === undefined) say('goal 이 없음'); else if (Math.abs(g - last) > (w.eps ?? 1e-9)) say(`마지막 값 ${last}, 다른 방법으로 구한 값 ${g}`);
  const q = w.guess?.(v); if (q && (typeof q.a !== 'boolean' || !q.q || !q.why)) say('어림 문제에 빠진 칸이 있음');
}

for (const f of readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'index.js')) {
  const ch = (await import(new URL(f, dir))).default; if (!ch.work) continue;
  for (const w of ch.work) {
    const name = `${ch.id}/${w.id}`;
    for (let i = 0; i < 200; i++) check(name, w, w.gen());
    // 막대로 만들 수 있는 값
    if (ch.id === 'trig') for (let th = 0; th <= 360; th++) for (const r of [.5, 1, 5]) check(name, w, w.vals({ th, r }));
    if (w.id === 'root') for (let n = 1; n <= 100; n++) check(name, w, { n: n / 2 });
    if (w.id === 'square') for (let a = 2; a <= 9; a += .5) for (let b = .5; b < a; b += .5) check(name, w, { a, b });
    if (w.id === 'smooth') for (let t = 0; t <= 100; t++) check(name, w, w.vals({ t: t / 100 }));
    if (w.id === 'unit') for (let x = -14; x <= 14; x += .5) for (let y = -14; y <= 14; y += .5) check(name, w, { x, y });
    if (w.id === 'height') for (let l = 1; l <= 17; l += 2) for (let r = 1; r <= 17; r += 2) for (const u of [0, .3, .7, 1]) { const a = Math.abs(l - r) + .1, b = l + r - .1; check(name, w, { l, r, w: +(a + (b - a) * u).toFixed(2) }); }
  }
}
// 셰이더의 풀이. 줄마다 적은 코드가 .hlsl 에 한 번만 나와야 코드 탭에서 표시할 수 있다
const sh = new URL('../src/shader/', import.meta.url);
for (const f of readdirSync(new URL('works/', sh))) {
  const id = f.slice(0, -3), { work } = await import(new URL('works/' + f, sh)), src = readFileSync(new URL(`code/${id}.hlsl`, sh), 'utf8').split('\n').map(x => x.replace(/\s+/g, ' ').trim());
  for (const w of work) {
    for (let i = 0; i < 200; i++) check(`${id}/${w.id}`, w, w.gen());
    for (const s of w.steps(w.gen())) if (src.filter(x => x.startsWith(s.code)).length !== 1) bad.add(`${id}/${w.id}: 코드에 없는 줄 '${s.code}'`);
    // 공을 한 바퀴 돌며 누른 자리와 막대로 만들 수 있는 값
    if (id === 'diffuse') for (let a = 0; a < 360; a += 24) for (let b = -90; b <= 90; b += 30) for (let around = -180; around <= 180; around += 45) for (let up = -80; up <= 80; up += 40) for (const ambient of [0, .3, 1]) {
      const [x, y] = [a, b].map(d => d * Math.PI / 180), n = [Math.cos(x) * Math.cos(y), Math.sin(x) * Math.cos(y), Math.sin(y)];
      check(`${id}/${w.id}`, w, w.vals({ shape: 'ball', yaw: 0, sx: 1, tilt: 0, my: 0, around, up, ambient, spot: { shape: 'ball', pos: n, nor: n } }));
    }
  }
}
// 다른 풀이의 제곱근 줄에서 펴지는 과정. 아주 작은 수와 큰 수도 넣는다
for (let i = 0; i < 3000; i++) { const n = 10 ** (-3 + 6 * i / 3000), L = rootSteps(n), r = L.at(-1).n; if (L.some(s => !isFinite(s.n)) || Math.abs(r - Math.sqrt(n)) > 1e-4) bad.add(`√${n}을 구하면 ${r}`); }
// 명세에 적은 값
const { default: P } = await import(new URL('pytha.js', dir)), { default: T } = await import(new URL('trig.js', dir)), { default: F } = await import(new URL('func.js', dir)), end = (c, id, v) => n4(c.work.find(w => w.id === id).steps(v).at(-1).n);
for (const [a, b] of [[end(P, 'height', { l: 3, r: 4, w: 6.38 }), '1.4223'], [end(P, 'height', { l: 13, r: 15, w: 14 }), '12'], [end(T, 'cos30', {}), '0.8660'], [end(F, 'smooth', { t: .4 }), '0.352'], [end(F, 'square', { a: 5, b: 2 }), '9'], [end(T, 'cosx', { th: 30 }), '0.8660']]) if (a !== b) bad.add(`명세의 값 ${b} 대신 ${a}`);
const two = judge(P.work[0].steps({ l: 3, r: 4, w: 6.38 })[0], 12.76); if (two.ok || !two.msg.includes('2배')) bad.add('6.38²에 12.76을 넣었을 때 2배라고 알려 주지 않음');

for (const m of [...bad].slice(0, 40)) console.log('[work]', m);
console.log(bad.size ? `[work] 문제 ${bad.size}개` : `[work] 모두 통과. 풀이 ${total}번, 실수 ${traps}개를 확인함 (정답과 같아서 정답으로 처리한 실수 ${silent}개)`);
process.exit(bad.size ? 1 : 0);
