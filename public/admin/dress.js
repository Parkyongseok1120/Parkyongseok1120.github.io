// 공통 페이지(AI와 일하는 방식, 소개)의 본문을 화면 모양으로 바꾸는 부분.
// 사이트(src/lib/theme.ts)와 관리자 미리보기(admin.js)가 이 파일을 같이 쓴다. 글은 관리자 화면에서 쓴 그대로다.

/** 프로젝트의 색 이름표. 색은 src/styles/shell.css 의 [data-p] */
const COLORS = { joe: 'joe', mjs: 'mjs', luna: 'luna', 'ue-local-llm-agent': 'agent', 'hermes-game-dev-kit': 'kit', ariadne: 'ari' };
export const colorOf = (id) => COLORS[id] ?? '';

/** 프로젝트 상태를 네모 칸으로. " / "로 나누고, "개발 중"이나 "진행 중"처럼 이어지는 일은 색을 채운 칸(live)으로 낸다 */
export const statusTags = (text) => String(text).split(/\s+\/\s+/).map((t) => t.trim()).filter(Boolean)
  .map((t) => `<span class="tag${/(개발|진행|제작|작업|보수) ?중(?!단)/.test(t) ? ' live' : ''}">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`)
  .join('');

/**
 * 표
 *  - 첫 칸이 프로젝트 이름인 줄에는 그 프로젝트 색을 붙인다. 이름은 mark 가 돌려주는 모양(리틱체 그림)으로 바꾼다
 *  - 프로젝트 이름만 쉼표로 나열한 칸은 색 이름표로 바꾼다
 *  - "91커밋 중 17건"이 있으면 그 비율의 막대를 넣는다
 *  - 바로 윗줄과 첫 칸이 같으면 화면에서는 한 번만 보여 준다
 * projects: [{ id, title }]
 */
function dressTables(html, projects, mark) {
  const key = (t) => colorOf(projects.find((p) => p.title === t.trim())?.id);
  return html.replace(/<table>([\s\S]*?)<\/table>/g, (_, inner) => {
    const heads = [...inner.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1]);
    const label = (i) => ` data-h="${(heads[i] ?? '').replace(/<[^>]+>/g, '').replace(/"/g, '&quot;')}"`;
    let byProject = false;
    let prev = '';
    const body = inner.replace(/<tr>\s*((?:<td[^>]*>[\s\S]*?<\/td>\s*)+)<\/tr>/g, (_r, cells) => {
      const tds = [...cells.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
      const own = key(tds[0]);
      if (own) byProject = true;
      const same = tds[0] !== '' && tds[0] === prev;
      prev = tds[0];
      return `<tr${own ? ` data-p="${own}"` : ''}>${tds.map((t, i) => {
        if (i === 0 && own) return `<td class="nm">${mark(t.trim())}</td>`;
        if (i === 0 && same) return `<td class="same">${t}</td>`;
        const names = t.split(',').map((s) => s.trim());
        if (i > 0 && names.every(key)) {
          return `<td${label(i)}><span class="chips">${names.map((s) => `<span class="chip" data-p="${key(s)}">${s}</span>`).join('')}</span></td>`;
        }
        const c = t.match(/(\d+)커밋 중 (\d+)건/);
        const bar = c && +c[1] > 0
          ? `<span class="share" aria-hidden="true"><i style="width:${Math.min(100, (+c[2] / +c[1]) * 100).toFixed(1)}%"></i></span>` : '';
        return `<td${label(i)}>${t}${bar}</td>`;
      }).join('')}</tr>`;
    });
    return `<table class="${byProject ? 'by-project' : 'rows'}" data-cols="${heads.length}">${body}</table>`;
  });
}

/** 굵은 글씨 한 줄로 시작하는 문단 묶음이 둘 이상이면 칸으로 나눈다 */
function items(html) {
  const parts = html.split(/(?=<p><strong>[^<]*<\/strong><\/p>)/).filter((s) => s.trim());
  if (parts.length < 2 || !parts.every((s) => s.startsWith('<p><strong>'))) return html;
  return `<div class="items">${parts.map((s) => `<div>${s}</div>`).join('')}</div>`;
}

/** 본문 전체. "## 제목"마다 한 덩어리로 묶는다 */
export function dress(html, projects, mark = (t) => t) {
  return dressTables(html, projects, mark).split(/(?=<h2)/).filter((s) => s.trim())
    .map((s) => {
      const m = s.match(/^(<h2[\s\S]*?<\/h2>)([\s\S]*)$/);
      return m ? `<section class="blk">${m[1]}<div class="in">${items(m[2])}</div></section>` : `<section class="blk">${s}</section>`;
    })
    .join('');
}
