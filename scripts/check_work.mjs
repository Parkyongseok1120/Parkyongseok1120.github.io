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
    .replace(/<sup>([\d.]+)<\/sup>/g, '**$1').replace(/√(\([^()]+\)|[\d.]+)/g, 'Math.sqrt($1)').replace(/(cos|sin) ([\d.]+)°/g, 'Math.$1($2*Math.PI/180)')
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
    try { const c = calc(s.put, L, i), r = s.cut === undefined ? c : Math.trunc(c); if (!(Math.abs(r - s.n) <= 1e-9 * Math.max(1, Math.abs(s.n)))) say(`${no}의 식을 계산하면 ${r}, 적은 값은 ${s.n}`); } catch (e) { say(`${no} ${e.message}`); }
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
const sh = new URL('../src/shader/', import.meta.url), { colorOf } = await import(new URL('lines.js', sh)), { light } = await import(new URL('spot.js', sh)); let worst = 0;
const unit = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sat = x => Math.min(1, Math.max(0, x));
/** code/<id>.frag 의 계산을 그대로 옮긴 것 */
const TRUE = {
  highlight(S, N, V, L) { const H = unit(L.map((x, i) => x + V[i])), l = sat(dot(N, L)), s = sat(dot(N, H)) ** S.sharp * (l >= .0001) * +S.strength.toFixed(2); return [.62, .22, .28].map(b => sat(b * (.15 + .85 * l) + s)); },
  rim(S, N, V, L) { const l = sat(dot(N, L)), r = (1 - sat(dot(N, V))) ** S.power * (S.lit === 'on' ? l : 1) * +S.strength.toFixed(2); return [.36, .3, .56].map((b, i) => sat(b * (.25 + .75 * l) + [.45, .85, 1][i] * r)); },
};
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
    // 카메라가 있는 장. 마지막 색을 반올림하지 않은 셰이더의 계산과 비교한다. 화면의 255단계로 1.5를 넘으면 안 된다
    if (TRUE[id]) for (let i = 0; i < 4000; i++) {
      const r = () => Math.random() * 2 - 1, n = unit([r(), r(), r()]), eye = unit([r(), r(), r()]).map(x => x * (3 + 4 * Math.random())), S = { shape: 'ball', yaw: 0, sx: 1, tilt: 0, my: 0, around: Math.round(r() * 180), up: Math.round(r() * 80), sharp: 2 + Math.round((r() + 1) * 127), strength: +(r() + 1).toFixed(2) / 2, power: +(1 + (r() + 1) * 3.5).toFixed(1), lit: i % 2 ? 'on' : 'off', eye, spot: { shape: 'ball', pos: n, nor: n } }, v = w.vals(S);
      check(`${id}/${w.id}`, w, v); if (w.id !== 'pixel') continue;
      const a = colorOf(w.steps(v)), b = TRUE[id](S, n, unit(eye.map((x, k) => x - n[k])), light(S.around, S.up)), d = Math.max(...a.map((x, k) => Math.abs(x - b[k]))) * 255; worst = Math.max(worst, d);
      if (!(d <= 1.5)) bad.add(`${id}: 셰이더의 색과 ${d.toFixed(2)}만큼 다름 ${JSON.stringify(v)}`);
    }
  }
}
// 알고리즘의 장면에 붙은 계산. 장 파일이 Vite 의 기능을 쓰므로 Vite 로 읽는다. 장면마다 마지막 줄의 값이 알고리즘이 구한 값, 화면에 나오는 값과 같아야 한다
const { createServer } = await import('vite');
const vite = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname.replace(/^\/(?=[A-Z]:)/i, ''), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const load = async id => (await vite.ssrLoadModule(`/src/algo/chapters/${id}.js`)).default; let scenes = 0;
/** 장의 값 D 로 끝까지 돌려서 계산이 있는 장면을 모두 본다. shown 은 그 장면에 나오는 값 */
function run(ch, D, shown) {
  const w = ch.work[0];
  ch.trace(D).forEach((f, k) => f.work?.forEach((x, _i) => {
    const v = { ...D, k, _i }, a = shown(f, x); scenes++; check(`${ch.id}/${f.at}`, w, v);
    if (a !== x.to) bad.add(`${ch.id}/${f.at}: 계산한 값 ${x.to}, 장면의 값 ${a} ${JSON.stringify(v)}`);
    if (!w.ask(v) || !w.given(v).length || w.given(v).some(g => g[1] === undefined)) bad.add(`${ch.id}/${f.at}: 질문이나 주어진 값이 없음`);
  }));
}
/** 새 문제를 내고 끝까지 이어서 풀어 본다. 문제는 계산이 있는 장면을 순서대로 하나씩 지나야 한다 */
function solve(ch, S) {
  const w = ch.work[0]; let v = w.gen(S), n = 0; const want = ch.trace(v).filter(f => f.work?.length).length;
  while (v) { w.put(S, v); if (S.k !== v.k - 1) bad.add(`${ch.id}: 문제의 앞 장면이 아님`); w.fin(S); if (S.k !== v.k) bad.add(`${ch.id}: 맞힌 뒤에 장면이 넘어가지 않음`); n++; v = w.next(S); }
  if (n !== want) bad.add(`${ch.id}: 계산이 있는 장면 ${want}개 가운데 ${n}개만 문제로 나옴`);
}
const B = await load('bsearch'), A = await load('astar');
for (let n = 1; n <= 16; n++) for (let exp = 0; exp <= 3000; exp += 10) run(B, { exp, n }, f => f.at === 'mid' ? f.mid : f.high - f.low);
for (let i = 0; i < 200; i++) solve(B, structuredClone(B.state));
const maps = [...new Set([...A.story.map(s => s.to.map), A.predict.to.map])], W = 12, far = (a, b) => Math.abs(a % W - b % W) + Math.abs(Math.floor(a / W) - Math.floor(b / W));
for (const map of maps) for (const mode of ['bfs', 'dijk', 'astar']) {
  const S = { ...structuredClone(A.state), map, mode };
  for (let i = 0; i < 14; i++) { const { k, _i, ...D } = i ? A.work[0].gen(S) : S; run(A, D, (f, x) => f.at === 'done' ? f.sum : f.cost[x.cell] + (mode === 'astar' ? far(x.cell, D.goal) : 0)); }
  for (let i = 0; i < 4; i++) solve(A, { ...S });
}
{ // 명세에 적은 값
  const last = (ch, D, hit) => { const v = ch.trace(D).flatMap((f, k) => f.work?.map((x, _i) => ({ f, x, v: { ...D, k, _i } })) ?? []).find(hit); return v && ch.work[0].steps(v.v).map(s => s.n).join(); };
  const mid = last(B, { exp: 700, n: 16 }, ({ f }) => f.at === 'mid' && f.low === 9 && f.high === 16), nb = last(A, A.state, ({ f, x }) => f.at === 'visit' && x.name === '(3, 4)');
  if (mid !== '7,3,12') bad.add(`명세의 7, 3, 12 대신 ${mid}`); if (nb !== '1,6,0,6,7') bad.add(`명세의 1, 6, 0, 6, 7 대신 ${nb}`);
}
await vite.close();
// 다른 풀이의 제곱근 줄에서 펴지는 과정. 아주 작은 수와 큰 수도 넣는다
for (let i = 0; i < 3000; i++) { const n = 10 ** (-3 + 6 * i / 3000), L = rootSteps(n), r = L.at(-1).n; if (L.some(s => !isFinite(s.n)) || Math.abs(r - Math.sqrt(n)) > 1e-4) bad.add(`√${n}을 구하면 ${r}`); }
// 명세에 적은 값
const { default: P } = await import(new URL('pytha.js', dir)), { default: T } = await import(new URL('trig.js', dir)), { default: F } = await import(new URL('func.js', dir)), end = (c, id, v) => n4(c.work.find(w => w.id === id).steps(v).at(-1).n);
for (const [a, b] of [[end(P, 'height', { l: 3, r: 4, w: 6.38 }), '1.4223'], [end(P, 'height', { l: 13, r: 15, w: 14 }), '12'], [end(T, 'cos30', {}), '0.8660'], [end(F, 'smooth', { t: .4 }), '0.352'], [end(F, 'square', { a: 5, b: 2 }), '9'], [end(T, 'cosx', { th: 30 }), '0.8660']]) if (a !== b) bad.add(`명세의 값 ${b} 대신 ${a}`);
const two = judge(P.work[0].steps({ l: 3, r: 4, w: 6.38 })[0], 12.76); if (two.ok || !two.msg.includes('2배')) bad.add('6.38²에 12.76을 넣었을 때 2배라고 알려 주지 않음');

for (const m of [...bad].slice(0, 40)) console.log('[work]', m);
console.log(bad.size ? `[work] 문제 ${bad.size}개` : `[work] 모두 통과. 풀이 ${total}번(알고리즘의 장면 ${scenes}개), 실수 ${traps}개를 확인함 (정답과 같아서 정답으로 처리한 실수 ${silent}개). 셰이더의 색과 가장 큰 차이 ${worst.toFixed(2)} / 255`);
process.exit(bad.size ? 1 : 0);
