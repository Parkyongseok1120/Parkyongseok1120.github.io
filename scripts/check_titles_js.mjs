// 브라우저용 제목 생성기(public/admin/titles.js)가 Python 생성기와 같은 결과를 내는지 본다.
// 실행: node scripts/check_titles_js.mjs   (리틱체가 설치된 PC 에서만)
import fs from 'node:fs';
import path from 'node:path';
import * as opentype from '../public/admin/vendor/opentype.module.js';
import { wantedTitles, buildTitles } from '../public/admin/titles.js';

const parse = opentype.parse ?? opentype.default?.parse;
const fontDir = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'Windows', 'Fonts');
const load = (style) => {
  const b = fs.readFileSync(path.join(fontDir, `REATIC-${style}.ttf`));
  return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf-8'));
const dir = (d) => Object.fromEntries(fs.readdirSync(d).filter((n) => n.endsWith('.json')).map((n) => [n, read(path.join(d, n))]));

const wanted = wantedTitles({
  site: read('src/data/site.json'),
  home: read('src/data/home.json'),
  pages: dir('src/content/pages'),
  projects: dir('src/content/projects'),
});
const { titles, skipped } = buildTitles({ Light: load('Light'), Regular: load('Regular') }, wanted);
const py = read('src/data/display-titles.generated.json');

/** 경로 글자에서 x, y 좌표의 최소·최대를 구한다. */
function extent(d) {
  const xs = [];
  const ys = [];
  for (const [, cmd, rest] of d.matchAll(/([MLQCTSHVZ])([^MLQCTSHVZ]*)/gi)) {
    const n = (rest.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    if (cmd === 'H') xs.push(...n);
    else if (cmd === 'V') ys.push(...n);
    else n.forEach((v, j) => (j % 2 ? ys : xs).push(v));
  }
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
}

let bad = 0;
const keys = new Set([...Object.keys(titles), ...Object.keys(py)]);
for (const k of keys) {
  const a = titles[k];
  const b = py[k];
  if (!a || !b) { console.log('한쪽에만 있음:', JSON.stringify(k), a ? 'JS' : 'Python'); bad++; continue; }
  a.lines.forEach((l, i) => {
    const m = b.lines[i];
    const same = l.w === m.w && l.lo === m.lo && l.hi === m.hi && a.ascent === b.ascent && a.descent === b.descent;
    // 선을 적는 방식(H, V 줄임 등)이 달라 d 글자는 서로 다르다. 그려지는 범위가 같은지 본다.
    const ea = extent(l.d);
    const eb = extent(m.d);
    const close = ea.every((v, j) => Math.abs(v - eb[j]) <= 1);
    if (!same || !close) { console.log('다름:', JSON.stringify(k), i, { js: [l.w, l.lo, l.hi, ...ea], py: [m.w, m.lo, m.hi, ...eb] }); bad++; }
  });
}
console.log(`제목 ${keys.size}개 비교, 다른 것 ${bad}개, 못 그린 것 ${skipped.length}개`);
process.exit(bad ? 1 : 0);
