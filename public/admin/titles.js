// 리틱체 큰 제목을 그림(SVG 윤곽선)으로 만드는 부분.
// scripts/make_display_titles.py 와 같은 일을 브라우저에서 한다. GitHub 로 저장할 때는 빌드 서버에
// 리틱체가 없으므로, 관리자 화면이 이 PC 에 설치된 리틱체로 그림을 만들어 내용과 같이 올린다.
// 글꼴 파일은 어디에도 올라가지 않는다(리틱체 라이선스: 이미지 제작은 허용, 글꼴 파일 재배포는 금지).

const SPACE_SCALE = 0.45; // 정방형 글꼴이라 낱말 사이가 너무 벌어져서 줄인다

/** 어떤 문구를 그릴지. make_display_titles.py 의 wanted() 와 같은 목록이어야 한다. */
export function wantedTitles({ site, home, pages, projects }) {
  const out = [
    ['Regular', site?.name],
    ['Light', site?.labels?.closing],
    ['Light', home?.hero?.title],
    ['Light', home?.hero?.titleNarrow],
    ['Regular', home?.intro?.title],
    ...['learning', 'gamemath', 'shader', 'algo'].map((k) => ['Regular', home?.[k]?.title, 1]), // 영문 두 낱말은 줄이면 한 낱말로 읽혀서 글꼴의 띄어쓰기 폭을 그대로 쓴다
    ['Regular', site?.nav?.find((n) => n.href === '/#learning')?.label, 1], // 맨 위 메뉴에서도 리틱체로 쓴다
    ...Object.values(pages ?? {}).map((p) => ['Light', p?.title]),
    ...Object.values(projects ?? {}).map((p) => ['Light', p?.title]),
    // 로고처럼 두 줄로 쌓은 제목(src/lib/theme.ts 의 heroTitleOf)
    ['Light', projects?.['project/mjs']?.title?.trim().replace(' ', '\n')],
    // 첫 화면 카드 안의 프로젝트 이동 버튼(작은 글자라 Regular)
    ...Object.values(projects ?? {}).map((p) => ['Regular', p?.title]),
  ];
  const seen = new Set();
  return out
    .map(([style, text, space]) => ({ style, text: (text ?? '').trim(), space }))
    .filter((t) => t.text && !seen.has(`${t.style}|${t.text}`) && seen.add(`${t.style}|${t.text}`));
}

export const titleKey = (t) => `${t.style}|${t.text}`;

function linePath(font, text, space = SPACE_SCALE) {
  const hhea = font.tables.hhea;
  let lo = hhea.descender;
  let hi = hhea.ascender;
  let x = 0;
  let d = '';
  for (const ch of text) {
    if (font.charToGlyphIndex(ch) === 0) return null; // 리틱체에 없는 글자
    const glyph = font.charToGlyph(ch);
    const adv = glyph.advanceWidth;
    if (ch === ' ') { x += Math.round(adv * space); continue; }
    d += glyph.getPath(x, 0, font.unitsPerEm).toPathData(0);
    const m = glyph.getMetrics();
    if (Number.isFinite(m.yMin) && m.yMax > m.yMin) { lo = Math.min(lo, Math.trunc(m.yMin)); hi = Math.max(hi, Math.trunc(m.yMax)); }
    x += adv;
  }
  return { d, w: x, lo, hi };
}

/**
 * fonts: { Light: opentype Font, Regular: opentype Font }
 * 돌려주는 값: { titles: 생성 파일에 넣을 객체, skipped: 그리지 못한 문구 목록 }
 */
export function buildTitles(fonts, wanted) {
  const titles = {};
  const skipped = [];
  for (const t of wanted) {
    const font = fonts[t.style];
    if (!font) { skipped.push(t.text); continue; }
    const lines = t.text.split('\n').map((s) => s.trim()).filter(Boolean).map((s) => linePath(font, s, t.space));
    if (lines.some((l) => l === null)) { skipped.push(t.text); continue; }
    titles[titleKey(t)] = { ascent: font.tables.hhea.ascender, descent: font.tables.hhea.descender, lines };
  }
  return { titles, skipped };
}

/** 생성 파일의 내용. 열쇠 순서를 고정해서 같은 입력이면 같은 글자가 나오게 한다. */
export function serializeTitles(titles) {
  const sorted = Object.fromEntries(Object.keys(titles).sort().map((k) => [k, titles[k]]));
  return JSON.stringify(sorted);
}
