// 블로그 글쓰기 화면(티스토리 편집기처럼 화면 전체를 쓴다).
//  - 기본모드: 보이는 그대로 쓴다(contenteditable). 저장 형식은 그대로 Markdown 이다(mdhtml.js 가 바꾼다).
//  - 마크다운 모드: 왼쪽 원문, 오른쪽 미리보기.
//  - 위: 카테고리와 큰 제목. 완료를 누르면 발행 설정(공개·날짜·카테고리·요약·대표 이미지·주소)이 뜬다.
//  - 사진은 버튼, 붙여넣기, 끌어놓기로 넣는다. 쓰는 동안 이 브라우저에 자동으로 임시 저장한다.
//  - 오른쪽 칸에 다른 글을 띄워 놓고 보면서 쓸 수 있다(다른 글 보기).
import { cleanHtml, htmlToMd } from './mdhtml.js?v=3';
import { wireSplitter } from './split.js?v=1';

const DRAFT_PREFIX = 'portfolio-admin-draft:';
const MODE_KEY = 'portfolio-admin-writer-mode';
const LANGS = [
  ['cpp', 'C++'], ['csharp', 'C#'], ['hlsl', 'HLSL'], ['glsl', 'GLSL'], ['python', 'Python'], ['js', 'JavaScript'],
  ['ts', 'TypeScript'], ['json', 'JSON'], ['bash', 'Shell'], ['powershell', 'PowerShell'], ['ini', 'ini'], ['text', '그냥 글자'],
];

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el) el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat(3).filter((x) => x != null && x !== false));
  return el;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const splitTags = (v) => [...new Set(String(v ?? '').split(',').map((t) => t.trim()).filter(Boolean))];
const hhmm = (t) => new Date(t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

// ── 임시 저장(이 브라우저) ──────────────────────────
export const draftKey = (id) => `${DRAFT_PREFIX}${id}`;
export function readDraft(id) {
  try { return JSON.parse(localStorage.getItem(draftKey(id)) ?? 'null'); } catch { return null; }
}
export function dropDraft(id) {
  try { localStorage.removeItem(draftKey(id)); } catch { /* ignore */ }
}
/** 저장하지 않은 채 남은 새 글의 임시 저장본. exists(id) 가 거짓인 것만. */
export function orphanDrafts(exists) {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith(`${DRAFT_PREFIX}blog/`)) continue;
      const id = k.slice(DRAFT_PREFIX.length);
      const d = readDraft(id);
      if (d && !exists(id)) out.push({ id, slug: id.slice(5), ...d });
    }
  } catch { /* ignore */ }
  return out.sort((a, b) => b.at - a.at);
}

// ── 카테고리 고르기(글쓰기 화면과 오른쪽 칸이 같이 쓴다) ──
/**
 * get(): 지금 값(쉼표로 이은 글자), set(v): 바꾼 값, known: [[카테고리, 글 수], …]
 * 돌려주는 요소에 refresh() 가 붙어 있다.
 */
export function tagPicker({ get, set, known, raw = true }) {
  const counts = new Map(known);
  const order = [...known].map(([t]) => t);
  const chips = h('div', { class: 'tagpick', role: 'group', 'aria-label': '카테고리 고르기' });
  const box = raw ? h('input', { type: 'text', placeholder: '예: Unreal Engine, C++' }) : null;
  const paint = () => {
    const cur = splitTags(get());
    if (box && document.activeElement !== box) box.value = get() ?? '';
    const all = [...new Set([...order, ...cur])];
    chips.replaceChildren(...all.map((t) => {
      const on = cur.includes(t);
      return h('button', {
        type: 'button', class: `tagchip${on ? ' on' : ''}`, 'aria-pressed': String(on),
        title: on ? '눌러서 빼기' : '눌러서 넣기', onclick: () => toggle(t),
      }, h('span', { text: t }), counts.get(t) ? h('small', { text: String(counts.get(t)) }) : '');
    }));
    if (!all.length) chips.append(h('small', { class: 'tagnone', text: '아직 카테고리가 없습니다. 아래에서 새로 더하세요.' }));
  };
  const commit = (next) => { set(next.join(', ')); paint(); };
  const toggle = (t) => { const cur = splitTags(get()); commit(cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]); };
  const add = h('input', { type: 'text', placeholder: '새 카테고리 이름' });
  const addIt = () => {
    const v = add.value.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
    if (!v) return;
    const cur = splitTags(get());
    if (!cur.includes(v)) commit([...cur, v]);
    add.value = '';
    add.focus();
  };
  add.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addIt(); } });
  box?.addEventListener('input', () => { set(box.value); paint(); });
  paint();
  const el = h('div', { class: 'tagbox' },
    chips,
    h('div', { class: 'tagadd' }, add, h('button', { type: 'button', class: 'mini', text: '＋ 추가', onclick: addIt })),
    box ? h('label', { class: 'tagraw' }, h('span', { class: 'l', text: '직접 고치기 (쉼표로 구분)' }), box) : '');
  el.refresh = paint;
  return el;
}

// ── 읽기 전용으로 글 그리기(옆에 띄운 글, 글 관리의 미리보기) ──
/** post: { title, date, tags, body } */
export function postView(post, { marked, mediaSrc }) {
  const body = h('div', { class: 'wr-prose' });
  body.innerHTML = marked.parse(post.body ?? '');
  cleanHtml(body);
  body.querySelectorAll('img').forEach((img) => {
    const p = img.getAttribute('src') ?? '';
    img.dataset.src = p;
    img.loading = 'lazy';
    img.src = mediaSrc(p);
  });
  body.querySelectorAll('a[href]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
  if (!body.textContent.trim() && !body.querySelector('img')) body.append(h('p', { class: 'pv-none', text: '본문이 비어 있습니다.' }));
  return h('article', { class: 'pv' },
    h('p', { class: 'pv-meta', text: [post.date, ...splitTags(post.tags)].filter(Boolean).join(', ') }),
    h('h1', { text: post.title }), body);
}

// 옆 칸은 다른 글을 고치러 가도 그대로 남는다
const side = { open: false, id: null, q: '', tag: '', scroll: new Map() };

// ── 글쓰기 화면 ─────────────────────────────────────
/**
 * ctx = {
 *   doc, set(path, v), marked, mediaSrc(p), upload(file) → {sitePath, url, info}, pickMedia() → 경로|null,
 *   knownTags() → [[t, n]], save() → true | 오류 문구(이 글만 저장한다), isDirty(), rename(slug) → null | 오류 문구, canRename(), remove(),
 *   ask(content, buttons), tell(text), mdToolbar(ta), proseSize, canPreview(),
 *   posts() → 이 글을 뺀 글 목록 [{ id, title, date, tags, body, draft, url }], ref: 처음부터 옆에 띄울 글의 id,
 *   onClose({ preview, saved, deleted, discard, next })  discard: 아무것도 쓰지 않은 새 글이라 버린다, next: 이어서 고칠 글의 id
 * }
 */
export function openWriter(ctx) {
  const { doc } = ctx;
  document.getElementById('writer')?.remove();

  let mode = (() => { try { return localStorage.getItem(MODE_KEY) === 'md' ? 'md' : 'rich'; } catch { return 'rich'; } })();
  let saved = null;          // 기본모드에서 마지막으로 본 선택 범위
  let selImg = null;         // 눌러서 고른 사진
  let syncTimer = 0;
  let base = null;
  let draftTimer = 0;
  let closed = false;
  let saving = false;
  /** 지금 사이트에 공개돼 있는 글인가(저장된 상태 기준) */
  const isLive = () => !doc.isNew && !doc.origData?.draft;

  // ── 틀 ──
  const status = h('span', { class: 'wr-auto', role: 'status' });
  const count = h('span', { class: 'wr-count' });
  const modeSeg = h('div', { class: 'wr-seg', role: 'group', 'aria-label': '편집 방식' },
    h('button', { type: 'button', dataset: { v: 'rich' }, text: '기본모드' }),
    h('button', { type: 'button', dataset: { v: 'md' }, text: '마크다운' }));
  const previewBtn = h('button', { type: 'button', text: '사이트에서 보기', title: '글쓰기 화면을 닫고 왼쪽 미리보기로 봅니다(저장 전 내용도 그려집니다)' });
  const delBtn = h('button', { type: 'button', class: 'wr-del', text: '삭제', title: '이 글을 지웁니다. 지우기 전에 한 번 묻습니다.' });
  const saveBtn = h('button', { type: 'button', onclick: () => quickSave() });
  const doneBtn = h('button', { type: 'button', class: 'primary', text: '완료', title: '공개 여부, 발행일, 카테고리, 대표 이미지를 정하고 저장합니다.' });
  const state = h('span', { class: 'wr-state' });
  const docName = h('span', { class: 'wr-doc', 'aria-hidden': 'true' });
  const sideBtn = h('button', { type: 'button', class: 'wr-sidebtn', text: '다른 글 보기', title: '다른 글을 오른쪽에 띄웁니다 (Ctrl+\\)', onclick: () => toggleSide() });
  const top = h('header', { class: 'wr-top' },
    h('button', { type: 'button', class: 'wr-back', text: '← 나가기', title: '관리자 화면으로 돌아갑니다.', onclick: () => leave() }),
    state, docName, status, modeSeg, sideBtn, previewBtn, saveBtn, doneBtn);
  const foot = h('footer', { class: 'wr-foot' }, count, h('span', { class: 'grow' }),
    h('button', { type: 'button', text: '단축키', title: '단축키와 바로 바뀌는 입력', onclick: () => showHelp() }), delBtn);
  /** 글 상태와 저장 버튼. 공개 중인 글은 공개한 채로 저장하고, 나머지는 비공개로 임시저장한다. */
  function paintState() {
    const live = isLive();
    docName.textContent = doc.data.title ?? '';
    const dirty = ctx.isDirty();
    state.className = `wr-state ${live ? 'live' : ''}${dirty ? ' dirty' : ''}`;
    state.textContent = `${doc.isNew && !doc.renamedFrom ? '새 글' : live ? '공개 중' : '비공개'}${dirty ? ', 저장 안 됨' : ''}`;
    saveBtn.textContent = live ? '저장' : '임시저장';
    saveBtn.title = live ? '공개한 채로 고친 내용을 저장합니다 (Ctrl+S)' : '비공개로 저장합니다. 사이트에는 나오지 않습니다 (Ctrl+S)';
  }

  const tools = h('div', { class: 'wr-tools', role: 'toolbar', 'aria-label': '서식' });
  const title = h('textarea', { class: 'wr-title', rows: 1, placeholder: '제목을 입력하세요', spellcheck: false });
  const cats = h('div', { class: 'wr-cats' });
  const body = h('div', { class: 'wr-body wr-prose', contenteditable: 'true', spellcheck: false, 'aria-label': '본문', 'aria-multiline': 'true', role: 'textbox' });
  const ctxBox = h('div', { class: 'wr-ctx', role: 'toolbar', 'aria-label': '고른 항목 도구', hidden: true });
  const page = h('div', { class: 'wr-page' }, cats, title, h('div', { class: 'wr-rule' }), body, ctxBox);
  const mdTa = h('textarea', { class: 'wr-mdta', spellcheck: false, placeholder: 'Markdown 으로 씁니다.' });
  const mdView = h('div', { class: 'wr-mdview wr-prose' });
  const mdPane = h('div', { class: 'wr-md' },
    h('div', { class: 'wr-mdsrc' }, ctx.mdToolbar(mdTa), mdTa),
    h('div', { class: 'wr-mdside' }, h('p', { class: 'wr-mdlabel', text: '미리보기' }), mdView));
  const mdTitle = h('textarea', { class: 'wr-title small', rows: 1, placeholder: '제목을 입력하세요', spellcheck: false });
  const mdCats = h('div', { class: 'wr-cats' });
  const mdWrap = h('div', { class: 'wr-mdwrap' }, h('div', { class: 'wr-mdhead' }, mdCats, mdTitle), mdPane);
  const scroll = h('div', { class: 'wr-scroll' }, page);
  const outline = h('nav', { class: 'wr-outline', 'aria-label': '목차', hidden: true });
  const main = h('div', { class: 'wr-main' }, scroll, outline);
  const sideBar = h('div', { class: 'splitter', 'aria-label': '옆에 띄운 글 너비', hidden: true });
  const sidePane = h('aside', { class: 'wr-side', 'aria-label': '옆에 띄운 글', hidden: true });
  const filePick = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/avif', multiple: true, hidden: true });
  const root = h('div', { id: 'writer', class: 'wr', role: 'dialog', 'aria-label': '블로그 글쓰기' }, top, tools,
    h('div', { class: 'wr-work' }, h('div', { class: 'wr-edit' }, main, mdWrap), sideBar, sidePane), foot, filePick);
  if (ctx.proseSize) root.style.setProperty('--w-size', `${ctx.proseSize}px`);
  document.body.append(root);
  document.body.classList.add('writing');
  // 한국어에는 브라우저 맞춤법 검사가 거의 모든 낱말에 밑줄을 긋는다
  for (const el of [title, mdTitle, body, mdTa]) el.spellcheck = false;
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { /* ignore */ }

  // ── 값 ──
  const set = (path, v) => { ctx.set(path, v); paintState(); scheduleDraft(); };
  const growTitle = (ta) => { ta.style.height = 'auto'; ta.style.height = `${ta.scrollHeight}px`; };

  // ── 카테고리(제목 위) ──
  const paintCats = (box) => {
    const cur = splitTags(doc.data.tags);
    const open = h('button', { type: 'button', class: 'wr-catbtn', text: cur.length ? '카테고리 바꾸기' : '＋ 카테고리', onclick: () => pickCats() });
    box.replaceChildren(...(cur.length ? cur.map((t) => h('span', { class: 'wr-cat', text: t })) : [h('span', { class: 'wr-cat none', text: '카테고리 없음' })]), open);
  };
  const paintAllCats = () => { paintCats(cats); paintCats(mdCats); };
  async function pickCats() {
    const picker = tagPicker({ get: () => doc.data.tags, set: (v) => set('tags', v), known: ctx.knownTags() });
    await ctx.ask(h('div', { class: 'dform' }, h('h3', { text: '카테고리' }), h('small', { text: '눌러서 넣고 뺍니다. 여러 개를 고를 수 있습니다.' }), picker), [['ok', '닫기', true]]);
    paintAllCats();
  }

  // ── 기본모드: 그리기 ──
  function render(md) {
    const tmp = document.createElement('div');
    tmp.innerHTML = ctx.marked.parse(md ?? '');
    cleanHtml(tmp);
    tmp.querySelectorAll('img').forEach((img) => {
      const p = img.getAttribute('src') ?? '';
      img.dataset.src = p;
      img.src = ctx.mediaSrc(p);
    });
    tmp.querySelectorAll('pre > code').forEach((c) => { if (!c.textContent.endsWith('\n')) c.append('\n'); });
    body.replaceChildren(...tmp.childNodes);
    ensureTail();
    paintEmpty();
    paintOutline();
    // 불러온 그대로의 변환 결과를 기억해 둔다. 손대지 않았으면(또는 되돌렸으면) 원문을 그대로 둔다.
    base = { src: String(md ?? ''), md: htmlToMd(body, { srcOf }).trimEnd() };
  }
  function ensureTail() {
    const last = body.lastElementChild;
    if (!last || ['PRE', 'TABLE', 'HR', 'BLOCKQUOTE', 'UL', 'OL'].includes(last.tagName) || last.querySelector?.('img') && !last.textContent.trim()) {
      body.append(h('p', {}, h('br')));
    }
  }
  const paintEmpty = () => body.classList.toggle('is-empty', !body.textContent.trim() && !body.querySelector('img, hr, table, pre'));
  const srcOf = (img) => img.dataset.src || img.getAttribute('src');

  function syncNow() {
    clearTimeout(syncTimer);
    if (mode !== 'rich') return;
    let md = htmlToMd(body, { srcOf });
    if (base && md.trimEnd() === base.md) md = base.src;
    if (md.trimEnd() !== String(doc.data.body ?? '').trimEnd()) set('body', md);
    paintCount();
    paintOutline();
  }
  const changed = () => { paintEmpty(); clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, 300); };
  function paintCount() {
    const text = mode === 'rich' ? body.innerText : String(doc.data.body ?? '');
    const n = text.replace(/\s/g, '').length;
    count.textContent = `글자 ${n.toLocaleString('ko-KR')}`;
    count.title = `공백 포함 ${text.replace(/\n/g, '').length.toLocaleString('ko-KR')}자`;
  }

  // ── 목차(제목이 둘 이상일 때 왼쪽에) ──
  let heads = [];
  function paintOutline() {
    heads = [...body.querySelectorAll('h2, h3, h4')].filter((x) => x.textContent.trim());
    outline.hidden = heads.length < 2;
    outline.replaceChildren(h('p', { text: '목차' }), ...heads.map((x) => h('button', {
      type: 'button', class: `ol-${x.tagName.toLowerCase()}`, text: x.textContent.trim(), title: x.textContent.trim(),
      onclick: () => { scroll.scrollTop += x.getBoundingClientRect().top - scroll.getBoundingClientRect().top - 24; body.focus({ preventScroll: true }); placeCaret(x, true); },
    })));
    markOutline();
  }
  function markOutline() {
    if (outline.hidden) return;
    const line = scroll.getBoundingClientRect().top + 80;
    let on = 0;
    heads.forEach((x, i) => { if (x.getBoundingClientRect().top <= line) on = i; });
    [...outline.querySelectorAll('button')].forEach((b, i) => b.classList.toggle('on', i === on));
  }
  scroll.addEventListener('scroll', () => { markOutline(); placeCtx(); root.classList.toggle('scrolled', scroll.scrollTop > 110); }, { passive: true });

  // ── 선택 범위 ──
  const inBody = (n) => n && body.contains(n.nodeType === 1 ? n : n.parentNode);
  function keepSel() {
    const s = getSelection();
    if (s.rangeCount && inBody(s.anchorNode)) saved = s.getRangeAt(0).cloneRange();
  }
  function restoreSel() {
    const s = getSelection();
    // 커서가 이미 본문 안에 있으면 그대로 쓴다(기억해 둔 자리는 창·목록 상자로 초점이 나갔을 때만 쓴다)
    if (document.activeElement === body && s.rangeCount && inBody(s.anchorNode)) return;
    body.focus({ preventScroll: true });
    if (!saved) return;
    s.removeAllRanges();
    s.addRange(saved);
  }
  function caretEl() {
    const s = getSelection();
    const n = s.rangeCount && inBody(s.anchorNode) ? s.anchorNode : saved?.startContainer;
    if (!n) return null;
    return n.nodeType === 1 ? n : n.parentElement;
  }
  const closestIn = (sel) => { const el = caretEl()?.closest(sel); return el && body.contains(el) ? el : null; };
  const blockOf = () => closestIn('p, h2, h3, h4, blockquote, pre, li, td, th');
  function exec(cmd, val = null) {
    restoreSel();
    document.execCommand(cmd, false, val);
    keepSel();
    changed();
    paintTools();
  }
  function placeCaret(node, atEnd = false) {
    const r = document.createRange();
    r.selectNodeContents(node);
    r.collapse(!atEnd);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
    keepSel();
  }

  // ── 서식 도구 ──
  const blockSel = h('select', { class: 'wr-block', title: '문단 모양 (Ctrl+Alt+0~3)' },
    [['p', '본문'], ['h2', '제목 1'], ['h3', '제목 2'], ['h4', '제목 3']].map(([v, t]) => h('option', { value: v, text: t })));
  blockSel.addEventListener('change', () => setBlock(blockSel.value));
  const tb = (label, tip, fn, cls = '') => h('button', { type: 'button', class: `wr-tb ${cls}`, title: tip, 'aria-label': tip, onmousedown: (e) => e.preventDefault(), onclick: fn }, label);
  const sep = () => h('span', { class: 'wr-sep' });
  const bBtn = tb(h('b', { text: 'B' }), '굵게 (Ctrl+B)', () => exec('bold'));
  const iBtn = tb(h('i', { text: 'I' }), '기울임 (Ctrl+I)', () => exec('italic'));
  const sBtn = tb(h('s', { text: 'S' }), '취소선', () => exec('strikeThrough'));
  tools.append(
    blockSel, sep(), bBtn, iBtn, sBtn, tb('`코드`', '글 속 코드', inlineCode, 'mono'), sep(),
    tb('“ 인용', '인용', toggleQuote), tb('— 구분선', '구분선', () => exec('insertHorizontalRule')), sep(),
    tb('• 목록', '글머리 목록', () => toggleList('ul')), tb('1. 목록', '번호 목록', () => toggleList('ol')), sep(),
    tb('링크', '링크 (Ctrl+K)', editLink), tb('사진', '사진 올려서 넣기 (붙여넣기, 끌어놓기도 됩니다)', pickPhotos), tb('올린 사진', '전에 올려 둔 사진에서 골라 넣기', fromLibrary), tb('코드 블록', '코드 블록', insertCodeBlock), tb('표', '표 넣기', insertTable), sep(),
    tb('↶', '실행 취소 (Ctrl+Z)', () => exec('undo')), tb('↷', '다시 실행 (Ctrl+Y)', () => exec('redo')),
  );

  function showHelp() {
    keepSel();
    const rows = (list) => list.map(([k, t]) => h('div', { class: 'wr-key' }, h('kbd', { text: k }), h('span', { text: t })));
    ctx.ask(h('div', { class: 'wr-help' },
      h('h3', { text: '단축키' }),
      ...rows([['Ctrl+S', '저장 (비공개 글은 임시저장)'], ['Ctrl+B / Ctrl+I', '굵게 / 기울임'], ['Ctrl+K', '링크'], ['Ctrl+Alt+0~3', '본문 / 제목 1~3'], ['Ctrl+Z / Ctrl+Y', '실행 취소 / 다시 실행'], ['Ctrl+클릭', '링크 열기'], ['Ctrl+\\ (₩ 키)', '다른 글 옆에 띄우기 / 닫기']]),
      h('h3', { text: '줄 맨 앞에 치면 바로 바뀌는 입력' }),
      ...rows([['## + 띄어쓰기', '제목 1 (###은 제목 2, ####는 제목 3)'], ['- + 띄어쓰기', '글머리 목록'], ['1. + 띄어쓰기', '번호 목록'], ['> + 띄어쓰기', '인용'], ['```cpp + Enter', '코드 블록 (언어는 생략 가능)'], ['--- + Enter', '구분선'], ['빈 줄에서 Enter', '인용, 목록, 코드 블록에서 나가기']]),
      h('h3', { text: '그 밖에' }),
      ...rows([['`코드`', '글 속 코드'], ['글자 고르고 주소 붙여넣기', '그 글자에 링크 걸기']])),
    [['ok', '닫기', true]]).then(restoreSel);
  }

  function setBlock(tag) {
    const cur = blockOf();
    if (cur && ['PRE', 'TD', 'TH'].includes(cur.tagName)) return;
    exec('formatBlock', cur?.tagName?.toLowerCase() === tag && tag !== 'p' ? '<p>' : `<${tag}>`);
  }
  // 목록은 브라우저 명령을 쓰지 않는다(Chrome 이 <p> 안에 <ul> 을 넣고 커서를 앞으로 옮긴다)
  function toggleList(tag) {
    restoreSel();
    const li = closestIn('li');
    if (li) {
      const list = li.parentElement;
      if (list.tagName.toLowerCase() === tag) {
        // 같은 목록 버튼을 다시 누르면 목록을 문단으로 푼다
        const ps = [...list.children].map((x) => h('p', {}, ...(x.childNodes.length ? x.childNodes : [h('br')])));
        const at = ps[[...list.children].indexOf(li)];
        list.replaceWith(...ps);
        if (at) placeCaret(at, true);
      } else {
        const other = h(tag, {}, ...list.childNodes);
        list.replaceWith(other);
        placeCaret(li, true);
      }
    } else {
      const blk = blockOf();
      if (blk && ['PRE', 'TD', 'TH'].includes(blk.tagName)) return;
      const item = h('li');
      if (blk && blk !== body) {
        item.append(...(blk.childNodes.length ? blk.childNodes : [h('br')]));
        const list = h(tag, {}, item);
        blk.replaceWith(list);
      } else {
        item.append(h('br'));
        body.append(h(tag, {}, item));
      }
      placeCaret(item, true);
    }
    changed();
    paintTools();
  }

  function toggleQuote() {
    if (closestIn('blockquote')) {
      const q = closestIn('blockquote');
      q.replaceWith(...(q.querySelector('p, h2, h3, h4, ul, ol') ? q.childNodes : [h('p', {}, ...q.childNodes)]));
      changed();
      return paintTools();
    }
    // 고른 문단들을 인용 하나로 묶는다(브라우저 명령은 문단마다 따로 만들고, Enter 를 쳐도 빠져나올 수 없다)
    restoreSel();
    const s = getSelection();
    if (!s.rangeCount) return;
    const range = s.getRangeAt(0);
    const picked = [...body.children].filter((x) => ['P', 'H2', 'H3', 'H4', 'UL', 'OL'].includes(x.tagName) && range.intersectsNode(x));
    if (!picked.length) return;
    const q = h('blockquote');
    picked[0].before(q);
    q.append(...picked);
    if (!q.nextElementSibling) q.after(h('p', {}, h('br')));
    placeCaret(q.lastElementChild, true);
    changed();
    paintTools();
  }
  /** 인용의 빈 줄에서 Enter 를 치면 인용 밖으로 나간다. 나갔으면 true. */
  function leaveQuote() {
    const p = closestIn('p');
    const q = p?.parentElement;
    if (q?.tagName !== 'BLOCKQUOTE' || p.textContent.replace(/\u200b/g, '').trim() || p.querySelector('img')) return false;
    const rest = [];
    for (let n = p.nextSibling; n; n = n.nextSibling) rest.push(n);
    q.after(p);
    if (rest.some((n) => n.textContent.trim())) p.after(h('blockquote', {}, ...rest)); else rest.forEach((n) => n.remove());
    if (!q.textContent.trim() && !q.querySelector('img')) q.remove();
    placeCaret(p);
    changed();
    paintTools();
    return true;
  }
  function inlineCode() {
    const code = closestIn('code');
    if (code && !code.closest('pre')) {
      code.replaceWith(...code.childNodes);
      changed();
      return;
    }
    restoreSel();
    const text = getSelection().toString() || '코드';
    exec('insertHTML', `<code>${esc(text)}</code>\u200b`);
  }
  async function editLink() {
    keepSel();
    const a = closestIn('a');
    const url = h('input', { type: 'text', value: a?.getAttribute('href') ?? 'https://', spellcheck: false });
    const label = h('input', { type: 'text', value: a?.textContent ?? (saved ? saved.toString() : ''), spellcheck: false });
    const buttons = [['ok', a ? '바꾸기' : '넣기', true], ...(a ? [['remove', '링크 빼기']] : []), ['cancel', '취소']];
    setTimeout(() => url.select(), 0);
    const r = await ctx.ask(h('div', { class: 'dform' }, h('h3', { text: '링크' }),
      h('label', {}, h('span', { text: '주소' }), url), h('label', {}, h('span', { text: '보이는 글자' }), label)), buttons);
    if (r === 'remove' && a) { a.replaceWith(...a.childNodes); changed(); return; }
    if (r !== 'ok') return restoreSel();
    const href = url.value.trim();
    if (!href || /^\s*(javascript|data|vbscript):/i.test(href)) return restoreSel();
    if (a) { a.setAttribute('href', href); if (label.value.trim()) a.textContent = label.value.trim(); changed(); return; }
    exec('insertHTML', `<a href="${esc(href)}">${esc(label.value.trim() || href)}</a>`);
  }
  async function insertCodeBlock() {
    keepSel();
    const pick = h('select', {}, LANGS.map(([v, t]) => h('option', { value: v, text: t })));
    pick.value = 'cpp';
    const r = await ctx.ask(h('div', { class: 'dform' }, h('h3', { text: '코드 블록' }), h('label', {}, h('span', { text: '언어' }), pick)), [['ok', '넣기', true], ['cancel', '취소']]);
    if (r !== 'ok') return restoreSel();
    restoreSel();
    const text = getSelection().toString();
    const lang = pick.value;
    exec('insertHTML', `<pre data-lang="${lang}"><code class="language-${lang}">${esc(text)}\n</code></pre><p><br></p>`);
    // 넣은 코드 블록 맨 앞에 커서를 접어 둔다(브라우저가 끝 줄바꿈까지 골라 두면 첫 글자에 지워진다)
    const pres = [...body.querySelectorAll('pre')];
    const pre = pres.find((p) => p.contains(caretEl())) ?? pres.at(-1);
    const code = pre?.querySelector('code');
    if (code) {
      if (!code.textContent.endsWith('\n')) code.append('\n');
      code.normalize();
      const r = document.createRange();
      r.setStart(code.firstChild, text ? code.firstChild.length - 1 : 0);
      r.collapse(true);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      keepSel();
    }
  }
  function insertTable() {
    exec('insertHTML', '<table><thead><tr><th>항목</th><th>내용</th></tr></thead><tbody><tr><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td></tr></tbody></table><p><br></p>');
  }

  // 표 고치기
  function cellPos() {
    const cell = closestIn('td, th');
    if (!cell) return null;
    const tr = cell.parentElement;
    const table = cell.closest('table');
    return { cell, tr, table, col: [...tr.children].indexOf(cell), rows: [...table.querySelectorAll('tr')] };
  }
  function addRow() {
    const p = cellPos(); if (!p) return;
    const n = Math.max(...p.rows.map((r) => r.children.length));
    const row = h('tr', {}, Array.from({ length: n }, () => h('td', {}, h('br'))));
    if (p.tr.parentElement.tagName === 'THEAD') {
      let tbody = p.table.querySelector('tbody');
      if (!tbody) { tbody = h('tbody'); p.table.append(tbody); }
      tbody.prepend(row);
    } else p.tr.after(row);
    placeCaret(row.children[Math.min(p.col, n - 1)]);
    changed();
  }
  function addCol() {
    const p = cellPos(); if (!p) return;
    for (const r of p.rows) {
      const ref = r.children[p.col];
      const c = h(r.parentElement.tagName === 'THEAD' ? 'th' : 'td', {}, h('br'));
      if (ref) ref.after(c); else r.append(c);
    }
    placeCaret(p.tr.children[p.col + 1]);
    changed();
  }
  function delRow() {
    const p = cellPos(); if (!p) return;
    if (p.rows.length <= 1) return delTable();
    const next = p.tr.nextElementSibling ?? p.tr.previousElementSibling ?? p.rows.find((r) => r !== p.tr);
    p.tr.remove();
    if (next?.children[p.col]) placeCaret(next.children[p.col]);
    changed();
  }
  function delCol() {
    const p = cellPos(); if (!p) return;
    if (p.tr.children.length <= 1) return delTable();
    for (const r of p.rows) r.children[p.col]?.remove();
    placeCaret(p.tr.children[Math.max(0, p.col - 1)]);
    changed();
  }
  function delTable() {
    const p = cellPos(); if (!p) return;
    const after = p.table.nextElementSibling;
    p.table.remove();
    if (after) placeCaret(after); else ensureTail();
    changed();
  }

  // 사진
  async function insertFiles(files, range) {
    const list = [...files].filter((f) => f.type.startsWith('image/'));
    if (!list.length) return;
    if (range) { saved = range; }
    status.textContent = `사진 ${list.length}장 준비 중…`;
    const html = [];
    for (const f of list) {
      try {
        const up = await ctx.upload(f);
        html.push(`<p><img src="${esc(up.url)}" data-src="${esc(up.sitePath)}" alt=""></p>`);
      } catch (err) {
        ctx.tell(err.message);
      }
    }
    status.textContent = html.length ? `사진 ${html.length}장을 넣었습니다. 저장하면 올라갑니다.` : '';
    if (html.length) exec('insertHTML', html.join(''));
  }
  function pickPhotos() {
    keepSel();
    filePick.click();
  }
  filePick.addEventListener('change', () => { const f = [...filePick.files]; filePick.value = ''; insertFiles(f); });
  async function fromLibrary() {
    keepSel();
    const p = await ctx.pickMedia();
    if (!p) return restoreSel();
    exec('insertHTML', `<p><img src="${esc(ctx.mediaSrc(p))}" data-src="${esc(p)}" alt=""></p>`);
  }
  function selectImg(img) {
    selImg?.classList.remove('sel');
    selImg = img;
    img?.classList.add('sel');
    paintTools();
  }
  async function imgAlt() {
    if (!selImg) return;
    const box = h('input', { type: 'text', value: selImg.getAttribute('alt') ?? '' });
    setTimeout(() => box.select(), 0);
    const r = await ctx.ask(h('div', { class: 'dform' }, h('h3', { text: '사진 설명' }), h('small', { text: '화면 읽기 프로그램과 사진 확대 창에 쓰입니다.' }), box), [['ok', '넣기', true], ['cancel', '취소']]);
    if (r === 'ok') { selImg.setAttribute('alt', box.value.trim()); changed(); }
  }
  function imgCover() {
    if (!selImg) return;
    set('cover', srcOf(selImg));
    status.textContent = '대표 이미지로 정했습니다.';
  }
  function imgDelete() {
    if (!selImg) return;
    const p = selImg.parentElement;
    selImg.remove();
    if (p?.tagName === 'P' && !p.textContent.trim() && !p.querySelector('img')) p.remove();
    selImg = null;
    ensureTail();
    changed();
    paintTools();
  }

  // 지금 자리에 맞는 도구(코드 언어 / 표 / 사진)
  function paintTools() {
    if (mode !== 'rich') return;
    const blk = blockOf();
    const tag = blk?.tagName?.toLowerCase();
    blockSel.value = ['p', 'h2', 'h3', 'h4'].includes(tag) ? tag : 'p';
    blockSel.disabled = ['pre', 'td', 'th'].includes(tag);
    let st = (c) => { try { return document.queryCommandState(c); } catch { return false; } };
    if (!inBody(getSelection().anchorNode)) st = () => false;
    bBtn.setAttribute('aria-pressed', String(st('bold')));
    iBtn.setAttribute('aria-pressed', String(st('italic')));
    sBtn.setAttribute('aria-pressed', String(st('strikeThrough')));
    const kids = [];
    if (selImg && body.contains(selImg)) {
      const isCover = doc.data.cover && doc.data.cover === srcOf(selImg);
      kids.push(h('span', { class: 'wr-ctxl', text: '사진' }),
        tb(isCover ? '대표 이미지 ✓' : '대표 이미지로', '이 사진을 첫 화면 글 카드의 대표 이미지로 씁니다', imgCover),
        tb('설명', '사진 설명(alt)', imgAlt), tb('삭제', '사진 지우기 (Delete)', imgDelete, 'danger'));
    } else if (tag === 'pre') {
      const pre = blk;
      const sel = h('select', { title: '코드 언어' }, LANGS.map(([v, t]) => h('option', { value: v, text: t })));
      const cur = pre.getAttribute('data-lang') ?? '';
      if (!LANGS.some(([v]) => v === cur) && cur) sel.prepend(h('option', { value: cur, text: cur }));
      sel.value = cur || 'text';
      sel.addEventListener('change', () => {
        pre.setAttribute('data-lang', sel.value);
        const code = pre.querySelector('code');
        if (code) code.className = `language-${sel.value}`;
        changed();
      });
      kids.push(h('span', { class: 'wr-ctxl', text: '코드 언어' }), sel,
        tb('블록 지우기', '코드 블록을 지웁니다', () => { const n = pre.nextElementSibling; pre.remove(); if (n) placeCaret(n); ensureTail(); changed(); paintTools(); }, 'danger'));
    } else if (tag === 'td' || tag === 'th') {
      kids.push(h('span', { class: 'wr-ctxl', text: '표' }),
        tb('+ 행', '아래에 행 추가 (마지막 칸에서 Tab)', addRow), tb('+ 열', '오른쪽에 열 추가', addCol),
        tb('− 행', '이 행 지우기', delRow), tb('− 열', '이 열 지우기', delCol), tb('표 지우기', '표 전체 지우기', delTable, 'danger'));
    }
    ctxBox.replaceChildren(...kids);
    ctxFor = !kids.length ? null : selImg && body.contains(selImg) ? selImg : tag === 'pre' ? blk : blk.closest('table');
    placeCtx();
  }
  /** 도구를 고른 사진, 코드, 표의 오른쪽 위에 띄운다. 긴 표나 코드에서는 화면 위쪽에 붙어 따라온다. */
  let ctxFor = null;
  function placeCtx() {
    ctxBox.hidden = !ctxFor || !body.contains(ctxFor);
    if (ctxBox.hidden) return;
    const p = page.getBoundingClientRect();
    const t = ctxFor.getBoundingClientRect();
    const hgt = ctxBox.offsetHeight;
    const seen = scroll.getBoundingClientRect().top - p.top + 8;
    const y = Math.min(Math.max(t.top - p.top - hgt - 4, seen), t.bottom - p.top - hgt - 4);
    ctxBox.style.top = `${Math.round(y)}px`;
    ctxBox.style.right = `${Math.round(p.right - t.right)}px`;
  }

  // ── 기본모드: 입력 처리 ──
  body.addEventListener('input', changed);
  body.addEventListener('keyup', () => { keepSel(); paintTools(); });
  body.addEventListener('mouseup', () => { keepSel(); paintTools(); });
  body.addEventListener('click', (e) => {
    if (e.target.tagName === 'IMG') { selectImg(e.target); e.preventDefault(); }
    else if (selImg) selectImg(null);
    if (e.target.closest('a') && (e.ctrlKey || e.metaKey)) window.open(e.target.closest('a').href, '_blank', 'noopener');
  });
  const onSelChange = () => { if (!closed && mode === 'rich' && inBody(getSelection().anchorNode)) { keepSel(); paintTools(); } };
  document.addEventListener('selectionchange', onSelChange);

  /** 코드 블록 안에 글자를 넣는다. 글자 위치를 직접 세어 넣고 커서를 그 뒤에 둔다.
   *  (브라우저에 맡기면 줄 끝의 줄바꿈 앞에 커서를 두어 다음 글자가 줄바꿈 앞에 들어간다)
   *  코드 끝에는 늘 줄바꿈 하나를 남겨 둔다. 그래야 마지막 빈 줄이 화면에 보인다. 저장할 때는 떼어 낸다. */
  function insertRaw(text) {
    const s = getSelection();
    const pre = blockOf();
    if (!s.rangeCount || pre?.tagName !== 'PRE') return;
    const code = pre.querySelector('code') ?? pre;
    const r = s.getRangeAt(0);
    const head = document.createRange();
    head.selectNodeContents(code);
    head.setEnd(r.startContainer, r.startOffset);
    const start = head.toString().length;
    const end = start + r.toString().length;
    const all = code.textContent;
    let next = all.slice(0, start) + text + all.slice(end);
    const pos = start + text.length;
    // 커서 뒤에 줄바꿈이 하나도 없으면 하나 더 둔다(없으면 방금 넣은 새 줄이 보이지 않는다)
    if (!next.endsWith('\n') || pos >= next.length) next += '\n';
    code.textContent = next;
    const at = document.createRange();
    at.setStart(code.firstChild, Math.min(pos, code.firstChild.length));
    at.collapse(true);
    s.removeAllRanges();
    s.addRange(at);
    keepSel();
    changed();
  }

  /** 줄 맨 앞의 ##, -, 1., >, ```, --- 와 글 속의 `코드` 를 치는 대로 바꾼다. 바꿨으면 true. */
  function autoFormat(key) {
    const blk = blockOf();
    const s = getSelection();
    if (!s.rangeCount || !s.isCollapsed || !inBody(s.anchorNode)) return false;
    if (key === '`') {
      const n = s.anchorNode;
      if (n.nodeType !== 3 || n.parentElement.closest('code, pre')) return false;
      const m = /`([^`]+)$/.exec(n.data.slice(0, s.anchorOffset));
      if (!m) return false;
      const r = document.createRange();
      r.setStart(n, m.index);
      r.setEnd(n, s.anchorOffset);
      s.removeAllRanges();
      s.addRange(r);
      exec('insertHTML', `<code>${esc(m[1])}</code>\u200b`);
      return true;
    }
    if (blk?.tagName !== 'P' || blk.parentElement !== body) return false;
    const r = s.getRangeAt(0).cloneRange();
    r.setStart(blk, 0);
    const head = r.toString();
    if (key === ' ') {
      const tag = { '#': 'h2', '##': 'h2', '###': 'h3', '####': 'h4', '-': 'ul', '*': 'ul', '1.': 'ol', '>': 'quote' }[head];
      if (!tag) return false;
      s.removeAllRanges();
      s.addRange(r);
      document.execCommand('delete');
      if (tag === 'ul' || tag === 'ol') toggleList(tag);
      else if (tag === 'quote') toggleQuote();
      else exec('formatBlock', `<${tag}>`);
      return true;
    }
    if (key === 'Enter' && head === blk.textContent) {
      const code = /^```([\w+#-]*)$/.exec(head);
      if (!code && head !== '---') return false;
      let next = blk.nextElementSibling;
      if (!next || next.tagName !== 'P') { next = h('p', {}, h('br')); blk.after(next); }
      if (code) {
        const lang = { 'c++': 'cpp', 'c#': 'csharp', cs: 'csharp', py: 'python', javascript: 'js', typescript: 'ts', sh: 'bash' }[code[1].toLowerCase()] ?? (code[1].toLowerCase() || 'cpp');
        const inner = h('code', { class: `language-${lang}`, text: '\n' });
        blk.replaceWith(h('pre', { 'data-lang': lang }, inner));
        placeCaret(inner);
      } else {
        blk.replaceWith(h('hr'));
        placeCaret(next);
      }
      changed();
      paintTools();
      return true;
    }
    return false;
  }

  // 띄어쓰기와 ` 는 입력 이벤트로 본다. 한글 입력기가 켜져 있으면 키 이벤트에 글자가 오지 않을 때가 있다.
  body.addEventListener('beforeinput', (e) => {
    if (e.inputType === 'insertText' && !e.isComposing && (e.data === ' ' || e.data === '`') && autoFormat(e.data)) e.preventDefault();
  });

  body.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (selImg && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); imgDelete(); return; }
    if (selImg && !mod) selectImg(null);
    if (mod && e.altKey && /^[0-3]$/.test(e.key)) { e.preventDefault(); setBlock(['p', 'h2', 'h3', 'h4'][Number(e.key)]); return; }
    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); editLink(); return; }
    if (mod && e.key.toLowerCase() === 'u') { e.preventDefault(); return; }    // 밑줄은 Markdown 에 없다
    const blk = blockOf();
    if (e.key === 'Enter' && !mod && !e.altKey && !e.shiftKey && !e.isComposing && (autoFormat('Enter') || leaveQuote())) { e.preventDefault(); return; }
    if (blk?.tagName === 'PRE') {
      if (e.key === 'Enter' && !mod) {
        e.preventDefault();
        // 마지막 빈 줄에서 Enter 를 한 번 더 치면 코드 블록 밖으로 나간다
        const code = blk.querySelector('code') ?? blk;
        const r = getSelection().getRangeAt(0);
        const after = document.createRange();
        after.selectNodeContents(code);
        after.setStart(r.endContainer, r.endOffset);
        const rest = after.toString();
        const before = document.createRange();
        before.selectNodeContents(code);
        before.setEnd(r.startContainer, r.startOffset);
        if (/^\n?$/.test(rest) && /\n$/.test(before.toString())) {
          code.textContent = code.textContent.replace(/\n+$/, '\n');
          let next = blk.nextElementSibling;
          if (!next || next.tagName !== 'P') { next = h('p', {}, h('br')); blk.after(next); }
          placeCaret(next);
          changed();
          return;
        }
        insertRaw('\n');
        return;
      }
      if (e.key === 'Tab') { e.preventDefault(); insertRaw('    '); return; }
    }
    if (e.key === 'Tab' && closestIn('td, th')) {
      e.preventDefault();
      const p = cellPos();
      const cells = [...p.table.querySelectorAll('td, th')];
      const i = cells.indexOf(p.cell) + (e.shiftKey ? -1 : 1);
      if (i >= cells.length) addRow();
      else if (i >= 0) {
        const c = cells[i];
        const r = document.createRange();
        r.selectNodeContents(c);
        if (!c.textContent.trim()) r.collapse(true);
        getSelection().removeAllRanges();
        getSelection().addRange(r);
        keepSel();
      }
    }
  });

  body.addEventListener('paste', (e) => {
    const cd = e.clipboardData;
    if (!cd) return;
    const files = [...cd.files].filter((f) => f.type.startsWith('image/'));
    if (files.length) { e.preventDefault(); keepSel(); insertFiles(files); return; }
    const inPre = blockOf()?.tagName === 'PRE';
    const html = cd.getData('text/html');
    const text = cd.getData('text/plain');
    e.preventDefault();
    // 글자를 고른 채 주소를 붙여넣으면 그 글자에 링크를 건다
    if (!inPre && !getSelection().isCollapsed && /^https?:\/\/\S+$/i.test(text.trim())) { exec('createLink', text.trim()); return; }
    if (inPre || !html) {
      if (inPre) insertRaw(text.replace(/\r\n/g, '\n'));
      else exec('insertText', text);
      return;
    }
    insertHtml(html);
  });
  /** 다른 곳에서 복사한 글을 정리해서 넣는다. 이 사이트의 사진과 링크는 주소를 /shots/…, /blog/… 로 되돌린다. */
  function insertHtml(html) {
    const d = new DOMParser().parseFromString(html, 'text/html');
    const local = (u) => (u.startsWith(`${location.origin}/`) ? u.slice(location.origin.length) : u);
    const srcs = [...d.body.querySelectorAll('img')].map((img) => img.dataset.src || local(img.getAttribute('src') ?? ''));
    d.body.querySelectorAll('img').forEach((img, i) => img.setAttribute('src', srcs[i]));
    d.body.querySelectorAll('a[href]').forEach((a) => a.setAttribute('href', local(a.getAttribute('href'))));
    cleanHtml(d.body);
    d.body.querySelectorAll('img').forEach((img) => {
      const p = img.getAttribute('src') ?? '';
      img.dataset.src = p;
      img.src = ctx.mediaSrc(p);
    });
    exec('insertHTML', d.body.innerHTML);
  }

  body.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.items ?? [])].some((i) => i.kind === 'file')) { e.preventDefault(); body.classList.add('drop'); } });
  body.addEventListener('dragleave', () => body.classList.remove('drop'));
  body.addEventListener('drop', (e) => {
    body.classList.remove('drop');
    const files = [...(e.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith('image/'));
    const r = document.caretRangeFromPoint?.(e.clientX, e.clientY);
    // 옆에 띄운 글에서 끌어온 것은 붙여넣기와 똑같이 정리해서 넣는다
    if (fromSide) {
      e.preventDefault();
      if (r && inBody(r.startContainer)) { body.focus({ preventScroll: true }); getSelection().removeAllRanges(); getSelection().addRange(r); keepSel(); }
      insertHtml(e.dataTransfer.getData('text/html') || esc(e.dataTransfer.getData('text/plain')));
      return;
    }
    if (!files.length) return;
    e.preventDefault();
    insertFiles(files, r ?? null);
  });

  title.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (mode === 'rich') { body.focus(); placeCaret(body.firstElementChild ?? body); } else mdTa.focus();
    }
  });
  for (const t of [title, mdTitle]) {
    t.addEventListener('input', () => {
      set('title', t.value);
      const other = t === title ? mdTitle : title;
      other.value = t.value;
      growTitle(t);
    });
  }

  // ── 다른 글 옆에 띄우기 ──
  let fromSide = false; // 옆 칸에서 끌고 있는 중인가
  sidePane.addEventListener('dragstart', () => { fromSide = true; });
  sidePane.addEventListener('dragend', () => { fromSide = false; });
  wireSplitter(sideBar, { host: root, prop: '--side-w', pane: sidePane, key: 'portfolio-admin-ref-width', min: 300, max: 0.62 });
  function toggleSide(open = !side.open) {
    side.open = open;
    sideBar.hidden = sidePane.hidden = !open;
    sideBtn.setAttribute('aria-pressed', String(open));
    root.classList.toggle('with-side', open);
    if (open) drawSide(); else sidePane.replaceChildren();
  }
  const closeSide = () => h('button', { type: 'button', class: 'x', text: '×', title: '닫기 (Ctrl+\\)', 'aria-label': '옆에 띄운 글 닫기', onclick: () => toggleSide(false) });
  function drawSide() {
    const post = side.id && ctx.posts().find((x) => x.id === side.id);
    if (post) drawSidePost(post); else drawSideList();
  }
  function drawSideList() {
    side.id = null;
    const list = h('div', { class: 'ws-list' });
    const paint = () => {
      const q = side.q.trim().toLowerCase();
      const rows = ctx.posts().filter((x) => (!side.tag || splitTags(x.tags).includes(side.tag)) && (!q || `${x.title} ${x.tags} ${x.body}`.toLowerCase().includes(q)));
      list.replaceChildren(...(rows.length ? rows.map((x) => h('button', { type: 'button', onclick: () => { side.id = x.id; drawSide(); } },
        h('b', { text: x.title }), h('small', { text: [x.date, x.draft ? '비공개' : '', ...splitTags(x.tags)].filter(Boolean).join(', ') }))) : [h('p', { text: '찾는 글이 없습니다.' })]));
    };
    const search = h('input', { type: 'text', placeholder: '제목, 본문에서 찾기', value: side.q, spellcheck: false, 'aria-label': '다른 글 찾기', oninput: () => { side.q = search.value; paint(); } });
    const tag = h('select', { 'aria-label': '카테고리', onchange: () => { side.tag = tag.value; paint(); } },
      h('option', { value: '', text: '모든 카테고리' }), ...ctx.knownTags().filter(([, n]) => n).map(([t]) => h('option', { value: t, text: t })));
    tag.value = side.tag;
    if (tag.selectedIndex < 0) { tag.value = ''; side.tag = ''; }
    sidePane.replaceChildren(
      h('div', { class: 'ws-head' }, h('b', { text: '다른 글' }), h('span', { class: 'grow' }), closeSide()),
      h('div', { class: 'ws-find' }, search, tag), list);
    paint();
  }
  function drawSidePost(post) {
    const view = postView(post, ctx);
    const box = h('div', { class: 'ws-body' }, view);
    const hs = [...view.querySelectorAll('.wr-prose > :is(h2, h3)')].filter((x) => x.textContent.trim());
    const jump = h('select', { 'aria-label': '목차', title: '목차', onchange: () => { box.scrollTop += hs[Number(jump.value)].getBoundingClientRect().top - box.getBoundingClientRect().top - 16; jump.selectedIndex = 0; } },
      h('option', { value: '', text: '목차' }), ...hs.map((x, i) => h('option', { value: String(i), text: `${x.tagName === 'H3' ? '\u2003' : ''}${x.textContent.trim()}` })));
    sidePane.replaceChildren(
      h('div', { class: 'ws-head' },
        h('button', { type: 'button', text: '← 글 목록', title: '다른 글 고르기', onclick: drawSideList }),
        hs.length > 1 ? jump : '', h('span', { class: 'grow' }),
        h('button', { type: 'button', text: '링크 넣기', disabled: !post.url, title: post.url ? '지금 쓰는 글에 이 글의 링크를 넣습니다. 글자를 골라 두었으면 그 글자에 겁니다.' : '공개하지 않은 글은 링크를 넣을 수 없습니다.', onmousedown: (e) => e.preventDefault(), onclick: () => linkTo(post) }),
        h('button', { type: 'button', text: '이 글 고치기', title: '지금 쓰는 글과 자리를 바꿉니다. 저장하지 않은 내용이 있으면 먼저 묻습니다.', onclick: () => leave(post.id) }),
        closeSide()),
      box);
    box.scrollTop = side.scroll.get(post.id) ?? 0;
    box.addEventListener('scroll', () => side.scroll.set(post.id, box.scrollTop), { passive: true });
  }
  /** 지금 커서 자리에 다른 글의 링크를 넣는다 */
  function linkTo(post) {
    if (mode === 'md') {
      const picked = mdTa.value.slice(mdTa.selectionStart, mdTa.selectionEnd);
      mdTa.setRangeText(`[${picked || post.title}](${post.url})`, mdTa.selectionStart, mdTa.selectionEnd, 'end');
      mdTa.dispatchEvent(new Event('input'));
      mdTa.focus();
      return;
    }
    if (!saved || !inBody(saved.startContainer)) placeCaret(body.lastElementChild ?? body, true);
    restoreSel();
    if (getSelection().isCollapsed) exec('insertHTML', `<a href="${esc(post.url)}">${esc(post.title)}</a>`);
    else exec('createLink', post.url);
  }
  const onKey = (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (['Backslash', 'IntlBackslash'].includes(e.code) || e.key === '\\') && !document.querySelector('dialog[open]')) { e.preventDefault(); toggleSide(); }
  };
  document.addEventListener('keydown', onKey);

  // ── 마크다운 모드 ──
  let viewTimer = 0;
  function paintMdView() {
    mdView.innerHTML = ctx.marked.parse(mdTa.value ?? '');
    mdView.querySelectorAll('img').forEach((img) => { img.src = ctx.mediaSrc(img.getAttribute('src')); });
  }
  mdTa.addEventListener('input', () => {
    set('body', mdTa.value);
    paintCount();
    clearTimeout(viewTimer);
    viewTimer = setTimeout(paintMdView, 200);
  });
  mdTa.addEventListener('paste', async (e) => {
    const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    for (const f of files) {
      try {
        const up = await ctx.upload(f);
        mdTa.setRangeText(`\n![](${up.sitePath})\n`, mdTa.selectionStart, mdTa.selectionEnd, 'end');
        mdTa.dispatchEvent(new Event('input'));
      } catch (err) { ctx.tell(err.message); }
    }
  });

  function setMode(m) {
    if (m === 'rich' && mode === 'md') render(doc.data.body);
    if (m === 'md' && mode === 'rich') syncNow();
    mode = m;
    try { localStorage.setItem(MODE_KEY, m); } catch { /* ignore */ }
    modeSeg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === m)));
    root.classList.toggle('md', m === 'md');
    if (m === 'md') { mdTa.value = doc.data.body ?? ''; paintMdView(); growTitle(mdTitle); }
    else { growTitle(title); markOutline(); }
    paintCount();
    paintTools();
  }
  modeSeg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setMode(b.dataset.v); });

  // ── 이 브라우저에 자동 보관 ──
  function scheduleDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      try {
        const d = doc.data;
        localStorage.setItem(draftKey(doc.id), JSON.stringify({ title: d.title, body: d.body, tags: d.tags, summary: d.summary, date: d.date, cover: d.cover, draft: d.draft, at: Date.now() }));
        flashStatus(`자동 보관 ${hhmm(Date.now())}`);
        status.title = '이 브라우저에만 보관했습니다. 파일에 저장하려면 Ctrl+S를 누르세요.';
      } catch { status.textContent = ''; }
    }, 1200);
  }

  // ── 발행 설정 ──
  async function publishPanel() {
    syncNow();
    if (!needTitle()) return;
    const d = doc.data;
    // 새 글과 방금 임시저장한 글은 완료를 누르면 공개 발행을 먼저 고른다
    const asPub = !d.draft || doc.isNew || !!doc.tempSaved;
    const pub = h('input', { type: 'radio', name: 'wrpub', value: 'pub', checked: asPub });
    const priv = h('input', { type: 'radio', name: 'wrpub', value: 'draft', checked: !asPub });
    const date = h('input', { type: 'date', value: d.date ?? '' });
    const summary = h('textarea', { rows: 2, value: d.summary ?? '', placeholder: '비워 두면 나오지 않습니다.' });
    let cover = d.cover ?? '';
    const imgs = [...new Set([...(mode === 'rich' ? [...body.querySelectorAll('img')].map(srcOf) : [...String(d.body ?? '').matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => m[1])), ...(cover ? [cover] : [])])].filter(Boolean);
    const covers = h('div', { class: 'wr-covers' });
    const paintCovers = () => covers.replaceChildren(
      h('button', { type: 'button', class: `wr-cov pat${!cover ? ' on' : ''}`, title: '대표 이미지 없이 무작위 무늬', onclick: () => { cover = ''; paintCovers(); } }, h('span', { text: '무늬' })),
      ...imgs.map((p) => h('button', { type: 'button', class: `wr-cov${cover === p ? ' on' : ''}`, title: p, onclick: () => { cover = p; paintCovers(); } }, h('img', { src: ctx.mediaSrc(p), alt: '' }))),
      h('button', {
        type: 'button', class: 'wr-cov wr-covadd', title: '다른 사진 올리기',
        onclick: async () => {
          const f = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/avif' });
          f.addEventListener('change', async () => {
            if (!f.files[0]) return;
            try { const up = await ctx.upload(f.files[0]); imgs.push(up.sitePath); cover = up.sitePath; paintCovers(); } catch (err) { msg.textContent = err.message; }
          });
          f.click();
        },
      }, h('span', { text: '＋' })));
    paintCovers();
    const slug = h('input', { type: 'text', value: doc.id.slice(5), spellcheck: false, disabled: !ctx.canRename() });
    const picker = tagPicker({ get: () => doc.data.tags, set: (v) => set('tags', v), known: ctx.knownTags(), raw: false });
    const msg = h('p', { class: 'wr-pubmsg', role: 'status' });
    const row = (label, ...kids) => h('div', { class: 'wr-prow' }, h('span', { class: 'wr-pl', text: label }), h('div', { class: 'wr-pv' }, ...kids));
    const form = h('div', { class: 'wr-pub' },
      h('h3', { text: '발행' }),
      row('공개', h('label', { class: 'wr-radio' }, pub, h('span', { text: '공개' })), h('label', { class: 'wr-radio' }, priv, h('span', { text: '비공개 (사이트에 안 나옴)' }))),
      row('발행일', date),
      row('카테고리', picker),
      row('요약', summary),
      row('대표 이미지', covers, h('small', { text: '첫 화면 글 카드 위쪽에 가로 3 : 세로 4로 잘려 나옵니다.' })),
      row('주소', h('div', { class: 'wr-slug' }, h('span', { text: '/blog/' }), slug, h('span', { text: '/' })),
        h('small', { text: ctx.canRename() ? '영문 소문자, 숫자, - 만 씁니다. 공개한 뒤에는 바꿀 수 없습니다.' : '이미 공개한 글의 주소는 바꾸지 않습니다.' })),
      msg);
    if (isLive()) form.querySelector('h3').textContent = '글 설정';
    const label = () => (!pub.checked ? '비공개로 저장' : isLive() ? '저장' : '공개 발행');
    const relabel = () => { const b = document.querySelector('#dlg .dacts .primary'); if (b) b.textContent = label(); };
    pub.addEventListener('change', relabel);
    priv.addEventListener('change', relabel);
    for (;;) {
      const r = await ctx.ask(form, [['go', label(), true], ['cancel', '취소']], { wide: true });
      if (r !== 'go') { paintAllCats(); return; }
      if (ctx.canRename() && slug.value.trim() !== doc.id.slice(5)) {
        const err = ctx.rename(slug.value.trim());
        if (err) { msg.textContent = err; continue; }
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value)) { msg.textContent = '발행일을 골라 주세요.'; continue; }
      if (pub.checked && !String(doc.data.body ?? '').trim()) { msg.textContent = '본문이 비어 있어 공개할 수 없습니다.'; continue; }
      ctx.set('date', date.value);
      ctx.set('summary', summary.value.trim());
      ctx.set('cover', cover);
      ctx.set('draft', !pub.checked);
      paintAllCats();
      const res = await ctx.save();
      if (res === true) {
        doc.tempSaved = false;
        dropDraft(doc.id);
        close({ saved: true });
        return;
      }
      msg.textContent = `저장하지 못했습니다: ${res}`;
    }
  }
  doneBtn.addEventListener('click', publishPanel);

  /** 제목이 비어 있으면 제목 칸으로 보내고 false */
  function needTitle() {
    if (String(doc.data.title ?? '').trim()) return true;
    flashStatus('제목을 적어 주세요.', true);
    (mode === 'rich' ? title : mdTitle).focus();
    return false;
  }
  function flashStatus(text, bad = false) {
    status.textContent = text;
    status.title = '';
    status.classList.toggle('bad', bad);
  }

  // ── 바로 저장(Ctrl+S): 공개 중인 글은 공개한 채로, 나머지는 비공개로 저장하고 글쓰기 화면에 남는다 ──
  async function quickSave() {
    if (closed || saving || document.querySelector('dialog[open]')) return false;
    syncNow();
    if (isBlank()) { flashStatus('아직 쓴 내용이 없습니다.'); return false; }
    if (!ctx.isDirty()) { flashStatus('바뀐 내용이 없습니다.'); return true; }
    if (!needTitle()) return false;
    const live = isLive();
    const before = doc.data.draft;
    if (!live) ctx.set('draft', true);
    saving = true;
    clearTimeout(draftTimer); // 파일에 저장하므로 브라우저 자동 보관은 건너뛴다
    saveBtn.disabled = doneBtn.disabled = true;
    flashStatus('저장하는 중…');
    const res = await ctx.save();
    saving = false;
    saveBtn.disabled = doneBtn.disabled = false;
    if (res !== true) {
      ctx.set('draft', before);
      paintState();
      flashStatus('저장하지 못했습니다.', true);
      ctx.tell(`저장하지 못했습니다: ${res}`);
      return false;
    }
    if (!live) doc.tempSaved = true;
    // 저장하는 동안 더 쓴 내용이 있으면 자동 보관본을 남겨 둔다
    if (ctx.isDirty()) scheduleDraft(); else dropDraft(doc.id);
    flashStatus(`${live ? '저장' : '임시저장'} ${hhmm(Date.now())}`);
    previewBtn.disabled = !ctx.canPreview();
    paintState();
    return true;
  }
  const isBlank = () => doc.isNew && !doc.renamedFrom && ![doc.data.title, doc.data.body, doc.data.summary, doc.data.cover].some((v) => String(v ?? '').trim());

  // ── 나가기 ──
  /** next: 닫고 나서 이어서 고칠 글(옆에 띄운 글). 지금 글이 그 자리로 간다. */
  async function leave(next) {
    if (saving) return;
    syncNow();
    if (isBlank()) return close({ discard: true, next });
    const go = (opts = {}) => { if (next) side.id = doc.id; close({ ...opts, next }); };
    if (!ctx.isDirty()) return go();
    const r = await ctx.ask(h('div', { class: 'dform' },
      h('h3', { text: '저장하지 않은 내용이 있습니다' }),
      h('p', { text: isLive() ? '저장하면 공개 중인 글이 바뀝니다.' : '저장하면 비공개로 보관됩니다. 사이트에는 나오지 않습니다.' }),
      h('p', { text: '저장하지 않고 나가면 관리자 화면의 저장 대기 목록에 남습니다.' })),
    [['save', isLive() ? '저장하고 나가기' : '임시저장하고 나가기', true], ['keep', '저장하지 않고 나가기'], ['cancel', '계속 쓰기']]);
    if (r === 'keep') go();
    else if (r === 'save' && await quickSave()) go({ saved: true });
  }
  delBtn.addEventListener('click', () => ctx.remove());
  previewBtn.addEventListener('click', () => {
    if (!ctx.canPreview()) return ctx.tell('저장하기 전의 새 글은 사이트 미리보기가 없습니다. 마크다운 모드의 오른쪽 미리보기를 보거나, 임시저장을 한 번 한 뒤 보세요.');
    close({ preview: true });
  });

  function close(opts = {}) {
    if (closed) return;
    if (!opts.deleted && !opts.discard) syncNow();
    closed = true;
    clearTimeout(draftTimer);
    document.removeEventListener('selectionchange', onSelChange);
    document.removeEventListener('keydown', onKey);
    sizes.disconnect();
    document.body.classList.remove('writing');
    root.remove();
    ctx.onClose(opts);
  }

  // ── 시작 ──
  title.value = doc.data.title === doc.id.slice(5) ? '' : doc.data.title ?? '';
  mdTitle.value = title.value;
  paintAllCats();
  if (mode === 'rich') render(doc.data.body);
  setMode(mode);
  requestAnimationFrame(() => {
    growTitle(title);
    growTitle(mdTitle);
    (title.value ? (mode === 'rich' ? body : mdTa) : (mode === 'rich' ? title : mdTitle)).focus();
  });
  previewBtn.disabled = !ctx.canPreview();
  paintCount();
  paintState();
  // 창 크기나 옆 칸 너비가 바뀌면 제목 높이와 떠 있는 도구 자리를 다시 맞춘다
  const sizes = new ResizeObserver(() => { growTitle(mode === 'rich' ? title : mdTitle); placeCtx(); markOutline(); });
  sizes.observe(main);
  sizes.observe(mdWrap);
  if (ctx.ref) side.id = ctx.ref;
  toggleSide(!!ctx.ref || side.open);

  // 이 브라우저에 더 최근에 쓴 임시 저장본이 있으면 이어 쓸지 묻는다
  const st = readDraft(doc.id);
  if (st && (st.body !== doc.data.body || st.title !== doc.data.title)) {
    ctx.ask(h('div', { class: 'dform' },
      h('h3', { text: '이 브라우저에 보관된 글이 있습니다' }),
      h('p', { text: `${new Date(st.at).toLocaleString('ko-KR')}에 이 브라우저에 자동 보관한 "${st.title || '제목 없음'}"이 있습니다. 이어서 쓸까요?` }),
      /\/shots\//.test(st.body ?? '') ? h('small', { text: '저장하기 전에 넣은 사진은 다시 넣어야 할 수 있습니다.' }) : ''),
    [['load', '이어서 쓰기', true], ['drop', '보관본 지우기'], ['later', '나중에']]).then((r) => {
      if (r === 'load') {
        for (const k of ['title', 'body', 'tags', 'summary', 'date', 'cover', 'draft']) if (st[k] !== undefined) ctx.set(k, st[k]);
        title.value = mdTitle.value = doc.data.title ?? '';
        growTitle(title); growTitle(mdTitle);
        paintAllCats();
        if (mode === 'rich') render(doc.data.body); else { mdTa.value = doc.data.body ?? ''; paintMdView(); }
        paintCount();
        paintState();
      } else if (r === 'drop') dropDraft(doc.id);
    });
  }
  return { close, quickSave };
}
