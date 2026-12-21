// 글쓰기 화면(기본모드)의 HTML 과 저장 형식인 Markdown 사이를 오간다.
//  - cleanHtml: 붙여 넣은 글이나 불러온 글에서 편집기가 다루는 태그만 남긴다.
//  - htmlToMd: 편집기 내용을 Markdown 으로 바꾼다. 사이트(Astro)와 관리자 미리보기(marked)가 같은 결과를 내는 문법만 쓴다.

const KEEP = {
  P: [], H2: [], H3: [], H4: [], BLOCKQUOTE: [], UL: [], OL: ['start'], LI: [], PRE: ['data-lang'], HR: [],
  TABLE: [], THEAD: [], TBODY: [], TR: [], TH: [], TD: [],
  STRONG: [], B: [], EM: [], I: [], S: [], DEL: [], STRIKE: [], CODE: ['class'], A: ['href'], IMG: ['src', 'alt', 'data-src'], BR: [],
};
const RENAME = { H1: 'H2', H5: 'H4', H6: 'H4', FIGCAPTION: 'P' };
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'CANVAS', 'VIDEO', 'AUDIO', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'FORM', 'META', 'LINK', 'TITLE', 'HEAD']);
const BLOCK = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'UL', 'OL', 'PRE', 'HR', 'TABLE', 'DIV', 'FIGURE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'ASIDE', 'MAIN', 'NAV', 'FIGCAPTION']);

const WRAPPERS = new Set(['DIV', 'SECTION', 'ARTICLE', 'FIGURE', 'MAIN', 'HEADER', 'FOOTER', 'ASIDE', 'NAV']);
const langOf = (el) => /language-([\w+#-]+)/.exec(el?.getAttribute?.('class') ?? '')?.[1] ?? '';

/** <pre> 안의 글자. 줄마다 div/br 로 나눈 코드(웹 코드 보기 화면에서 복사한 것)도 줄바꿈을 살린다. */
function preText(node) {
  const c = node.cloneNode(true);
  c.querySelectorAll('br').forEach((b) => b.replaceWith('\n'));
  c.querySelectorAll('div, p, li').forEach((b) => b.append('\n'));
  return c.textContent.replace(/\u00a0/g, ' ').replace(/\n+$/, '');
}

/** 편집기가 다루는 태그와 속성만 남긴다(root 의 내용이 바뀐다). */
export function cleanHtml(root) {
  const doc = root.ownerDocument;
  const clean = (node) => {
    if (node.nodeType === 3) return [node];
    if (node.nodeType !== 1) return [];
    let tag = node.tagName;
    if (DROP.has(tag)) return [];
    if (tag === 'PRE') {
      const code = node.querySelector('code');
      const lang = node.getAttribute('data-lang') || langOf(code) || langOf(node);
      const pre = doc.createElement('PRE');
      const c = doc.createElement('CODE');
      if (lang) { pre.setAttribute('data-lang', lang); c.className = `language-${lang}`; }
      c.textContent = preText(node);
      pre.append(c);
      return [pre];
    }
    const kids = [...node.childNodes].flatMap(clean);
    tag = RENAME[tag] ?? tag;
    if (WRAPPERS.has(tag)) {
      // 감싸기만 하는 태그는 벗기고, 블록을 품지 않은 것은 문단으로 바꾼다
      const hasBlock = kids.some((k) => k.nodeType === 1 && (BLOCK.has(k.tagName) || k.tagName === 'IMG'));
      if (!hasBlock && kids.some((k) => k.textContent.trim())) {
        const p = doc.createElement('P');
        p.append(...kids);
        return [p];
      }
      return kids;
    }
    if (!KEEP[tag]) return kids;
    const el = doc.createElement(tag);
    for (const name of KEEP[tag]) {
      const v = node.getAttribute(name);
      if (v != null) el.setAttribute(name, v);
    }
    if (tag === 'A' && /^\s*(javascript|data|vbscript):/i.test(el.getAttribute('href') ?? '')) el.removeAttribute('href');
    if (tag === 'CODE') { const l = langOf(node); el.removeAttribute('class'); if (l) el.className = `language-${l}`; }
    el.append(...kids);
    return [el];
  };
  root.replaceChildren(...[...root.childNodes].flatMap(clean));
  return root;
}

// ── HTML → Markdown ─────────────────────────────────

function escapeText(t) {
  return t
    .replace(/\\/g, '\\\\')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/([*_`[\]])/g, '\\$1')
    .replace(/~~/g, '\\~\\~');
}

/** 문단 첫머리가 제목·목록·인용 표시로 읽히지 않게 한다. */
function guardLineStart(s) {
  return s
    .replace(/^(\s*)(\d+)([.)])(\s)/, '$1$2\\$3$4')
    .replace(/^(\s*)([#>+=-])/, '$1\\$2');
}

function wrapMark(inner, mark) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner);
  if (!m[2]) return inner;
  return `${m[1]}${mark}${m[2]}${mark}${m[3]}`;
}

function codeSpan(text) {
  const runs = text.match(/`+/g) ?? [];
  const n = runs.length ? Math.max(...runs.map((r) => r.length)) + 1 : 1;
  const f = '`'.repeat(n);
  const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return `${f}${pad}${text}${pad}${f}`;
}

const urlPart = (u) => String(u ?? '').trim().replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');

function inline(node, o) {
  let s = '';
  for (const c of node.childNodes) s += inlineNode(c, o);
  return s;
}

function inlineNode(c, o) {
  if (c.nodeType === 3) return escapeText(c.nodeValue.replace(/\u200b/g, '').replace(/\u00a0/g, ' ').replace(/\s*\n\s*/g, ' '));
  if (c.nodeType !== 1) return '';
  switch (c.tagName) {
    case 'BR': return '<br>';
    case 'STRONG': case 'B': return wrapMark(inline(c, o), '**');
    case 'EM': case 'I': return wrapMark(inline(c, o), '*');
    case 'S': case 'DEL': case 'STRIKE': return wrapMark(inline(c, o), '~~');
    case 'CODE': return codeSpan(c.textContent.replace(/\u00a0/g, ' '));
    case 'A': {
      const label = inline(c, o) || escapeText(c.getAttribute('href') ?? '');
      const href = c.getAttribute('href');
      return href ? `[${label}](${urlPart(href)})` : label;
    }
    case 'IMG': {
      const src = o.srcOf(c);
      if (!src) return '';
      const alt = (c.getAttribute('alt') ?? '').replace(/[[\]\\]/g, '');
      return `![${alt}](${urlPart(src)})`;
    }
    default: return inline(c, o);
  }
}

/** 문단 끝에 붙는 빈 <br>(편집기가 커서 자리로 넣는 것)을 뗀다. */
const tidy = (s) => s.replace(/(\s*<br>\s*)+$/g, '').replace(/^(\s*<br>\s*)+/g, '').trim();

function list(node, o, depth = 0) {
  const ordered = node.tagName === 'OL';
  let n = Number(node.getAttribute('start')) || 1;
  const lines = [];
  for (const li of node.children) {
    if (li.tagName !== 'LI') continue;
    const marker = ordered ? `${n++}. ` : '- ';
    const pad = ' '.repeat(marker.length);
    let text = '';
    const nested = [];
    for (const c of li.childNodes) {
      if (c.nodeType === 1 && (c.tagName === 'UL' || c.tagName === 'OL')) nested.push(list(c, o, depth + 1));
      else if (c.nodeType === 1 && c.tagName === 'P') text += (text ? '<br>' : '') + inline(c, o);
      else text += inlineNode(c, o);
    }
    lines.push(`${marker}${tidy(text)}`);
    for (const sub of nested) lines.push(sub.split('\n').map((l) => pad + l).join('\n'));
  }
  return lines.join('\n');
}

function table(node, o) {
  const rows = [...node.querySelectorAll('tr')].map((tr) => [...tr.children]
    .filter((c) => c.tagName === 'TD' || c.tagName === 'TH')
    .map((c) => tidy(inline(c, o)).replace(/\|/g, '\\|') || ' '));
  if (!rows.length) return '';
  const w = Math.max(...rows.map((r) => r.length));
  const fill = (r) => [...r, ...Array(w - r.length).fill(' ')];
  const line = (r) => `| ${fill(r).join(' | ')} |`;
  return [line(rows[0]), `|${Array(w).fill('---').join('|')}|`, ...rows.slice(1).map(line)].join('\n');
}

function pre(node) {
  const code = node.querySelector('code');
  const lang = node.getAttribute('data-lang') || /language-([\w+#-]+)/.exec(code?.className ?? '')?.[1] || '';
  const text = (code ?? node).textContent.replace(/\u00a0/g, ' ').replace(/\n+$/, '');
  const runs = text.match(/^`{3,}/gm) ?? [];
  const fence = '`'.repeat(Math.max(3, ...runs.map((r) => r.length + 1)));
  return `${fence}${lang}\n${text}\n${fence}`;
}

function blocks(parent, o) {
  const out = [];
  let buf = '';
  const flush = () => {
    const t = tidy(buf);
    if (t) out.push(guardLineStart(t));
    buf = '';
  };
  for (const c of parent.childNodes) {
    if (c.nodeType === 3) { buf += inlineNode(c, o); continue; }
    if (c.nodeType !== 1) continue;
    const tag = c.tagName;
    if (!BLOCK.has(tag)) { buf += inlineNode(c, o); continue; }
    flush();
    switch (tag) {
      case 'P': case 'FIGCAPTION': {
        // 편집기가 가끔 문단 안에 목록·표 같은 블록을 넣는다. 그때는 안쪽을 블록으로 읽는다.
        if ([...c.children].some((k) => BLOCK.has(k.tagName))) { out.push(...blocks(c, o)); break; }
        const t = tidy(inline(c, o));
        if (t) out.push(guardLineStart(t));
        break;
      }
      case 'H1': case 'H2': { const t = tidy(inline(c, o)).replace(/<br>/g, ' '); if (t) out.push(`## ${t}`); break; }
      case 'H3': { const t = tidy(inline(c, o)).replace(/<br>/g, ' '); if (t) out.push(`### ${t}`); break; }
      case 'H4': case 'H5': case 'H6': { const t = tidy(inline(c, o)).replace(/<br>/g, ' '); if (t) out.push(`#### ${t}`); break; }
      case 'BLOCKQUOTE': {
        const inner = blocks(c, o).join('\n\n');
        if (inner) out.push(inner.split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n'));
        break;
      }
      case 'UL': case 'OL': { const t = list(c, o); if (t) out.push(t); break; }
      case 'PRE': out.push(pre(c)); break;
      case 'HR': out.push('---'); break;
      case 'TABLE': { const t = table(c, o); if (t) out.push(t); break; }
      default: out.push(...blocks(c, o));
    }
  }
  flush();
  return out;
}

/**
 * 편집기 내용을 Markdown 으로.
 * srcOf(img): 그림의 저장용 주소(올리기 전의 임시 주소가 아니라 /shots/… 같은 사이트 주소)를 돌려준다.
 */
export function htmlToMd(root, { srcOf = (img) => img.getAttribute('data-src') || img.getAttribute('src') } = {}) {
  const md = blocks(root, { srcOf }).join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
  return md ? `${md}\n` : '';
}
