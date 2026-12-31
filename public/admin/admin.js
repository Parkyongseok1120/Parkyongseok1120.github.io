// 관리자 화면. 왼쪽은 사이트 미리보기(같은 사이트를 그대로 띄운 것), 오른쪽은 고치는 칸.
//  - 칸을 고치면 미리보기에 바로 그려진다(저장 전).
//  - 미리보기에서 글자나 사진 자리를 누르면 오른쪽의 그 칸으로 간다.
//  - 저장: 로컬(npm run dev)에서는 이 PC 의 파일을, 배포본에서는 GitHub 저장소를 고친다(backends.js).
import { Marked } from './vendor/marked.esm.js';
import { DOCS, PAGE_IDS, pageDoc, projectDoc, blankProject, blogDoc, blankBlog, styleVars } from './schema.js?v=14';
import { detectLocal, makeLocal, makeGitHub } from './backends.js';
import { wantedTitles, buildTitles, serializeTitles, titleKey } from './titles.js?v=6';
import { dress, statusTags } from './dress.js?v=2';
import { passkeySupported, savedPasskey, forgetPasskey, lockWithPasskey, unlockWithPasskey, passkeyError } from './passkey.js';
import { openWriter, postView, tagPicker, orphanDrafts, readDraft, dropDraft, draftKey } from './writer.js?v=6';
import { wireSplitter } from './split.js?v=1';

// 범위를 적는 물결표(19~22ms)가 취소선이 되지 않게 한다. src/lib/site.ts 와 같은 규칙.
const tokenizer = {
  del(src) {
    const m = /^~~(?=[^\s~])([\s\S]*?[^\s~])~~(?=[^~]|$)/.exec(src);
    if (!m) return undefined;
    return { type: 'del', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
  },
};
// 블로그 글은 사이트에서 Astro 가 그린다. 아래의 굵은 글씨 규칙이 거기에는 없으므로 미리보기도 똑같이 둔다.
const blogMarked = new Marked({ tokenizer });
const marked = new Marked({
  tokenizer: {
    ...tokenizer,
    // `**이름(약어)**만`처럼 닫는 별표 뒤에 조사가 바로 붙어도 굵게 만든다. 나머지는 원래 규칙(false)으로 넘긴다.
    emStrong(src) {
      const m = /^\*\*(?=\S)([^*\n]*[^\s*])\*\*(?=[가-힣])/.exec(src);
      if (!m) return false;
      return { type: 'strong', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
    },
  },
});

const TITLES_FILE = 'src/data/display-titles.generated.json';
const LOGIN_KEY = 'portfolio-admin-login';
const NAV_COLLAPSED_KEY = 'portfolio-admin-nav-collapsed';
const PANEL_OFF_KEY = 'portfolio-admin-panel-hidden';
const VP_WIDTH = { pc: 1280, tablet: 768, mobile: 390 }; // 미리보기를 그리는 폭
const MAX_UPLOAD = 25 * 1024 * 1024;

const S = {
  backend: null,
  docs: new Map(),     // id → { id, def, data, orig, origData, shown, isNew, format }
  deleted: new Map(),  // id → 삭제 예정인 기존 doc (저장 시 실제 삭제, 되돌리기로 복구)
  current: 'home',
  navFilter: '',
  navGroups: new Set(['pages', 'game', 'ai', 'research', 'blog', 'global']),
  uploads: new Map(),  // '/shots/이름' → { blob, url, saved }
  mode: 'edit',        // edit: 미리보기를 누르면 칸으로 감 / move: 링크를 따라감
  open: new Set(),     // 펼쳐 둔 묶음
  seen: new Set(),
  stale: new Set(),    // 개수·순서가 바뀌어서 저장 전에는 미리보기에 못 그리는 목록
  fonts: null,         // 연결한 리틱체 { Light, Regular }
  titles: null,        // GitHub 에 올라가 있는 제목 그림
  busy: false,
  scrollY: null,
  writer: null,        // 열려 있는 블로그 글쓰기 화면
  view: 'site',        // site: 미리보기와 칸 / posts: 블로그 글 관리
  siteDoc: 'home',     // 사이트 화면으로 돌아왔을 때 열 문서(마지막으로 본 것)
  posts: { q: '', state: 'all', tag: '', sort: 'new', sel: null, rows: [], shown: '' }, // sel: 옆에 보이는 글
};

// ── 작은 도구 ───────────────────────────────────────
const $ = (sel, root = document) => root.querySelector(sel);
/** 이 PC 시각 기준 오늘(YYYY-MM-DD). toISOString 은 UTC 라 한국 새벽에는 어제가 된다. */
const localToday = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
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
const getAt = (obj, path) => (path ? path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj) : obj);
function setAt(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], obj)[last] = value;
}
const splitRef = (ref) => { const i = ref.indexOf(':'); return [ref.slice(0, i), ref.slice(i + 1)]; };
const isVideo = (v) => /\.(mp4|webm)$/i.test(v ?? '');
const fmtSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`);
const isDirty = (d) => d.isNew || JSON.stringify(d.data) !== d.orig;
const dirtyDocs = () => [...S.docs.values()].filter(isDirty);
const totalPending = () => dirtyDocs().length + S.deleted.size;
const docLabel = (d) => (d.id.startsWith('project/') || d.id.startsWith('blog/') ? d.data.title || d.id.split('/')[1] : d.def.label);
const docUrl = (d) => (d.def.url ? d.def.url(d.data) : null);
const frameUrl = (url) => (S.backend?.kind === 'github' ? `${url}${url.includes('?') ? '&' : '?'}_=${Date.now()}` : url);

function say(text, kind = '', link) {
  const el = $('#status');
  el.className = kind;
  const kids = () => [text, link ? h('a', { href: link.href, target: '_blank', rel: 'noopener', text: link.text }) : ''];
  el.replaceChildren(...kids());
  el.title = text;
  // 저장 결과와 오류는 눈에 띄게 아래에도 띄운다. 오류는 누를 때까지 남는다.
  const toast = $('#toast');
  clearTimeout(say.timer);
  toast.hidden = !kind;
  if (!kind) return;
  toast.className = kind;
  toast.replaceChildren(...kids());
  toast.onclick = () => { toast.hidden = true; };
  if (kind === 'ok') say.timer = setTimeout(() => { toast.hidden = true; }, link ? 7000 : 3500);
}

/** 물어보는 창. buttons: [[값, 글자, 강조?]]. 누른 값을 돌려준다(Esc 는 마지막 버튼 값).
 *  내용 안에서 닫으려면 content.dispatchEvent(new CustomEvent('pick', { detail: 값 })) */
function ask(content, buttons, { wide = false } = {}) {
  const dlg = $('#dlg');
  dlg.classList.toggle('wide', wide);
  return new Promise((done) => {
    const close = (v) => { dlg.classList.remove('wide'); dlg.close(); done(v); };
    dlg.replaceChildren(
      h('div', { class: 'dbody' }, typeof content === 'string' ? content.split('\n').map((t) => h('p', { text: t })) : content),
      h('div', { class: 'dacts' }, buttons.map(([v, label, primary]) =>
        h('button', { type: 'button', class: primary ? 'primary' : '', text: label, onclick: () => close(v) }))),
    );
    if (typeof content !== 'string') content.addEventListener('pick', (ev) => close(ev.detail), { once: true });
    dlg.oncancel = (ev) => { ev.preventDefault(); close(buttons[buttons.length - 1][0]); };
    dlg.showModal();
  });
}
const tell = (text) => ask(text, [['ok', '확인', true]]);

// ── 읽기 ────────────────────────────────────────────
async function loadDoc(id, def) {
  const raw = await S.backend.read(def.file);
  if (raw == null) return;
  const data = JSON.parse(raw);
  const orig = JSON.stringify(data);
  S.docs.set(id, { id, def, data, orig, origData: JSON.parse(orig), shown: JSON.parse(orig), isNew: false });
}

function unquoteYaml(s) {
  const t = String(s ?? '').trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    try { return t.startsWith('"') ? JSON.parse(t) : t.slice(1, -1).replace(/''/g, "'"); } catch { return t.slice(1, -1); }
  }
  return t;
}

function parseBlogMd(raw, slug) {
  const text = String(raw ?? '').replace(/\r\n/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  const fm = m ? m[1] : '';
  const body = m ? m[2].replace(/^\n+/, '') : text;
  const lines = fm.split('\n');
  let title = slug;
  let date = new Date().toISOString().slice(0, 10);
  let summary = '';
  let cover = '';
  let draft = false;
  const tags = [];
  let inTags = false;
  for (const line of lines) {
    if (inTags) {
      const item = /^\s*-\s+(.+)$/.exec(line);
      if (item) { tags.push(unquoteYaml(item[1])); continue; }
      inTags = false;
    }
    const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    const [, k, v] = kv;
    if (k === 'title') title = unquoteYaml(v);
    else if (k === 'date') date = unquoteYaml(v).slice(0, 10);
    else if (k === 'summary') summary = unquoteYaml(v);
    else if (k === 'cover') cover = unquoteYaml(v);
    else if (k === 'draft') draft = unquoteYaml(v).toLowerCase() === 'true';
    else if (k === 'tags') {
      const trimmed = v.trim();
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        trimmed.slice(1, -1).split(',').map((x) => unquoteYaml(x)).filter(Boolean).forEach((x) => tags.push(x));
      } else if (!trimmed) {
        inTags = true;
      } else {
        tags.push(unquoteYaml(trimmed));
      }
    }
  }
  return { title, date, tags: tags.join(', '), summary, cover, draft, body };
}

function serializeBlogMd(d) {
  const tags = String(d.tags ?? '').split(',').map((t) => t.trim()).filter(Boolean);
  const q = (v) => JSON.stringify(String(v ?? ''));
  const fm = [
    '---',
    `title: ${q(d.title || '제목 없음')}`,
    `date: ${(d.date || new Date().toISOString().slice(0, 10)).trim()}`,
    `tags: [${tags.map(q).join(', ')}]`,
    `summary: ${q(d.summary ?? '')}`,
  ];
  if (d.cover) fm.push(`cover: ${q(d.cover)}`);
  fm.push(`draft: ${d.draft ? 'true' : 'false'}`);
  fm.push('---', '');
  return `${fm.join('\n')}\n${String(d.body ?? '').replace(/\r\n/g, '\n').trimEnd()}\n`;
}

function serializeDoc(d) {
  return d.format === 'md' ? serializeBlogMd(d.data) : `${JSON.stringify(d.data, null, 2)}\n`;
}

async function loadBlogDoc(slug) {
  const def = blogDoc(slug);
  const raw = await S.backend.read(def.file);
  if (raw == null) return;
  const data = parseBlogMd(raw, slug);
  const orig = JSON.stringify(data);
  S.docs.set(`blog/${slug}`, { id: `blog/${slug}`, def, data, orig, origData: JSON.parse(orig), shown: JSON.parse(orig), isNew: false, format: 'md' });
}

async function loadAll() {
  S.docs.clear();
  S.deleted.clear();
  const [projFiles, blogFiles] = await Promise.all([
    S.backend.list('src/content/projects/'),
    S.backend.list('src/content/blog/').catch(() => []),
  ]);
  const slugs = projFiles.filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -5));
  const postSlugs = blogFiles.filter((n) => n.endsWith('.md')).map((n) => n.slice(0, -3));
  await Promise.all([
    ...Object.entries(DOCS).map(([id, def]) => loadDoc(id, def)),
    ...PAGE_IDS.map((id) => loadDoc(`page/${id}`, pageDoc(id))),
    ...slugs.map((s) => loadDoc(`project/${s}`, projectDoc(s))),
    ...postSlugs.map((s) => loadBlogDoc(s)),
  ]);
  if (S.backend.kind === 'github') {
    const t = await S.backend.read(TITLES_FILE);
    S.titles = t ? JSON.parse(t) : {};
  }
}

// ── 왼쪽 사이드바 탐색 및 문서 고르기 ────────────────
function projectIds(group) {
  const rank = { game: 0, research: 1, ai: 2 };
  return [...S.docs.values()]
    .filter((d) => d.id.startsWith('project/') && (!group || d.data.group === group))
    .sort((a, b) => (rank[a.data.group] - rank[b.data.group]) || (a.data.order - b.data.order))
    .map((d) => d.id);
}

function blogIds() {
  return [...S.docs.values()]
    .filter((d) => d.id.startsWith('blog/'))
    .sort((a, b) => String(b.data.date ?? '').localeCompare(String(a.data.date ?? '')) || a.id.localeCompare(b.id))
    .map((d) => d.id);
}

function docCategoryLabel(d) {
  if (!d) return '';
  if (d.id === 'home' || d.id.startsWith('page/')) return '화면';
  if (d.id.startsWith('project/')) return { game: '게임 프로젝트', ai: 'AI 프로젝트', research: '개인 연구' }[d.data.group] ?? '프로젝트';
  if (d.id.startsWith('blog/')) return '블로그 글';
  return '사이트 설정';
}

function updateCrumb() {
  const cur = S.docs.get(S.current);
  const crumb = $('#crumb');
  if (S.view === 'posts') return crumb.replaceChildren();
  if (crumb && cur) {
    crumb.replaceChildren(h('span', { class: 'cg', text: `${docCategoryLabel(cur)} /` }), h('span', { class: 'ct', text: docLabel(cur) }));
  }
  const live = $('#openLive');
  if (live) {
    const href = docUrl(cur) || framePath() || '/';
    live.href = href;
  }
}

function renderNav() {
  const tree = $('#navtree');
  if (!tree) return;
  if (S.view === 'posts') {
    tree.replaceChildren(...postsNav());
    updateCrumb();
    return;
  }
  const q = S.navFilter.trim().toLowerCase();
  const match = (text, extra = '') => !q || `${text} ${extra}`.toLowerCase().includes(q);

  const navBtn = (id, label, { dirty = false, tag = '', active = false } = {}) =>
    h('button', {
      type: 'button',
      class: `ni${active ? ' active' : ''}`,
      title: label,
      onclick: () => openDoc(id, { writer: true }),
    },
      dirty ? h('span', { class: 'ndot', title: '저장 안 한 변경 있음' }) : '',
      h('span', { class: 'nl', text: label }),
      tag ? h('span', { class: 'ntag', text: tag }) : '');

  const groupBox = (key, title, items, { count, addGroup } = {}) => {
    if (q && items.length === 0) return null;
    const isOpen = !!q || S.navGroups.has(key);
    const addBtn = addGroup
      ? h('button', {
          type: 'button', class: 'ng-add', text: '＋', title: `${title} 추가`,
          onclick: (e) => { e.preventDefault(); e.stopPropagation(); newProject(addGroup); },
        })
      : '';
    const d = h('details', { class: 'ng', open: isOpen },
      h('summary', {},
        h('span', { text: title }),
        count != null ? h('span', { class: 'ncount', text: `(${count})` }) : '',
        addBtn),
      h('div', { class: 'ng-list' }, items));
    d.addEventListener('toggle', () => {
      if (q) return;
      if (d.open) S.navGroups.add(key); else S.navGroups.delete(key);
    });
    return d;
  };

  const docItem = (id, { reorderIds } = {}) => {
    const d = S.docs.get(id);
    if (!d) return null;
    const label = docLabel(d);
    if (!match(label, `${d.id} ${d.data.summary ?? ''} ${d.data.tags ?? ''}`)) return null;
    const tag = d.data.draft ? (id.startsWith('blog/') ? '비공개' : '숨김') : d.isNew ? '새 글' : '';
    const btn = navBtn(id, label, { dirty: isDirty(d), tag, active: S.current === id });
    if (!reorderIds || q || reorderIds.length < 2) return btn;
    const idx = reorderIds.indexOf(id);
    return h('div', { class: 'ni-row' },
      btn,
      h('span', { class: 'ni-ops' },
        h('button', { type: 'button', text: '↑', title: '위로 이동', disabled: idx <= 0, onclick: (e) => { e.stopPropagation(); moveProject(id, -1); } }),
        h('button', { type: 'button', text: '↓', title: '아래로 이동', disabled: idx >= reorderIds.length - 1, onclick: (e) => { e.stopPropagation(); moveProject(id, 1); } })));
  };

  const pageItems = ['home', ...PAGE_IDS.map((p) => `page/${p}`)].map((id) => docItem(id)).filter(Boolean);
  const gameIds = projectIds('game');
  const aiIds = projectIds('ai');
  const researchIds = projectIds('research');
  const bIds = blogIds();
  const gameItems = gameIds.map((id) => docItem(id, { reorderIds: gameIds })).filter(Boolean);
  const aiItems = aiIds.map((id) => docItem(id, { reorderIds: aiIds })).filter(Boolean);
  const researchItems = researchIds.map((id) => docItem(id, { reorderIds: researchIds })).filter(Boolean);
  // 글은 블로그 글 화면에서 고른다. 여기서는 검색했을 때와 미리보기로 보고 있을 때만 나온다
  const postItems = bIds.filter((id) => q || S.current === id).map((id) => docItem(id)).filter(Boolean);

  const globalItems = ['site', 'style'].map((id) => docItem(id)).filter(Boolean);

  const groups = [
    groupBox('pages', '화면', pageItems, { count: pageItems.length }),
    groupBox('game', '게임 프로젝트', gameItems, { count: gameIds.length, addGroup: 'game' }),
    groupBox('ai', 'AI 프로젝트', aiItems, { count: aiIds.length, addGroup: 'ai' }),
    (researchIds.length > 0 || !q)
      ? groupBox('research', '개인 연구', researchItems.length ? researchItems : [
          h('button', { type: 'button', class: 'ni action', text: '＋ 개인 연구 추가', onclick: () => newProject('research') }),
        ], { count: researchIds.length, addGroup: 'research' })
      : null,
    postItems.length ? groupBox('blog', '블로그 글', postItems) : null,
    groupBox('global', '사이트 설정', globalItems),
  ].filter(Boolean);

  if (groups.length === 0) {
    tree.replaceChildren(h('p', { class: 'navempty', text: `"${S.navFilter}"와 일치하는 문서가 없습니다.` }));
  } else {
    tree.replaceChildren(...groups);
  }
  updateCrumb();
}

function updateStatus() {
  const n = totalPending();
  $('#save').disabled = n === 0 || S.busy;
  $('#discard').disabled = n === 0 || S.busy;
  const parts = [];
  if (dirtyDocs().length) parts.push(`수정 ${dirtyDocs().length}`);
  if (S.deleted.size) parts.push(`삭제 ${S.deleted.size}`);
  $('#dirty').hidden = !parts.length;
  $('#dirty').textContent = `저장 대기: ${parts.join(', ')}`;
  renderNav();
  if (S.view === 'posts' && !S.writer) drawPosts();
}

function openDoc(id, { navigate = true, writer = false } = {}) {
  const doc = S.docs.get(id);
  if (!doc) return;
  S.current = id;
  if (!id.startsWith('blog/')) S.siteDoc = id;
  setView('site');
  renderNav();
  renderPanel();
  const url = docUrl(doc);
  if (navigate && url && !doc.isNew && framePath() !== url) frame().src = frameUrl(url);
  updateCrumb();
  if (writer && id.startsWith('blog/') && !S.writer) launchWriter(id);
}

/** 블로그 글의 카테고리별 글 수(많은 순) */
function blogTagCounts() {
  const counts = new Map();
  for (const id of blogIds()) {
    for (const t of new Set(String(S.docs.get(id)?.data?.tags ?? '').split(',').map((x) => x.trim()).filter(Boolean))) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  // 사이트 공통의 기본 카테고리는 글이 없어도 고를 수 있게 0개로 넣는다
  for (const t of String(S.docs.get('site')?.data?.blogCategories ?? '').split(',').map((x) => x.trim()).filter(Boolean)) {
    if (!counts.has(t)) counts.set(t, 0);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
}

/** 새 글이나 아직 공개하지 않은 글의 주소(파일 이름)를 바꾼다. 문제가 있으면 그 문구를 돌려준다.
 *  이미 파일로 저장한 초안은 저장할 때 옛 파일을 지우고 새 파일을 만든다. 처음 주소로 돌아오면 그 삭제를 거둔다. */
function renameBlog(doc, s) {
  if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(s)) return '주소는 영문 소문자, 숫자, - 로 2자 이상이어야 합니다.';
  const target = `blog/${s}`;
  const back = doc.renamedFrom?.id === target;
  if (!back && (S.docs.has(target) || S.deleted.has(target))) return '이미 있는 주소입니다.';
  const old = doc.id;
  S.docs.delete(old);
  if (back) {
    S.deleted.delete(target);
    Object.assign(doc, { isNew: false, orig: doc.renamedFrom.orig, origData: JSON.parse(doc.renamedFrom.orig), renamedFrom: null });
  } else if (!doc.isNew) {
    const gone = { ...doc, data: JSON.parse(doc.orig) };
    S.deleted.set(old, gone);
    Object.assign(doc, { isNew: true, orig: '', origData: {}, renamedFrom: gone });
  }
  doc.id = target;
  doc.def = blogDoc(s);
  S.docs.set(doc.id, doc);
  if (S.current === old) S.current = doc.id;
  const st = readDraft(old);
  if (st) { try { localStorage.setItem(draftKey(doc.id), JSON.stringify(st)); } catch { /* ignore */ } dropDraft(old); }
  updateStatus();
  return null;
}

/** 옆에 띄우거나 읽기 전용으로 그릴 때 쓰는 글 정보. url 은 지금 공개돼 있는 글에만 있다. */
const asPost = (d) => ({
  id: d.id, title: docLabel(d), date: d.data.date ?? '', tags: d.data.tags ?? '', body: d.data.body ?? '', draft: !!d.data.draft,
  url: !d.isNew && !d.origData?.draft ? docUrl(d) : null,
});

/** 블로그 글쓰기 화면(writer.js)을 연다. ref 는 처음부터 옆에 띄울 글의 id. */
function launchWriter(id, { ref } = {}) {
  const doc = S.docs.get(id);
  if (!doc || S.writer) return;
  S.current = id;
  S.writer = openWriter({
    doc,
    set: (path, v) => setValue(doc, path, v),
    marked: blogMarked,
    mediaSrc,
    upload: async (file) => {
      const up = await addUpload(doc, { accept: 'image' }, 'body', file);
      return { ...up, url: mediaSrc(up.sitePath) };
    },
    pickMedia: () => openMediaLibrary('image', { doc, path: 'body' }),
    knownTags: blogTagCounts,
    save: () => save({ only: doc }),
    isDirty: () => isDirty(doc),
    proseSize: S.docs.get('style')?.data?.proseSize,
    rename: (s) => renameBlog(doc, s),
    canRename: () => doc.isNew || !!doc.origData?.draft,
    remove: () => deletePostFromWriter(doc),
    ask,
    tell,
    mdToolbar: (ta) => renderMdToolbar(doc, 'body', ta),
    canPreview: () => !doc.isNew,
    ref,
    posts: () => blogIds().filter((x) => x !== doc.id).map((x) => asPost(S.docs.get(x))),
    onClose: ({ saved, deleted, discard, preview, next } = {}) => {
      S.writer = null;
      if (discard) {
        S.docs.delete(doc.id);
        dropDraft(doc.id);
      }
      if (deleted || discard) S.current = S.docs.has('page/blog') ? 'page/blog' : 'home';
      updateStatus();
      // 옆에 띄운 글을 이어서 고친다
      if (next && S.docs.has(next)) return launchWriter(next);
      // 글 관리에서 열었으면 그 자리로 돌아간다
      if (S.view === 'posts' && !preview) openPosts();
      else openDoc(S.current, { navigate: !S.docs.get(S.current).isNew });
      if (saved) say(S.backend.kind === 'local' ? '글을 저장했습니다.' : '글을 GitHub 에 올렸습니다. 사이트에는 1~2분 뒤에 반영됩니다.', 'ok');
    },
  });
}

/** 글쓰기 화면의 삭제. 저장하지 않은 새 글은 버리고, 파일이 있는 글은 지운 뒤 바로 저장한다. */
async function deletePostFromWriter(doc) {
  const label = docLabel(doc);
  const file = (doc.renamedFrom ?? doc).def.file;
  // 지운 글을 가리킨 채로 화면을 다시 그리면 안 되므로, 지우기 전에 블로그 목록으로 옮긴다
  const fallback = S.docs.has('page/blog') ? 'page/blog' : 'home';
  if (doc.isNew && !doc.renamedFrom) {
    if (await ask(`저장하지 않은 새 글을 버릴까요? ("${label}")\n이 브라우저에 자동 보관한 내용도 지웁니다.`, [['ok', '버리기', true], ['cancel', '취소']]) !== 'ok') return;
    S.docs.delete(doc.id);
    dropDraft(doc.id);
    S.current = fallback;
    updateStatus();
    S.writer?.close({ deleted: true });
    say(`"${label}" 새 글을 버렸습니다.`);
    return;
  }
  const where = S.backend.kind === 'local' ? '이 PC' : 'GitHub 저장소';
  const ok = await ask(
    `"${label}" 글을 삭제할까요?\n${where}에서 ${file} 파일을 지우고 바로 저장합니다. 되살리려면 Git 기록에서 꺼내야 합니다. 본문에 넣은 사진 파일은 지우지 않습니다.`,
    [['ok', '삭제', true], ['cancel', '취소']],
  );
  if (ok !== 'ok') return;
  const was = S.current;
  S.docs.delete(doc.id);
  if (!doc.isNew) S.deleted.set(doc.id, doc);
  S.current = fallback;
  const res = await save({ only: doc });
  if (res !== true) {
    if (!doc.isNew) S.deleted.delete(doc.id);
    S.docs.set(doc.id, doc);
    S.current = was;
    updateStatus();
    return tell(`삭제하지 못했습니다: ${res}`);
  }
  dropDraft(doc.id);
  S.writer?.close({ deleted: true });
  say(`"${label}" 글을 삭제했습니다.${S.backend.kind === 'local' ? '' : ' 사이트에는 1~2분 뒤에 반영됩니다.'}`, 'ok');
}

async function newBlogPost({ ref } = {}) {
  const left = orphanDrafts((id) => S.docs.has(id));
  if (left.length) {
    const o = left[0];
    const r = await ask(`저장하지 않은 새 글 "${o.title || '제목 없음'}"(${new Date(o.at).toLocaleString('ko-KR')})이 이 브라우저에 남아 있습니다.`,
      [['cont', '이어서 쓰기', true], ['new', '새 글 쓰기'], ['cancel', '취소']]);
    if (r === 'cancel') return;
    if (r === 'cont') return startPost(o, { ref });
  }
  startPost(null, { ref });
}

/** 새 글을 만들어 글쓰기 화면을 연다. restore 는 이 브라우저에 자동 보관된 글(orphanDrafts 의 한 항목). */
function startPost(restore, { ref } = {}) {
  const today = localToday();
  let slug = restore && !S.docs.has(restore.id) && !S.deleted.has(restore.id) ? restore.slug : '';
  if (!slug) {
    let i = 1;
    while (S.docs.has(`blog/${today}-${i}`) || S.deleted.has(`blog/${today}-${i}`) || readDraft(`blog/${today}-${i}`)) i++;
    slug = `${today}-${i}`;
  }
  // 완료에서 공개 발행을 누르기 전까지는 비공개다. 쓰는 도중에 저장해도 공개되지 않는다.
  const data = { ...blankBlog(''), date: today, body: '' };
  if (restore) for (const k of ['title', 'body', 'tags', 'summary', 'date', 'cover']) if (restore[k] !== undefined) data[k] = restore[k];
  const id = `blog/${slug}`;
  S.docs.set(id, { id, def: blogDoc(slug), data, orig: '', origData: {}, shown: {}, isNew: true, format: 'md' });
  updateStatus();
  launchWriter(id, { ref });
}

// ── 블로그 글 관리: 왼쪽 거르기, 가운데 목록, 오른쪽에 고른 글 ──
function setView(v) {
  S.view = v;
  $('#split').classList.toggle('show-posts', v === 'posts');
  $('#posts').hidden = v !== 'posts';
  $('#tabs').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
}

const POST_STATES = [
  ['all', '전체', () => true], ['pub', '공개', (d) => !d.data.draft], ['draft', '비공개', (d) => d.data.draft], ['dirty', '저장 대기', (d) => isDirty(d)],
];
const tagsOf = (d) => String(d.data.tags ?? '').split(',').map((t) => t.trim()).filter(Boolean);
/** 목록 옆에 글을 보여 줄 자리가 있는가. 좁은 화면에서는 바로 글쓰기 화면을 연다. */
const hasSide = () => !matchMedia('(max-width: 900px)').matches;

/** 블로그 글 화면의 왼쪽: 상태와 카테고리로 거르기 */
function postsNav() {
  const p = S.posts;
  const all = blogIds().map((id) => S.docs.get(id));
  const item = (label, n, on, patch) => h('button', {
    type: 'button', class: `ni${on ? ' active' : ''}`, 'aria-pressed': String(on), title: label,
    onclick: () => { Object.assign(p, patch); openPosts(); },
  }, h('span', { class: 'nl', text: label }), h('span', { class: 'nnum', text: String(n) }));
  const group = (title, kids) => h('div', { class: 'ng' }, h('p', { class: 'ngt', text: title }), h('div', { class: 'ng-list' }, kids));
  return [
    group('상태', POST_STATES.map(([v, t, fn]) => item(t, all.filter(fn).length, p.state === v, { state: v }))),
    group('카테고리', [item('모든 카테고리', all.length, !p.tag, { tag: '' }), ...blogTagCounts().map(([t, n]) => item(t, n, p.tag === t, { tag: t }))]),
  ];
}

function openPosts() {
  setView('posts');
  renderNav();
  const p = S.posts;
  const box = $('#posts');
  const top = $('#poMain')?.scrollTop ?? 0;
  const search = h('input', { type: 'search', placeholder: '제목, 본문, 카테고리에서 찾기', value: p.q, 'aria-label': '글 찾기', oninput: (e) => { p.q = e.target.value; drawPosts(); } });
  // 상태와 카테고리는 왼쪽 목록에 있다. 왼쪽을 접었거나 화면이 좁을 때만 여기 나온다
  const tag = h('select', { class: 'po-alt', 'aria-label': '카테고리', onchange: (e) => { p.tag = e.target.value; renderNav(); drawPosts(); } },
    h('option', { value: '', text: '모든 카테고리' }), ...blogTagCounts().map(([t, n]) => h('option', { value: t, text: `${t} (${n})` })));
  tag.value = p.tag;
  if (tag.selectedIndex < 0) { tag.value = ''; p.tag = ''; }
  const sort = h('select', { 'aria-label': '순서', onchange: (e) => { p.sort = e.target.value; drawPosts(); } },
    [['new', '최신순'], ['old', '오래된순'], ['title', '제목순']].map(([v, t]) => h('option', { value: v, text: t })));
  sort.value = p.sort;
  const bar = h('div', { class: 'splitter', 'aria-label': '고른 글 너비' });
  const side = h('aside', { class: 'po-side', id: 'poSide', 'aria-label': '고른 글' });
  box.replaceChildren(
    h('div', { class: 'po-main', id: 'poMain' },
      h('div', { class: 'po-head' }, h('h2', { id: 'poTitle' }),
        h('button', { type: 'button', text: '목록 페이지 꾸미기', title: '블로그 목록 페이지의 제목과 배경을 고칩니다', onclick: () => openDoc('page/blog') })),
      h('div', { id: 'poLeft' }),
      h('div', { class: 'po-filter' }, search, h('div', { class: 'seg po-alt', id: 'poState', role: 'group', 'aria-label': '상태' }), tag, sort),
      h('div', { id: 'poList' })),
    bar, side);
  wireSplitter(bar, { host: box, prop: '--po-side-w', pane: side, key: 'portfolio-admin-posts-width', min: 360, max: 0.6 });
  // 위아래 방향키로 옆에 보이는 글을 바꾼다
  $('#poList').addEventListener('keydown', (e) => {
    if (!e.target.classList.contains('po-title') || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const at = p.rows.indexOf(e.target.closest('.po-row').dataset.id);
    const to = p.rows[at + (e.key === 'ArrowDown' ? 1 : -1)];
    if (to) pickPost(to, { focus: true });
  });
  p.shown = '';
  drawPosts();
  $('#poMain').scrollTop = top;
}

/** 목록 옆에 글을 보여 준다. 빈 값이면 닫는다. */
function pickPost(id, { focus = false } = {}) {
  S.posts.sel = id;
  drawPosts();
  const row = id && $(`.po-row[data-id="${id}"]`);
  if (!row) return;
  row.scrollIntoView({ block: 'nearest' });
  if (focus) row.querySelector('.po-title').focus({ preventScroll: true });
}

function drawPostSide() {
  const p = S.posts;
  const d = S.docs.get(p.sel);
  if (!d) p.sel = null;
  $('#posts').classList.toggle('has-side', !!d);
  const box = $('#poSide');
  const at = p.rows.indexOf(p.sel);
  // 목록만 다시 그린 것이면 읽던 자리가 그대로 있게 둔다
  const key = d ? JSON.stringify([d.id, d.data, p.rows.length, at]) : '';
  if (key === p.shown) return;
  const same = p.shown && d && JSON.parse(p.shown)[0] === d.id;
  const top = same ? $('.po-read')?.scrollTop ?? 0 : 0;
  p.shown = key;
  if (!d) return box.replaceChildren();
  const post = asPost(d);
  const move = (label, tip, to) => h('button', { type: 'button', class: 'x', text: label, title: tip, 'aria-label': tip, disabled: !to, onclick: () => pickPost(to) });
  const read = h('div', { class: 'po-read' }, postView(post, { marked: blogMarked, mediaSrc }));
  box.replaceChildren(
    h('div', { class: 'po-sbar' },
      h('button', { type: 'button', class: 'primary', text: '고치기', title: '글쓰기 화면을 엽니다', onclick: () => launchWriter(d.id) }),
      h('button', { type: 'button', text: '옆에 두고 새 글', title: '이 글을 오른쪽에 띄운 채 새 글을 씁니다', onclick: () => newBlogPost({ ref: d.id }) }),
      post.url ? h('a', { class: 'sublink', href: post.url, target: '_blank', rel: 'noopener', text: '보기 ↗', title: '사이트에서 보기' }) : '',
      h('span', { class: 'barend' }, move('↑', '목록의 윗글', p.rows[at - 1]), move('↓', '목록의 아랫글', at < 0 ? p.rows[0] : p.rows[at + 1]),
      h('button', { type: 'button', class: 'x', text: '×', title: '닫기', 'aria-label': '고른 글 닫기', onclick: () => pickPost(null) }))),
    read);
  read.scrollTop = top;
}

function drawPosts() {
  const p = S.posts;
  const all = blogIds().map((id) => S.docs.get(id));
  const inState = POST_STATES.find(([v]) => v === p.state)[2];
  $('#poState').replaceChildren(...POST_STATES.map(([v, t, fn]) => h('button', {
    type: 'button', text: `${t} ${all.filter(fn).length}`, 'aria-pressed': String(p.state === v), onclick: () => { p.state = v; renderNav(); drawPosts(); },
  })));

  const left = orphanDrafts((id) => S.docs.has(id));
  $('#poLeft').replaceChildren(left.length ? h('div', { class: 'po-note' },
    h('p', { text: '저장하지 않은 새 글이 이 브라우저에 남아 있습니다.' }),
    left.map((o) => h('div', {},
      h('span', { text: `${o.title || '제목 없음'} (${new Date(o.at).toLocaleString('ko-KR')})` }),
      h('button', { type: 'button', class: 'mini', text: '이어서 쓰기', onclick: () => startPost(o) }),
      h('button', {
        type: 'button', class: 'mini danger', text: '지우기',
        onclick: async () => {
          if (await ask(`이 브라우저에 남은 "${o.title || '제목 없음'}"을 지울까요? 되살릴 수 없습니다.`, [['ok', '지우기', true], ['cancel', '취소']]) !== 'ok') return;
          dropDraft(o.id);
          drawPosts();
        },
      })))) : '');

  const q = p.q.trim().toLowerCase();
  const rows = all.filter((d) => inState(d) && (!p.tag || tagsOf(d).includes(p.tag))
    && (!q || `${docLabel(d)} ${d.data.tags} ${d.data.summary} ${d.id} ${d.data.body}`.toLowerCase().includes(q)));
  if (p.sort === 'old') rows.reverse();
  if (p.sort === 'title') rows.sort((a, b) => docLabel(a).localeCompare(docLabel(b), 'ko'));
  p.rows = rows.map((d) => d.id);
  $('#poTitle').replaceChildren(p.tag || (p.state === 'all' ? '블로그 글' : POST_STATES.find(([v]) => v === p.state)[1]), h('small', { text: `${rows.length}개` }));
  if (!rows.length) {
    const filtered = q || p.tag || p.state !== 'all';
    $('#poList').replaceChildren(h('div', { class: 'po-empty' }, h('p', { text: filtered ? '조건에 맞는 글이 없습니다.' : '아직 글이 없습니다.' }),
      filtered ? h('button', { type: 'button', text: '조건 지우기', onclick: () => { Object.assign(p, { q: '', tag: '', state: 'all' }); openPosts(); } }) : ''));
    return drawPostSide();
  }
  $('#poList').replaceChildren(...rows.map((d) => {
    const cover = d.data.cover ? h('img', { src: mediaSrc(d.data.cover), alt: '', loading: 'lazy' }) : h('span', { text: '무늬' });
    if (d.data.cover) rawFallback(cover, d.data.cover);
    const url = asPost(d).url;
    const on = p.sel === d.id;
    return h('div', { class: `po-row${on ? ' on' : ''}`, dataset: { id: d.id } },
      h('div', { class: 'po-thumb' }, cover),
      h('button', {
        type: 'button', class: 'po-title', title: '누르면 옆에 보이고, 두 번 누르면 글쓰기 화면을 엽니다', 'aria-pressed': String(on),
        onclick: (e) => { if (!hasSide() || e.detail > 1) launchWriter(d.id); else pickPost(d.id, { focus: true }); },
      },
        h('b', {}, isDirty(d) ? h('span', { class: 'ndot', title: '저장 안 한 변경 있음' }) : '', docLabel(d)),
        h('small', {}, h('span', { class: 'po-d2', text: `${d.data.date ?? ''}, ` }), tagsOf(d).join(', ') || '카테고리 없음')),
      h('span', { class: 'po-date', text: d.data.date ?? '' }),
      h('button', {
        type: 'button', class: `pillbtn ${d.data.draft ? 'hid' : 'pub'}`, text: d.data.draft ? '비공개' : '공개',
        title: d.data.draft ? '눌러서 공개로 바꾸기 (저장하면 반영됩니다)' : '눌러서 비공개로 바꾸기 (저장하면 반영됩니다)', onclick: () => toggleProjectDraft(d.id),
      }),
      h('div', { class: 'po-ops' },
        h('button', { type: 'button', class: 'mini', text: '고치기', onclick: () => launchWriter(d.id) }),
        url ? h('a', { href: url, target: '_blank', rel: 'noopener', text: '보기 ↗', title: '사이트에서 보기' }) : '',
        h('button', { type: 'button', class: 'mini danger', text: '삭제', onclick: () => deleteDoc(d.id) })));
  }));
  drawPostSide();
}

async function newProject(defaultGroup = 'game') {
  const slug = h('input', { type: 'text', placeholder: 'my-project' });
  const title = h('input', { type: 'text', placeholder: '프로젝트 이름' });
  const group = h('select', {}, h('option', { value: 'game', text: '게임 프로젝트' }), h('option', { value: 'ai', text: 'AI 프로젝트' }), h('option', { value: 'research', text: '개인 연구' }));
  group.value = defaultGroup;
  const form = h('div', { class: 'dform' },
    h('h3', { text: '새 프로젝트' }),
    h('label', {}, h('span', { text: '주소에 쓸 이름(영문 소문자, 숫자, -)' }), slug),
    h('label', {}, h('span', { text: '제목' }), title),
    h('label', {}, h('span', { text: '묶음' }), group));
  if (await ask(form, [['ok', '만들기', true], ['cancel', '취소']]) !== 'ok') return renderNav();
  const s = slug.value.trim();
  if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(s) || S.docs.has(`project/${s}`)) {
    await tell('주소에 쓸 이름은 영문 소문자·숫자·- 로 2자 이상이어야 하고, 이미 있는 이름은 쓸 수 없습니다.');
    return renderNav();
  }
  const order = projectIds().length + 1;
  const data = blankProject(title.value.trim() || s, group.value, order);
  S.docs.set(`project/${s}`, { id: `project/${s}`, def: projectDoc(s), data, orig: '', origData: {}, shown: {}, isNew: true });
  S.navGroups.add(group.value);
  updateStatus();
  openDoc(`project/${s}`, { navigate: false });
  say('새 프로젝트는 저장한 뒤에 미리보기에 나옵니다.');
}

function moveProject(id, dir) {
  const doc = S.docs.get(id);
  if (!doc || !id.startsWith('project/')) return;
  const siblings = projectIds(doc.data.group);
  const idx = siblings.indexOf(id);
  const nextIdx = idx + dir;
  if (idx < 0 || nextIdx < 0 || nextIdx >= siblings.length) return;
  siblings.splice(nextIdx, 0, siblings.splice(idx, 1)[0]);
  siblings.forEach((pid, i) => { S.docs.get(pid).data.order = i + 1; });
  updateStatus();
  renderPanel();
  say('프로젝트 순서를 바꿨습니다. 저장하면 사이트에 반영됩니다.');
}

function toggleProjectDraft(id) {
  const doc = S.docs.get(id);
  if (!doc) return;
  doc.data.draft = !doc.data.draft;
  updateStatus();
  renderPanel();
  say(doc.data.draft ? `"${docLabel(doc)}" ${id.startsWith('blog/') ? '비공개로' : '숨김으로'} 바꿨습니다. 저장하면 반영됩니다.` : `"${docLabel(doc)}" 공개로 바꿨습니다. 저장하면 반영됩니다.`);
}

async function duplicateProject(id) {
  const src = S.docs.get(id);
  if (!src) return;
  const baseSlug = id.slice(8);
  const slug = h('input', { type: 'text', value: `${baseSlug}-copy`, placeholder: 'my-project-copy' });
  const title = h('input', { type: 'text', value: `${src.data.title || baseSlug} (복사본)` });
  const group = h('select', {},
    h('option', { value: 'game', text: '게임 프로젝트' }),
    h('option', { value: 'ai', text: 'AI 프로젝트' }),
    h('option', { value: 'research', text: '개인 연구' }));
  group.value = src.data.group || 'game';
  const form = h('div', { class: 'dform' },
    h('h3', { text: '프로젝트 복제' }),
    h('label', {}, h('span', { text: '새 주소 이름(영문 소문자, 숫자, -)' }), slug),
    h('label', {}, h('span', { text: '새 제목' }), title),
    h('label', {}, h('span', { text: '묶음' }), group));
  if (await ask(form, [['ok', '복제', true], ['cancel', '취소']]) !== 'ok') return;
  const s = slug.value.trim();
  if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(s) || S.docs.has(`project/${s}`) || S.deleted.has(`project/${s}`)) {
    return tell('주소에 쓸 이름은 영문 소문자·숫자·- 로 2자 이상이어야 하고, 이미 있는 이름은 쓸 수 없습니다.');
  }
  const cloned = structuredClone(src.data);
  cloned.title = title.value.trim() || s;
  cloned.group = group.value;
  cloned.order = projectIds(group.value).length + 1;
  cloned.draft = true;
  S.docs.set(`project/${s}`, { id: `project/${s}`, def: projectDoc(s), data: cloned, orig: '', origData: {}, shown: {}, isNew: true });
  S.navGroups.add(group.value);
  updateStatus();
  openDoc(`project/${s}`, { navigate: false });
  say('프로젝트를 복제했습니다(숨김 상태). 저장하면 파일이 생성됩니다.');
}

async function deleteDoc(id) {
  const doc = S.docs.get(id);
  if (!doc) return;
  const label = docLabel(doc);
  const ok = await ask(
    `"${label}" 을 삭제할까요?\n${doc.isNew ? '아직 저장하지 않은 문서이므로 즉시 목록에서 제거됩니다.' : `저장 버튼을 누르면 파일(${doc.def.file})이 삭제됩니다. 저장 전에는 위 "저장 대기"에서 되돌릴 수 있습니다.`}`,
    [['ok', '삭제', true], ['cancel', '취소']],
  );
  if (ok !== 'ok') return;
  if (!doc.isNew) S.deleted.set(id, doc);
  S.docs.delete(id);
  const fallback = id.startsWith('project/')
    ? (doc.data.group === 'ai' ? 'page/ai' : 'page/projects')
    : id.startsWith('blog/') ? 'page/blog' : 'home';
  if (S.view === 'posts') S.current = S.docs.has(fallback) ? fallback : 'home';
  updateStatus();
  if (S.view === 'site') openDoc(S.docs.has(fallback) ? fallback : 'home');
  say(doc.isNew ? `"${label}" 을 제거했습니다.` : `"${label}" 삭제가 대기 중입니다. 저장하면 반영됩니다.`);
}

function renderPanelExtra(doc) {
  const box = $('#panelExtra');
  if (!box) return;
  if (doc.id === 'page/projects' || doc.id === 'page/ai') {
    const groups = doc.id === 'page/ai'
      ? [['AI 프로젝트', 'ai']]
      : [['게임 프로젝트', 'game'], ['개인 연구', 'research'], ['AI 프로젝트', 'ai']];
    const blocks = [];
    for (const [gLabel, gKey] of groups) {
      const ids = projectIds(gKey);
      if (ids.length === 0 && doc.id === 'page/projects' && gKey === 'research') continue;
      blocks.push(h('div', { class: 'relbox' },
        h('h3', {},
          h('span', { text: `${gLabel} (${ids.length})` }),
          h('button', { type: 'button', class: 'mini', text: '＋ 추가', onclick: () => newProject(gKey) })),
        h('div', { class: 'rellist' }, ids.map((pid, idx) => {
          const p = S.docs.get(pid);
          return h('div', { class: 'relrow' },
            h('button', { type: 'button', class: 'relcard', onclick: () => openDoc(pid) },
              h('span', { class: 'rt' },
                h('b', { text: `${isDirty(p) ? '● ' : ''}${docLabel(p)}${p.data.draft ? ' (숨김)' : ''}` }),
                h('small', { text: p.data.summary || `${p.data.period} · ${p.data.stack}` })),
              h('span', { class: 'ra', text: '→' })),
            h('div', { class: 'relops' },
              h('button', { type: 'button', class: 'mini', text: '↑', title: '위로 이동', disabled: idx === 0, onclick: () => moveProject(pid, -1) }),
              h('button', { type: 'button', class: 'mini', text: '↓', title: '아래로 이동', disabled: idx === ids.length - 1, onclick: () => moveProject(pid, 1) })),
            h('div', { class: 'relops' },
              h('button', {
                type: 'button',
                class: `pillbtn ${p.data.draft ? 'hid' : 'pub'}`,
                text: p.data.draft ? '숨김' : '공개',
                title: '클릭해 공개/숨김 전환',
                onclick: () => toggleProjectDraft(pid),
              })));
        }))));
    }
    box.replaceChildren(...blocks);
    return;
  }
  if (doc.id === 'page/blog') {
    box.replaceChildren(h('div', { class: 'relbox' },
      h('h3', {}, h('span', { text: `블로그 글 (${blogIds().length})` }), h('a', { class: 'sublink', href: './posts/', target: '_blank', rel: 'noopener', text: 'CMS ↗' })),
      h('div', { class: 'fbtn' },
        h('button', { type: 'button', text: '블로그 글 열기', onclick: () => openPosts() }),
        h('button', { type: 'button', text: '＋ 새 글', onclick: () => newBlogPost() }))));
    return;
  }
  box.replaceChildren();
}

// ── 오른쪽 칸 그리기 ────────────────────────────────
function renderPanel() {
  const doc = S.docs.get(S.current);
  const panel = $('.panel');
  const top = panel.scrollTop;
  const actions = doc.id.startsWith('project/')
    ? h('div', { class: 'pacts' },
        h('button', {
          type: 'button',
          class: `pillbtn ${doc.data.draft ? 'hid' : 'pub'}`,
          text: doc.data.draft ? '숨김' : '공개',
          title: doc.data.draft ? '눌러서 공개로 바꾸기 (저장하면 반영됩니다)' : '눌러서 숨기기 (저장하면 반영됩니다)',
          onclick: () => toggleProjectDraft(doc.id),
        }),
        h('button', { type: 'button', class: 'mini', text: '복제', onclick: () => duplicateProject(doc.id) }),
        h('button', { type: 'button', class: 'mini danger', text: '삭제', onclick: () => deleteDoc(doc.id) }))
    : doc.id.startsWith('blog/')
      ? h('div', { class: 'pacts' },
          h('button', { type: 'button', class: 'primary', text: '✎ 글쓰기 화면', onclick: () => launchWriter(doc.id) }),
          h('button', {
            type: 'button',
            class: `pillbtn ${doc.data.draft ? 'hid' : 'pub'}`,
            text: doc.data.draft ? '비공개' : '공개',
            title: doc.data.draft ? '눌러서 공개로 바꾸기 (저장하면 반영됩니다)' : '눌러서 비공개로 바꾸기 (저장하면 반영됩니다)',
            onclick: () => toggleProjectDraft(doc.id),
          }),
          h('button', { type: 'button', class: 'mini danger', text: '삭제', onclick: () => deleteDoc(doc.id) }))
      : '';
  $('#panelHead').replaceChildren(
    h('div', { class: 'phead' }, h('h2', { text: docLabel(doc), title: doc.def.file }), actions),
    doc.isNew ? h('p', { class: 'note', text: '아직 저장하지 않은 새 문서입니다.' }) : '',
    jumpBar(doc),
  );
  $('#form').replaceChildren(...doc.def.fields.map((f) => renderField(doc, f, '')));
  renderPanelExtra(doc);
  panel.scrollTop = top;
}

/** 구역이 셋 이상이면 이름을 눌러 바로 가는 줄을 만든다. */
function jumpBar(doc) {
  const secs = doc.def.fields.filter((f) => ['section', 'group', 'list'].includes(f.type));
  if (secs.length < 3) return '';
  return h('div', { class: 'jump', role: 'navigation', 'aria-label': '구역 바로가기' }, secs.map((f) => h('button', {
    type: 'button', text: f.label,
    onclick: () => {
      const d = [...$('#form').children][doc.def.fields.indexOf(f)];
      d.open = true;
      requestAnimationFrame(() => d.scrollIntoView({ block: 'start' }));
    },
  })));
}

function fold(key, summary, defaultOpen, kids, cls = '') {
  if (defaultOpen && !S.seen.has(key)) S.open.add(key);
  S.seen.add(key);
  const d = h('details', { class: `g ${cls}`, open: S.open.has(key) }, h('summary', {}, summary), h('div', { class: 'gb' }, kids));
  d.addEventListener('toggle', () => (d.open ? S.open.add(key) : S.open.delete(key)));
  return d;
}

function renderField(doc, f, base) {
  const path = f.key ? (base ? `${base}.${f.key}` : f.key) : base;
  if (f.type === 'section') return fold(`${doc.id}:§${base}/${f.label}`, f.label, f.open, f.fields.map((x) => renderField(doc, x, base)));
  if (f.type === 'group') return fold(`${doc.id}:${path}`, f.label, f.open, f.fields.map((x) => renderField(doc, x, path)));
  if (f.type === 'list') return renderList(doc, f, path);
  return renderInput(doc, f, path);
}

function setValue(doc, path, value) {
  setAt(doc.data, path, value);
  const ref = `${doc.id}:${path}`;
  document.querySelectorAll(`[data-title-of="${ref}"]`).forEach((el) => { el.textContent = value || el.dataset.fallback; });
  updateStatus();
  applyRef(ref);
}

function applyMdEdit(ta, fn) {
  const s = ta.selectionStart ?? ta.value.length;
  const e = ta.selectionEnd ?? ta.value.length;
  const sel = ta.value.slice(s, e);
  const res = fn(sel, ta.value, s, e);
  if (!res) return;
  ta.value = ta.value.slice(0, s) + res.text + ta.value.slice(e);
  const start = s + (res.selStart ?? res.text.length);
  const end = s + (res.selEnd ?? res.text.length);
  ta.focus();
  ta.setSelectionRange(start, end);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}

function renderMdToolbar(doc, path, ta) {
  const wrap = (pre, post, fallback) => () => applyMdEdit(ta, (sel) => {
    const inner = sel || fallback;
    return { text: `${pre}${inner}${post}`, selStart: pre.length, selEnd: pre.length + inner.length };
  });
  const linePrefix = (prefix, fallback) => () => applyMdEdit(ta, (sel) => {
    const src = sel || fallback;
    const out = src.split('\n').map((l) => `${prefix}${l}`).join('\n');
    return { text: out, selStart: prefix.length, selEnd: out.length };
  });
  const insertTable = () => applyMdEdit(ta, () => {
    const tbl = '\n| 항목 | 내용 | 비고 |\n|---|---|---|\n|  |  |  |\n';
    return { text: tbl, selStart: tbl.length, selEnd: tbl.length };
  });
  const insertCode = () => applyMdEdit(ta, (sel) => {
    if (sel.includes('\n')) {
      const pre = '```cpp\n';
      const post = '\n```';
      return { text: `${pre}${sel}${post}`, selStart: pre.length, selEnd: pre.length + sel.length };
    }
    const inner = sel || 'code';
    return { text: `\`${inner}\``, selStart: 1, selEnd: 1 + inner.length };
  });
  const insertLink = () => applyMdEdit(ta, (sel) => {
    const label = sel || '링크 글자';
    const text = `[${label}](https://)`;
    return { text, selStart: label.length + 3, selEnd: text.length - 1 };
  });
  const insertMedia = async () => {
    const picked = await openMediaLibrary('image', { doc, path });
    if (!picked) return;
    const name = picked.split('/').pop().replace(/\.[^.]+$/, '');
    applyMdEdit(ta, (sel) => {
      const alt = sel || name;
      const text = `![${alt}](${picked})`;
      return { text, selStart: 2, selEnd: 2 + alt.length };
    });
  };
  const btn = (label, title, onclick) => h('button', { type: 'button', text: label, title, onclick });
  return h('div', { class: 'mdbar', role: 'toolbar', 'aria-label': 'Markdown 서식' },
    btn('H2', '구역 제목 (##)', linePrefix('## ', '소제목')),
    btn('H3', '작은 제목 (###)', linePrefix('### ', '작은 제목')),
    btn('B', '굵게', wrap('**', '**', '굵은 글자')),
    btn('코드', '인라인 코드 / 코드 블록', insertCode),
    btn('목록', '글머리 목록', linePrefix('- ', '항목')),
    btn('표', '표 삽입', insertTable),
    btn('링크', '링크 삽입', insertLink),
    btn('사진', '미디어 라이브러리에서 이미지 삽입', insertMedia));
}

function renderInput(doc, f, path) {
  const ref = `${doc.id}:${path}`;
  const val = getAt(doc.data, path);
  const set = (v) => setValue(doc, path, v);
  let ctl;
  if (f.type === 'file') return renderFile(doc, f, path);
  if (f.type === 'tags') return renderTags(doc, f, path);
  if (f.type === 'text') {
    ctl = h('input', { type: 'text', value: val ?? '', oninput: (e) => set(e.target.value) });
  } else if (f.type === 'md') {
    const ta = h('textarea', { rows: f.rows ?? 7, value: val ?? '', spellcheck: false, oninput: (e) => set(e.target.value) });
    ta.dataset.ref = ref;
    ctl = h('div', { class: 'mdwrap' }, renderMdToolbar(doc, path, ta), ta);
  } else if (f.type === 'area' || f.type === 'code') {
    ctl = h('textarea', { rows: f.rows ?? 3, value: val ?? '', spellcheck: false, class: f.type === 'code' ? 'mono' : '', oninput: (e) => set(e.target.value) });
  } else if (f.type === 'num') {
    const range = h('input', { type: 'range', min: f.min, max: f.max, step: f.step, value: val ?? f.min });
    const box = h('input', { type: 'number', min: f.min, max: f.max, step: f.step, value: val ?? f.min });
    const on = (e) => {
      const v = Number(e.target.value);
      if (e.target.value === '' || Number.isNaN(v)) return;
      range.value = v; if (e.target !== box) box.value = v;
      set(v);
    };
    range.addEventListener('input', on);
    box.addEventListener('input', on);
    box.dataset.ref = ref;
    ctl = h('div', { class: 'num' }, range, box, f.unit ? h('span', { class: 'unit', text: f.unit }) : '');
  } else if (f.type === 'color') {
    const pick = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(val ?? '') ? val : '#000000' });
    const box = h('input', { type: 'text', value: val ?? '' });
    pick.addEventListener('input', () => { box.value = pick.value; set(pick.value); });
    box.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(box.value)) { pick.value = box.value; set(box.value); } });
    box.dataset.ref = ref;
    ctl = h('div', { class: 'num' }, pick, box);
  } else if (f.type === 'bool') {
    const box = h('input', { type: 'checkbox', checked: !!val, onchange: (e) => set(e.target.checked) });
    box.dataset.ref = ref;
    return h('div', { class: 'f' }, h('label', { class: 'chk' }, box, h('span', { text: f.label })), f.help ? h('small', { text: f.help }) : '');
  } else if (f.type === 'select') {
    const options = f.options === 'projects'
      ? [['', '(없음)'], ...projectIds().map((id) => [id.slice(8), docLabel(S.docs.get(id))])]
      : f.options;
    ctl = h('select', { onchange: (e) => set(e.target.value) }, options.map(([v, label]) => h('option', { value: v, text: label })));
    ctl.value = val ?? '';
  }
  if (!ctl.dataset.ref && !ctl.querySelector?.('[data-ref]')) ctl.dataset.ref = ref;
  return h('div', { class: 'f' }, h('label', {}, h('span', { class: 'l', text: f.label }), ctl), f.help ? h('small', { text: f.help }) : '');
}

/** 블로그 카테고리(태그). 값은 쉼표로 이은 글자 그대로 둔다(저장 형식은 그대로). */
function renderTags(doc, f, path) {
  const picker = tagPicker({ get: () => getAt(doc.data, path) ?? '', set: (v) => setValue(doc, path, v), known: blogTagCounts() });
  picker.querySelector('.tagraw input').dataset.ref = `${doc.id}:${path}`;
  return h('div', { class: 'f' }, h('span', { class: 'l', text: f.label }), picker, f.help ? h('small', { text: f.help }) : '');
}

function renderList(doc, f, path) {
  if (!Array.isArray(getAt(doc.data, path))) setAt(doc.data, path, []);
  const arr = getAt(doc.data, path);
  const key = `${doc.id}:${path}`;
  const change = (fn) => { fn(); S.stale.add(key); updateStatus(); renderPanel(); };
  const tool = (label, title, fn, disabled) => h('button', {
    type: 'button', class: 'mini', text: label, title, disabled,
    onclick: (e) => { e.preventDefault(); e.stopPropagation(); fn(); },
  });
  const items = arr.map((item, i) => {
    const ipath = `${path}.${i}`;
    const fallback = `${i + 1}번`;
    const title = h('span', { class: 'it', text: item[f.itemLabel] || fallback, dataset: { titleOf: `${doc.id}:${ipath}.${f.itemLabel}`, fallback } });
    const tools = h('span', { class: 'tools' },
      tool('↑', '위로', () => change(() => arr.splice(i - 1, 0, arr.splice(i, 1)[0])), i === 0),
      tool('↓', '아래로', () => change(() => arr.splice(i + 1, 0, arr.splice(i, 1)[0])), i === arr.length - 1),
      f.fixed ? '' : tool('삭제', '이 항목 삭제', async () => {
        if (await ask(`"${item[f.itemLabel] || fallback}" 항목을 지울까요?`, [['ok', '삭제', true], ['cancel', '취소']]) === 'ok') change(() => arr.splice(i, 1));
      }));
    return fold(`${doc.id}:${ipath}`, [title, tools], false, f.fields.map((x) => renderField(doc, x, ipath)), 'item');
  });
  return fold(key, `${f.label} (${arr.length})`, f.open, [
    S.stale.has(key) ? h('p', { class: 'note', text: '개수나 순서를 바꿨습니다. 저장하면 미리보기에 반영됩니다.' }) : '',
    items,
    f.fixed ? '' : h('button', {
      type: 'button', class: 'add', text: `＋ ${f.label} 추가`,
      onclick: () => change(() => { arr.push(structuredClone(f.blank)); S.open.add(`${doc.id}:${path}.${arr.length - 1}`); }),
    }),
  ]);
}

// ── 사진·영상·PDF 칸 ────────────────────────────────
const ACCEPT = {
  image: { attr: 'image/png,image/jpeg,image/webp,image/avif', kinds: ['image'], say: '사진(png, jpg, webp, avif)' },
  media: { attr: 'image/png,image/jpeg,image/webp,image/avif,video/mp4,video/webm', kinds: ['image', 'video'], say: '사진이나 영상(mp4, webm)' },
  pdf: { attr: 'application/pdf', kinds: ['pdf'], say: 'PDF' },
};
const EXT_OK = ['webp', 'avif', 'png', 'jpg', 'jpeg', 'mp4', 'webm', 'pdf'];

function mediaSrc(v) {
  return S.uploads.get(v)?.url ?? v;
}
function rawFallback(el, v) {
  // GitHub 에 올렸지만 아직 사이트에 반영되지 않은 파일은 저장소에서 바로 불러 본다(공개 저장소일 때만 된다).
  if (S.backend.kind !== 'github' || !v.startsWith('/shots/')) return;
  el.addEventListener('error', () => { el.src = `https://raw.githubusercontent.com/${S.backend.repo}/${S.backend.branch}/public${v}`; }, { once: true });
}

/** png/jpg 를 가로 2560px 이하 WebP 로 바꾼다. 못 바꾸면 null. */
async function toWebp(file) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2560 / bmp.width);
    const canvas = h('canvas', { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) });
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/webp', 0.86));
    return blob && blob.type === 'image/webp' ? blob : null;
  } catch {
    return null;
  }
}

async function addUpload(doc, f, path, file) {
  const rule = ACCEPT[f.accept];
  const kind = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : file.type === 'application/pdf' ? 'pdf' : '';
  let ext = (file.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? '').toLowerCase();
  if (!rule.kinds.includes(kind) || !EXT_OK.includes(ext)) {
    throw new Error(`이 칸에는 ${rule.say}만 넣을 수 있습니다.${ext === 'gif' ? ' GIF 는 mp4 로 바꿔 넣어 주세요.' : ''}`);
  }
  let blob = file;
  let note = '';
  if (file.type === 'image/png' || file.type === 'image/jpeg') {
    const webp = await toWebp(file);
    if (webp && webp.size < file.size) { blob = webp; ext = 'webp'; note = ` (원본 ${fmtSize(file.size)}을 WebP 로 바꿈)`; }
  }
  if (blob.size > MAX_UPLOAD) throw new Error(`파일이 너무 큽니다(${fmtSize(blob.size)}). 25MB 이하로 줄여 주세요. 긴 영상은 YouTube 에 올리고 주소를 넣는 편이 맞습니다.`);
  if (kind === 'video' && blob.size > 15 * 1048576) note += ' · 영상이 15MB 를 넘습니다. 휴대폰에서는 받는 데 오래 걸립니다.';
  if (kind === 'image' && blob.size > 600 * 1024) note += ' · 사진이 600KB 를 넘습니다.';
  const stem = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || path.split('.').pop();
  const name = `${doc.id.split('/').pop()}-${stem}-${Date.now().toString(36).slice(-4)}.${ext}`;
  const sitePath = `/shots/${name}`;
  S.uploads.set(sitePath, { blob, url: URL.createObjectURL(blob), saved: false });
  return { sitePath, info: `${fmtSize(blob.size)}${note}` };
}

function mediaKind(p) {
  if (/\.pdf$/i.test(p)) return 'pdf';
  if (isVideo(p)) return 'video';
  return 'image';
}

async function listAllMedia() {
  const remote = await S.backend.list('public/shots/').catch(() => []);
  const set = new Set(remote.filter((n) => !n.startsWith('.') && EXT_OK.includes((n.split('.').pop() ?? '').toLowerCase())).map((n) => `/shots/${n}`));
  for (const p of S.uploads.keys()) set.add(p);
  return [...set].sort((a, b) => a.localeCompare(b));
}

/** 미디어 라이브러리 창. acceptKind('image'|'media'|'pdf'|'all'), onPick 모드이면 고른 경로 문자열을 돌려준다. */
async function openMediaLibrary(acceptKind = 'all', { doc, path, browseOnly = false } = {}) {
  const allowedKinds = acceptKind === 'all' ? ['image', 'video', 'pdf'] : ACCEPT[acceptKind]?.kinds ?? ['image', 'video', 'pdf'];
  let items = await listAllMedia();
  let filter = '';
  let kindTab = 'all';
  const dlg = $('#dlg');
  const grid = h('div', { class: 'mlib-grid' });
  const msg = h('small', { class: 'info' });
  const search = h('input', { type: 'search', placeholder: '파일 이름 검색…' });
  const uploadInput = h('input', {
    type: 'file',
    accept: acceptKind === 'all' ? 'image/png,image/jpeg,image/webp,image/avif,video/mp4,video/webm,application/pdf' : ACCEPT[acceptKind].attr,
    hidden: true,
  });

  return new Promise((done) => {
    const finish = (v) => { dlg.classList.remove('wide'); dlg.close(); done(v); };

    const draw = () => {
      const q = filter.trim().toLowerCase();
      const shown = items.filter((p) => {
        const k = mediaKind(p);
        if (!allowedKinds.includes(k)) return false;
        if (kindTab !== 'all' && k !== kindTab) return false;
        return !q || p.toLowerCase().includes(q);
      });
      if (shown.length === 0) {
        grid.replaceChildren(h('div', { class: 'mlib-empty', text: '표시할 파일이 없습니다. 위 "＋ 파일 올리기"로 추가하세요.' }));
        return;
      }
      grid.replaceChildren(...shown.map((p) => {
        const k = mediaKind(p);
        let thumb;
        if (k === 'pdf') thumb = h('span', { text: 'PDF' });
        else if (k === 'video') thumb = h('video', { src: mediaSrc(p), muted: true, playsInline: true, preload: 'metadata' });
        else { thumb = h('img', { src: mediaSrc(p), alt: '', loading: 'lazy' }); rawFallback(thumb, p); }
        const name = p.split('/').pop();
        return h('button', {
          type: 'button',
          class: 'mlib-item',
          title: p,
          onclick: async () => {
            if (browseOnly) {
              try { await navigator.clipboard.writeText(p); msg.textContent = `경로 복사됨: ${p}`; } catch { msg.textContent = p; }
              return;
            }
            finish(p);
          },
        },
          h('div', { class: 'mlib-thumb' }, thumb),
          h('span', { class: 'mlib-name', text: name }));
      }));
    };

    search.addEventListener('input', () => { filter = search.value; draw(); });
    uploadInput.addEventListener('change', async () => {
      const file = uploadInput.files[0];
      uploadInput.value = '';
      if (!file) return;
      try {
        msg.textContent = '올릴 준비를 하는 중…';
        const fk = file.type === 'application/pdf' ? 'pdf' : file.type.startsWith('video/') ? 'media' : 'image';
        const up = await addUpload(doc ?? S.docs.get(S.current), { accept: acceptKind === 'all' ? fk : acceptKind }, path ?? 'shot', file);
        items = await listAllMedia();
        msg.textContent = `준비됨: ${up.sitePath} (${up.info})`;
        if (!browseOnly) return finish(up.sitePath);
        draw();
      } catch (err) {
        msg.textContent = err.message;
      }
    });

    const tabs = allowedKinds.length > 1
      ? h('div', { class: 'seg' }, [['all', '전체'], ['image', '사진'], ['video', '영상'], ['pdf', 'PDF']]
          .filter(([k]) => k === 'all' || allowedKinds.includes(k))
          .map(([k, label]) => {
            const b = h('button', { type: 'button', text: label, 'aria-pressed': String(k === 'all') });
            b.addEventListener('click', () => {
              kindTab = k;
              b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
              draw();
            });
            return b;
          }))
      : '';

    dlg.classList.add('wide');
    dlg.replaceChildren(
      h('div', { class: 'dbody' },
        h('div', { class: 'mlib-head' },
          h('h3', { text: browseOnly ? '미디어 라이브러리 (클릭해 경로 복사)' : '미디어 라이브러리에서 고르기' }),
          h('button', { type: 'button', class: 'primary', text: '＋ 파일 올리기', onclick: () => uploadInput.click() }),
          uploadInput),
        h('div', { class: 'mlib-head' }, search, tabs),
        msg,
        grid),
      h('div', { class: 'dacts' }, h('button', { type: 'button', text: '닫기', onclick: () => finish(null) })),
    );
    dlg.oncancel = (ev) => { ev.preventDefault(); finish(null); };
    draw();
    dlg.showModal();
  });
}

function renderFile(doc, f, path) {
  const ref = `${doc.id}:${path}`;
  const thumb = h('div', { class: 'thumb' });
  const info = h('small', { class: 'info' });
  const box = h('input', { type: 'text', value: getAt(doc.data, path) ?? '', placeholder: '비어 있음', spellcheck: false });
  box.dataset.ref = ref;
  const paint = () => {
    const v = getAt(doc.data, path) ?? '';
    let node = h('span', { text: '없음' });
    if (v && /\.pdf$/i.test(v)) node = h('span', { text: 'PDF' });
    else if (v && isVideo(v)) { node = h('video', { src: mediaSrc(v), muted: true, loop: true, autoplay: true, playsInline: true }); rawFallback(node, v); }
    else if (v) { node = h('img', { src: mediaSrc(v), alt: '' }); rawFallback(node, v); }
    thumb.replaceChildren(node);
  };
  const set = (v) => { box.value = v; setValue(doc, path, v); paint(); };
  box.addEventListener('input', () => { setValue(doc, path, box.value.trim()); paint(); });
  const picker = h('input', { type: 'file', accept: ACCEPT[f.accept].attr, hidden: true });
  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    picker.value = '';
    if (!file) return;
    try {
      info.textContent = '올릴 준비를 하는 중…';
      const up = await addUpload(doc, f, path, file);
      info.textContent = `${up.info} · 저장하면 올라갑니다.`;
      set(up.sitePath);
    } catch (err) {
      info.textContent = '';
      tell(err.message);
    }
  });
  paint();
  return h('div', { class: 'f file' },
    h('span', { class: 'l', text: f.label }),
    h('div', { class: 'frow' }, thumb, h('div', { class: 'fcol' },
      box,
      h('div', { class: 'fbtn' },
        h('button', { type: 'button', text: '파일 선택', onclick: () => picker.click() }),
        h('button', {
          type: 'button', text: '라이브러리',
          onclick: async () => {
            const picked = await openMediaLibrary(f.accept, { doc, path });
            if (picked) { info.textContent = '라이브러리에서 선택했습니다.'; set(picked); }
          },
        }),
        h('button', { type: 'button', text: '비우기', onclick: () => { info.textContent = ''; set(''); } })),
      picker)),
    info, f.help ? h('small', { text: f.help }) : '');
}

// ── 미리보기 ────────────────────────────────────────
const FRAME_CSS = `
@font-face { font-family: "REATIC Local"; src: local("REATIC Light"), local("REATIC-Light"); }
html.adm *, html.adm *::before, html.adm *::after { animation: none !important; }
html.adm { scroll-behavior: auto !important; }
.display.live { font-family: "REATIC Local", var(--font); letter-spacing: 0; word-spacing: -.22em; line-height: 1; }
html.adm-edit [data-e] { cursor: text; }
html.adm-edit [data-e]:hover { outline: 1px dashed #4cc2ff; outline-offset: 3px; }
html.adm-edit [data-e-img] { cursor: pointer; }
html.adm-slots [data-e-img] { outline: 2px dashed #4cc2ff; outline-offset: -2px; }
html.adm-slots [data-e-img]::after {
  content: "사진 자리"; position: absolute; left: 8px; top: 8px; z-index: 5; pointer-events: none;
  font: 700 11px/1 system-ui, sans-serif; letter-spacing: 0; padding: 5px 7px; border-radius: 3px; background: #4cc2ff; color: #000;
}
html.adm-slots .hero .bg [data-e-img]::after { content: "배경 사진·영상 자리"; top: auto; bottom: 12px; left: 12px; }
html.adm-slots .frame [data-e-img]::after { content: "클립·사진 자리"; }
html.adm-slots .hero .bg .ph span { display: none; }
.adm-flash { outline: 3px solid #ffd54a !important; outline-offset: 3px !important; }
`;

const frame = () => $('#frame');
function fdoc() {
  try { return frame().contentDocument; } catch { return null; }
}
function framePath() {
  try { return frame().contentWindow.location.pathname; } catch { return null; }
}

/** 미리보기를 정해진 폭으로 그리고, 칸이 더 좁으면 통째로 줄여서 보여 준다. */
function fitFrame() {
  const st = $('#stage');
  const vp = st.dataset.vp;
  const pad = vp === 'pc' ? 0 : 12;
  const cw = st.clientWidth, ch = st.clientHeight - pad * 2;
  if (cw < 1 || ch < 1) return;
  const want = vp === 'pc' ? Math.max(VP_WIDTH.pc, cw) : VP_WIDTH[vp];
  const k = Math.min(1, cw / want);
  Object.assign(frame().style, {
    width: `${want}px`, height: `${Math.round(ch / k)}px`, top: `${pad}px`, left: `${Math.max(0, Math.round((cw - want * k) / 2))}px`, transform: k < 1 ? `scale(${k})` : '',
  });
  $('#zoom').textContent = k < 1 ? `${Math.round(k * 100)}%` : '';
  $('#zoom').title = `폭 ${want}px 화면을 칸에 맞게 줄여서 보여 줍니다`;
}

function syncFrameFlags() {
  const root = fdoc()?.documentElement;
  if (!root) return;
  root.classList.add('adm');
  root.classList.toggle('adm-edit', S.mode === 'edit');
  root.classList.toggle('adm-slots', $('#slots').checked);
}

function onFrameLoad() {
  const d = fdoc();
  if (!d?.head) return;
  if (!d.getElementById('adm-style')) d.head.append(Object.assign(d.createElement('style'), { id: 'adm-style', textContent: FRAME_CSS }));
  syncFrameFlags();
  d.addEventListener('click', onFrameClick, true);
  applyAll();
  if (S.scrollY != null) { frame().contentWindow.scrollTo(0, S.scrollY); S.scrollY = null; }
  // 미리보기에서 다른 페이지로 갔으면 오른쪽과 왼쪽 목록도 그 문서로 바꾼다
  const here = framePath();
  const hit = [...S.docs.values()].find((x) => !x.isNew && docUrl(x) === here);
  if (S.view === 'site' && hit && hit.id !== S.current && S.current !== 'site' && S.current !== 'style') openDoc(hit.id, { navigate: false });
  else updateCrumb();
}

function onFrameClick(ev) {
  if (S.mode !== 'edit') return;
  const link = ev.target.closest?.('a[href]');
  // Ctrl 또는 Alt 를 누른 채 링크를 클릭하면 편집 모드에서도 바로 페이지 이동
  if (link && (ev.ctrlKey || ev.metaKey || ev.altKey) && !link.getAttribute('href').startsWith('#')) return;
  const target = ev.target.closest?.('[data-e],[data-e-img]');
  if (target) {
    ev.preventDefault();
    ev.stopPropagation();
    focusRef(target.dataset.e ?? target.dataset.eImg);
    return;
  }
  if (link && !link.getAttribute('href').startsWith('#')) {
    ev.preventDefault();
    say('다른 페이지로 가려면 왼쪽 목록에서 고르거나, Ctrl+클릭 / 위 "이동" 모드를 쓰세요.');
  }
}

function flash(el, win = window) {
  el.classList.add('adm-flash');
  win.setTimeout(() => el.classList.remove('adm-flash'), 1100);
}

function focusRef(ref) {
  const [id] = splitRef(ref);
  if (!S.docs.has(id)) return;
  if (id !== S.current) openDoc(id, { navigate: false });
  setPanelHidden(false);
  const input = $(`#form [data-ref="${ref}"]`);
  if (!input) return say('이 글자를 고치는 칸을 찾지 못했습니다.');
  for (let p = input.parentElement; p && p.id !== 'form'; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
  const row = input.closest('.f');
  row.scrollIntoView({ block: 'center' });
  input.focus({ preventScroll: true });
  flash(row);
}

/** 그 칸이 미리보기가 지금 보여 주는 것과 다른가 */
function differs(ref) {
  const [id, path] = splitRef(ref);
  const doc = S.docs.get(id);
  if (!doc) return false;
  for (const s of S.stale) if (ref.startsWith(`${s}.`)) return false;
  return getAt(doc.data, path) !== getAt(doc.shown, path);
}
const valueOf = (ref) => { const [id, path] = splitRef(ref); return getAt(S.docs.get(id)?.data, path) ?? ''; };

const normLines = (s) => String(s ?? '').split('\n').map((t) => t.trim()).filter(Boolean).join(' ');
const slugId = (t) => t.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');
const withHeadingIds = (html) => html.replace(/<h2>(.*?)<\/h2>/g, (_, t) => `<h2 id="${slugId(t.replace(/<[^>]+>/g, ''))}">${t}</h2>`);

function textMismatch(el) {
  const ref = el.dataset.e;
  const v = String(valueOf(ref));
  const kind = el.dataset.eKind;
  if (kind === 'md') return S.backend?.kind === 'github';
  if (kind === 'tags') return el.innerHTML !== statusTags(v);
  if (kind === 'display') {
    const sr = el.querySelector('.sr-only')?.textContent?.trim();
    const built = sr ?? [...el.querySelectorAll('.wide .dl, :scope > .dl')].map((n) => n.textContent.trim()).join(' ');
    return normLines(v) !== normLines(built);
  }
  return el.textContent !== v;
}

function imgMismatch(el) {
  const v = String(valueOf(el.dataset.eImg));
  if (!v && el.hasAttribute('data-frame')) return false;
  const cur = el.querySelector('img')?.getAttribute('src')
    ?? el.querySelector('video source')?.dataset?.src
    ?? el.querySelector('video')?.getAttribute('src')
    ?? '';
  return cur !== v;
}

// AI 페이지와 소개 페이지의 본문은 사이트와 같은 모양(표의 프로젝트 색, 칸 나누기)으로 그린다.
// 프로젝트 이름 그림은 사이트가 이미 그려 둔 것을 다시 쓴다.
const nameMarks = new Map();
function dressPreview(el, html) {
  el.querySelectorAll('td.nm').forEach((td) => {
    const name = td.querySelector('.sr-only')?.textContent;
    if (name) nameMarks.set(name, td.innerHTML);
  });
  const projects = [...S.docs.values()].filter((d) => d.id.startsWith('project/'))
    .map((d) => ({ id: d.id.slice('project/'.length), title: d.data.title }));
  return dress(html, projects, (t) => nameMarks.get(t) ?? t);
}

function paintText(el) {
  const d = el.ownerDocument;
  const v = String(valueOf(el.dataset.e));
  const kind = el.dataset.eKind;
  if (kind === 'md') {
    const html = withHeadingIds((el.dataset.e.startsWith('blog/') ? blogMarked : marked).parse(v));
    el.innerHTML = 'eDress' in el.dataset ? dressPreview(el, html) : html;
    el.querySelectorAll('img').forEach((img) => { const u = S.uploads.get(img.getAttribute('src'))?.url; if (u) img.src = u; });
    return;
  }
  if (kind === 'tags') { el.innerHTML = statusTags(v); return; }
  if (kind !== 'display') { el.textContent = v; return; }
  const narrow = el.dataset.eNarrow ? String(valueOf(el.dataset.eNarrow)).trim() : '';
  const block = (cls, text) => {
    const span = Object.assign(d.createElement('span'), { className: cls });
    text.split('\n').map((t) => t.trim()).filter(Boolean)
      .forEach((t) => span.append(Object.assign(d.createElement('span'), { className: 'dl', textContent: t })));
    return span;
  };
  el.classList.add('plain', 'live');
  el.classList.toggle('has-narrow', !!narrow);
  el.replaceChildren(block('wide', v), ...(narrow ? [block('narrow', narrow)] : []));
}

function paintImage(el) {
  const d = el.ownerDocument;
  const v = String(valueOf(el.dataset.eImg));
  let node;
  if (!v) {
    node = Object.assign(d.createElement('div'), { className: 'ph' });
    node.style.setProperty('--h', el.dataset.hue ?? '200');
    node.append(Object.assign(d.createElement('span'), { textContent: el.dataset.label ?? '' }));
  } else if (isVideo(v)) {
    node = Object.assign(d.createElement('video'), { src: mediaSrc(v), muted: true, loop: true, autoplay: true, playsInline: true });
    rawFallback(node, v);
  } else {
    node = Object.assign(d.createElement('img'), { src: mediaSrc(v), alt: '' });
    rawFallback(node, v);
  }
  el.replaceChildren(node);
}

function applyStyle() {
  const root = fdoc()?.documentElement;
  const style = S.docs.get('style');
  if (root && style) for (const [k, v] of Object.entries(styleVars(style.data))) root.style.setProperty(k, v);
}

function syncHeroFrame(d) {
  const hero = d?.querySelector('section.hero');
  const home = S.docs.get('home')?.data;
  if (!hero || !home?.hero) return;
  const hasClip = Boolean(home.hero.clip || home.hero.clipPoster);
  const fr = hero.querySelector('.frame');
  if (fr) fr.hidden = !hasClip;
  hero.classList.toggle('full', !hasClip);
}

function applyRef(ref) {
  const d = fdoc();
  if (!d) return;
  if (ref.startsWith('style:')) return applyStyle();
  for (const s of S.stale) if (ref.startsWith(`${s}.`)) return;
  d.querySelectorAll(`[data-e="${ref}"],[data-e-narrow="${ref}"]`).forEach(paintText);
  d.querySelectorAll(`[data-e-img="${ref}"]`).forEach(paintImage);
  if (ref === 'home:hero.clip' || ref === 'home:hero.clipPoster') syncHeroFrame(d);
}

/** 미리보기가 새로 뜰 때마다, 아직 사이트에 반영되지 않은 최신 값까지 모두 맞춰 그린다. */
function applyAll() {
  const d = fdoc();
  if (!d) return;
  applyStyle();
  d.querySelectorAll('[data-e]').forEach((el) => {
    const ref = el.dataset.e;
    for (const s of S.stale) if (ref.startsWith(`${s}.`)) return;
    if (differs(ref) || (el.dataset.eNarrow && differs(el.dataset.eNarrow)) || textMismatch(el)) paintText(el);
  });
  d.querySelectorAll('[data-e-img]').forEach((el) => {
    const ref = el.dataset.eImg;
    for (const s of S.stale) if (ref.startsWith(`${s}.`)) return;
    if (differs(ref) || S.uploads.has(valueOf(ref)) || imgMismatch(el)) paintImage(el);
  });
  syncHeroFrame(d);
}

function reloadFrame() {
  try {
    S.scrollY = frame().contentWindow.scrollY;
    const p = framePath();
    if (S.backend?.kind === 'github' && p) frame().src = frameUrl(p);
    else frame().contentWindow.location.reload();
  } catch { /* 미리보기가 아직 없다 */ }
}

// ── 리틱체 제목 그림(GitHub 로 저장할 때만 여기서 만든다) ──
function collectForTitles() {
  const pick = (prefix) => Object.fromEntries([...S.docs.values()].filter((d) => d.id.startsWith(prefix)).map((d) => [d.id, d.data]));
  return { site: S.docs.get('site')?.data, home: S.docs.get('home')?.data, pages: pick('page/'), projects: pick('project/') };
}

async function connectFonts() {
  const ot = await import('./vendor/opentype.module.js');
  const found = {};
  const take = (buf) => {
    try {
      const font = ot.parse(buf);
      // 이름표 어딘가에 PostScript 이름이 그대로 들어 있다. Narrow, Wide, Fixed 같은 다른 굵기·폭은 받지 않는다.
      const names = JSON.stringify(font.names);
      if (names.includes('"REATIC-Light"')) found.Light = font;
      if (names.includes('"REATIC-Regular"')) found.Regular = font;
    } catch { /* 글꼴 파일이 아니다 */ }
  };
  if (window.queryLocalFonts) {
    try {
      for (const fd of await window.queryLocalFonts({ postscriptNames: ['REATIC-Light', 'REATIC-Regular'] })) take(await (await fd.blob()).arrayBuffer());
    } catch { /* 허락하지 않았거나 지원하지 않는다 */ }
  }
  if (!found.Light) {
    const go = await ask('설치된 리틱체를 자동으로 찾지 못했습니다.\n글꼴 파일 REATIC-Light.ttf 와 REATIC-Regular.ttf 를 직접 골라 주세요. 파일은 이 브라우저 안에서만 쓰이고 어디에도 올라가지 않습니다.',
      [['pick', '글꼴 파일 고르기', true], ['cancel', '취소']]);
    if (go !== 'pick') return false;
    const files = await new Promise((ok) => {
      const input = h('input', { type: 'file', accept: '.ttf,.otf', multiple: true });
      input.addEventListener('change', () => ok([...input.files]));
      input.addEventListener('cancel', () => ok([]));
      input.click();
    });
    for (const f of files) take(await f.arrayBuffer());
  }
  if (!found.Light) { await tell('리틱체(REATIC Light)를 찾지 못했습니다.'); return false; }
  S.fonts = found;
  return true;
}

/** 돌려주는 값: 올릴 파일 하나, 또는 null(올릴 것 없음), 또는 'cancel' */
async function titlesForCommit() {
  const wanted = wantedTitles(collectForTitles());
  const have = S.titles ?? {};
  const missing = wanted.filter((t) => !have[titleKey(t)]);
  if (missing.length === 0) return null;
  if (!S.fonts) {
    const answer = await ask(
      `큰 제목 ${missing.length}개가 바뀌었습니다: ${missing.map((t) => `"${t.text.replace(/\n/g, ' / ')}"`).join(', ')}\n` +
      '리틱체로 그리려면 이 PC 에 설치된 리틱체를 연결해야 합니다(글꼴은 어디에도 올라가지 않고, 그린 그림만 올라갑니다).\n' +
      '연결하지 않으면 바뀐 제목은 본문 글꼴(나눔스퀘어 네오)로 나옵니다.',
      [['font', '리틱체 연결하고 저장', true], ['plain', '본문 글꼴로 저장'], ['cancel', '취소']]);
    if (answer === 'cancel') return 'cancel';
    if (answer === 'plain') return null;
    if (!(await connectFonts())) return 'cancel';
  }
  const { titles, skipped } = buildTitles(S.fonts, wanted);
  const merged = {};
  for (const t of wanted) {
    const k = titleKey(t);
    if (titles[k]) merged[k] = titles[k]; else if (have[k]) merged[k] = have[k];
  }
  if (skipped.length) await tell(`리틱체에 없는 글자가 있어 본문 글꼴로 나오는 제목: ${skipped.join(', ')}`);
  return { path: TITLES_FILE, text: serializeTitles(merged), merged };
}

// ── 저장과 되돌리기 ─────────────────────────────────
function setBusy(on, text) {
  S.busy = on;
  document.body.classList.toggle('busy', on);
  if (text) say(text);
  updateStatus();
}

/** 바뀐 것을 저장한다. only 를 주면 그 문서(주소를 바꿨으면 옛 파일 포함)만 저장하고 나머지는 저장 대기로 둔다. */
async function save({ only } = {}) {
  const dirty = dirtyDocs().filter((d) => !only || d === only);
  const dels = [...S.deleted.values()].filter((d) => !only || d === only || d === only.renamedFrom);
  if (S.busy) return '다른 저장이 진행 중입니다.';
  if (dirty.length === 0 && dels.length === 0) return true;
  setBusy(true, '저장하는 중…');
  try {
    // 올리는 동안 더 쓴 내용은 저장 대기로 남도록, 지금 보내는 내용을 기억해 둔다
    const sent = new Map(dirty.map((d) => [d, JSON.stringify(d.data)]));
    const files = [
      ...dirty.map((d) => ({ path: d.def.file, text: serializeDoc(d) })),
      ...dels.map((d) => ({ path: d.def.file, delete: true })),
    ];
    const everything = JSON.stringify((only ? dirty : [...S.docs.values()]).map((d) => d.data));
    const ups = [...S.uploads].filter(([p, u]) => !u.saved && everything.includes(p));
    files.unshift(...ups.map(([p, u]) => ({ path: `public${p}`, blob: u.blob })));
    let titles = null;
    if (S.backend.kind === 'github' && !only) { // only 는 블로그 글이고, 글 제목은 리틱체 그림을 쓰지 않는다
      titles = await titlesForCommit();
      if (titles === 'cancel') { say('저장하지 않았습니다.'); return '저장을 취소했습니다.'; }
      if (titles) files.push({ path: titles.path, text: titles.text });
    }
    const summaryParts = [];
    if (dirty.length) summaryParts.push(`수정: ${dirty.map(docLabel).join(', ')}`);
    if (dels.length) summaryParts.push(`삭제: ${dels.map(docLabel).join(', ')}`);
    const res = await S.backend.commit(files, `관리자 화면에서 ${summaryParts.join(' / ')}`);
    const local = S.backend.kind === 'local';
    for (const d of dirty) {
      d.orig = sent.get(d);
      d.origData = JSON.parse(d.orig);
      d.isNew = false;
      d.renamedFrom = null;
      if (local) d.shown = JSON.parse(d.orig); // GitHub 쪽은 사이트가 다시 만들어질 때까지 미리보기에 계속 덧그린다
    }
    for (const d of dels) S.deleted.delete(d.id);
    for (const [p, u] of ups) {
      u.saved = true;
      // 이 PC 에 저장했으면 진짜 파일이 있으니 임시 주소를 버린다. GitHub 쪽은 사이트에 반영될 때까지 임시 주소로 보여 준다.
      if (local) { URL.revokeObjectURL(u.url); S.uploads.delete(p); }
    }
    if (titles) S.titles = titles.merged;
    if (local) {
      if (!only) S.stale.clear();
      renderPanel();
      const want = docUrl(S.docs.get(S.current));
      setTimeout(() => { if (want && framePath() !== want) frame().src = want; else reloadFrame(); }, 400);
      say('저장했습니다. 이 PC 의 파일이 바뀌었습니다.', 'ok');
    } else {
      say('GitHub 에 올렸습니다. 사이트에는 1~2분 뒤에 반영됩니다. ', 'ok', { href: res.actions, text: '진행 상황 보기' });
    }
    return true;
  } catch (err) {
    say(`저장하지 못했습니다: ${err.message}`, 'err');
    return err.message;
  } finally {
    setBusy(false);
  }
}

/** 문서 하나의 저장하지 않은 변경을 버린다(새 문서는 없애고, 삭제 예정은 되살린다). */
function revertDoc(doc) {
  if (S.deleted.get(doc.id) === doc) {
    S.deleted.delete(doc.id);
    doc.data = JSON.parse(doc.orig);
    S.docs.set(doc.id, doc);
  } else if (doc.isNew) {
    S.docs.delete(doc.id);
    const old = doc.renamedFrom;
    if (old) { S.deleted.delete(old.id); old.data = JSON.parse(old.orig); S.docs.set(old.id, old); }
  } else doc.data = JSON.parse(doc.orig);
  for (const k of [...S.stale]) if (k.startsWith(`${doc.id}:`)) S.stale.delete(k);
}

async function pendingList() {
  const box = h('div', { class: 'dform' });
  const redraw = () => {
    const moved = new Set(dirtyDocs().map((d) => d.renamedFrom).filter(Boolean)); // 주소를 바꾼 글의 옛 파일은 따로 보이지 않는다
    const rows = [
      ...dirtyDocs().map((d) => [d, d.renamedFrom ? '주소 바꿈' : d.isNew ? '새 문서' : '수정']),
      ...[...S.deleted.values()].filter((d) => !moved.has(d)).map((d) => [d, '삭제']),
    ];
    if (!rows.length) return box.dispatchEvent(new CustomEvent('pick', { detail: 'close' }));
    box.replaceChildren(h('h3', { text: '저장 대기' }), h('div', { class: 'pend' }, rows.map(([d, kind]) => h('div', { class: 'pendrow' },
      h('b', { text: docLabel(d) }), h('small', { text: kind }),
      kind === '삭제' ? '' : h('button', { type: 'button', class: 'mini', text: '열기', onclick: () => box.dispatchEvent(new CustomEvent('pick', { detail: d.id })) }),
      h('button', {
        type: 'button', class: 'mini danger', text: d.isNew && !d.renamedFrom ? '버리기' : '되돌리기',
        onclick: () => {
          const kept = readDraft(d.id);
          revertDoc(d);
          say(kept ? '되돌렸습니다. 쓰던 글은 이 브라우저의 자동 보관본에 남아 있습니다.' : '되돌렸습니다.', 'ok');
          if (!S.docs.has(S.current)) S.current = d.renamedFrom?.id ?? 'home';
          updateStatus();
          if (S.view === 'site') { openDoc(S.current); reloadFrame(); }
          redraw();
        },
      })))));
  };
  redraw();
  const r = await ask(box, [['save', '모두 저장', true], ['close', '닫기']]);
  if (r === 'save') save();
  else if (r !== 'close') openDoc(r, { writer: true });
}

async function discard() {
  const dirty = dirtyDocs();
  const dels = [...S.deleted.values()];
  if (dirty.length === 0 && dels.length === 0) return;
  const names = [...dirty.map(docLabel), ...dels.map((d) => `${docLabel(d)}(삭제)`)];
  if (await ask(`저장하지 않은 변경(${names.join(', ')})을 버릴까요?`, [['ok', '버리기', true], ['cancel', '취소']]) !== 'ok') return;
  for (const d of [...dirty, ...dels]) if (S.docs.get(d.id) === d || S.deleted.get(d.id) === d) revertDoc(d);
  S.stale.clear();
  if (!S.docs.has(S.current)) S.current = 'home';
  updateStatus();
  if (S.view === 'posts') return say('되돌렸습니다.');
  const url = docUrl(S.docs.get(S.current));
  openDoc(S.current, { navigate: false });
  if (url && framePath() !== url) frame().src = frameUrl(url); else reloadFrame();
  say('되돌렸습니다.');
}

// ── 시작 ────────────────────────────────────────────
function setNavCollapsed(collapsed) {
  $('#split').classList.toggle('nav-collapsed', collapsed);
  $('#navToggle').setAttribute('aria-pressed', String(!collapsed));
  try { localStorage.setItem(NAV_COLLAPSED_KEY, collapsed ? '1' : '0'); } catch { /* ignore */ }
}

function setPanelHidden(hidden) {
  $('#split').classList.toggle('panel-hidden', hidden);
  $('#panelToggle').setAttribute('aria-pressed', String(!hidden));
  try { localStorage.setItem(PANEL_OFF_KEY, hidden ? '1' : '0'); } catch { /* ignore */ }
}

function wire() {
  const initCollapsed = (() => { try { return localStorage.getItem(NAV_COLLAPSED_KEY) === '1'; } catch { return false; } })();
  setNavCollapsed(initCollapsed);
  $('#navToggle').addEventListener('click', () => setNavCollapsed(!$('#split').classList.contains('nav-collapsed')));
  $('#navFilter').addEventListener('input', (e) => { S.navFilter = e.target.value; renderNav(); });
  $('#openMedia').addEventListener('click', () => openMediaLibrary('all', { browseOnly: true }));
  $('#reloadPreview').addEventListener('click', reloadFrame);
  $('#save').addEventListener('click', () => save());
  $('#dirty').addEventListener('click', pendingList);
  new ResizeObserver(() => $('.panel').style.setProperty('--ph', `${$('#panelHead').offsetHeight}px`)).observe($('#panelHead'));
  wireSplitter($('#splitter'), { host: $('#split'), prop: '--panel-w', pane: $('.panel'), key: 'portfolio-admin-panel-width' });
  setPanelHidden((() => { try { return localStorage.getItem(PANEL_OFF_KEY) === '1'; } catch { return false; } })());
  $('#panelToggle').addEventListener('click', () => setPanelHidden(!$('#split').classList.contains('panel-hidden')));
  $('#tabs').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v;
    if (v === 'posts') openPosts();
    else if (v) openDoc(S.docs.has(S.siteDoc) ? S.siteDoc : 'home');
  });
  $('#newPost').addEventListener('click', () => newBlogPost());
  new ResizeObserver(fitFrame).observe($('#stage'));
  $('#discard').addEventListener('click', discard);
  $('#slots').addEventListener('change', syncFrameFlags);
  const seg = (id, fn) => $(id).addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    $(id).querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    fn(b.dataset.v);
  });
  seg('#mode', (v) => { S.mode = v; syncFrameFlags(); });
  seg('#vp', (v) => { $('#stage').dataset.vp = v; fitFrame(); });
  frame().addEventListener('load', onFrameLoad);
  // 칸에 들어가면 미리보기에서 그 자리를 보여 준다
  $('#form').addEventListener('focusin', (e) => {
    const ref = e.target.dataset?.ref;
    const el = ref && fdoc()?.querySelector(`[data-e="${ref}"],[data-e-img="${ref}"]`);
    el?.closest('.turn:not(.on)')?.querySelector('.q button').click(); // 질문과 답은 고치는 항목을 펼친다
    if (el && el.getClientRects().length) { el.scrollIntoView({ block: 'nearest' }); flash(el, frame().contentWindow); }
  });
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    if (S.writer) S.writer.quickSave(); // 글쓰기 화면에서는 이 글만 저장한다
    else if (!$('#dlg').open) save();
  } });
  addEventListener('beforeunload', (e) => { if (totalPending()) e.preventDefault(); });
  // 로그아웃은 이 탭의 로그인만 끝낸다. 패스키로 잠가 둔 토큰은 남아서 다음에 패스키로 다시 들어온다.
  $('#logout').addEventListener('click', () => {
    sessionStorage.removeItem(LOGIN_KEY);
    localStorage.removeItem(LOGIN_KEY);
    location.reload();
  });
}

async function boot() {
  $('#login').hidden = true;
  $('#app').hidden = false;
  $('#where').textContent = S.backend.label;
  $('#logout').hidden = S.backend.kind !== 'github';
  say('읽는 중…');
  await loadAll();
  if (!S.docs.has('home') || !S.docs.has('site')) {
    say('사이트 내용 파일(src/data/home.json 등)을 찾지 못했습니다. 저장소와 브랜치를 확인하세요.', 'err');
    return;
  }
  wire();
  updateStatus();
  openDoc('home');
  say(S.backend.kind === 'local'
    ? '이 PC 의 파일을 고칩니다. 저장하면 미리보기가 새로 뜹니다.'
    : '저장하면 GitHub 에 커밋되고, 1~2분 뒤 사이트에 반영됩니다.');
}

// remember: 'passkey'(패스키로 잠가 저장) | 'tab'(이 탭에만) | 'plain'(잠그지 않고 저장) | 'unlocked'(방금 패스키로 푼 것, 다시 저장하지 않음)
async function signIn(cred, remember) {
  const backend = makeGitHub(cred);
  await backend.check();
  S.backend = backend;
  sessionStorage.removeItem(LOGIN_KEY);
  localStorage.removeItem(LOGIN_KEY);
  let note = '';
  if (remember === 'passkey') {
    try {
      await lockWithPasskey(cred);
    } catch (err) {
      // 패스키로 잠그지 못해도 로그인은 된다. 이 탭에서만 유지한다.
      note = `패스키로 저장하지 못했습니다: ${passkeyError(err)} 이번에는 이 탭에서만 로그인합니다.`;
      sessionStorage.setItem(LOGIN_KEY, JSON.stringify({ ...cred, keep: false }));
    }
  } else if (remember === 'plain') {
    forgetPasskey();
    localStorage.setItem(LOGIN_KEY, JSON.stringify({ ...cred, keep: true }));
  } else if (remember === 'tab') {
    sessionStorage.setItem(LOGIN_KEY, JSON.stringify({ ...cred, keep: false }));
  }
  await boot();
  if (note) say(note, 'err');
}

async function start() {
  if (await detectLocal()) {
    S.backend = makeLocal();
    return boot();
  }
  const config = await fetch('./admin.config.json').then((r) => r.json()).catch(() => ({}));
  const saved = JSON.parse(sessionStorage.getItem(LOGIN_KEY) ?? localStorage.getItem(LOGIN_KEY) ?? 'null');
  if (saved?.token) {
    try { return await signIn(saved, saved.keep ? 'plain' : 'tab'); } catch { /* 토큰이 만료됐을 수 있다. 로그인 화면으로 간다 */ }
  }
  const form = $('#loginForm');
  const pk = savedPasskey();
  form.repo.value = saved?.repo ?? pk?.repo ?? config.repo ?? '';
  form.branch.value = saved?.branch ?? pk?.branch ?? config.branch ?? 'main';
  if (!passkeySupported()) {
    const opt = form.remember.querySelector('option[value="passkey"]');
    opt.disabled = true;
    opt.textContent = '패스키로 잠가서 저장 (이 브라우저는 지원하지 않음)';
    form.remember.value = 'tab';
  }
  $('#login').hidden = false;

  // 이 브라우저에 패스키로 잠근 토큰이 있으면 패스키 버튼을 먼저 보여 준다.
  // 패스키 창은 버튼을 눌렀을 때만 띄운다(브라우저가 사용자 동작 없이는 막는다).
  const pkCard = $('#pkLogin');
  const showForm = () => { pkCard.hidden = true; form.hidden = false; };
  if (pk && passkeySupported()) {
    form.hidden = true;
    pkCard.hidden = false;
    $('#pkWhere').textContent = `${pk.repo} · ${pk.branch}`;
    $('#pkUseToken').addEventListener('click', showForm);
    $('#pkForget').addEventListener('click', async () => {
      const go = await ask('이 브라우저에 패스키로 잠가 둔 토큰을 지웁니다.\n다음에는 토큰을 다시 넣어야 합니다.', [['yes', '지우기', true], ['no', '취소']]);
      if (go !== 'yes') return;
      forgetPasskey();
      showForm();
    });
    $('#pkGo').addEventListener('click', async () => {
      const msg = $('#pkMsg');
      msg.textContent = '패스키를 확인하는 중…';
      $('#pkGo').disabled = true;
      try {
        await signIn(await unlockWithPasskey(), 'unlocked');
      } catch (err) {
        msg.textContent = passkeyError(err);
        $('#pkGo').disabled = false;
      }
    });
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#loginMsg');
    msg.textContent = '확인하는 중…';
    form.querySelector('button').disabled = true;
    try {
      await signIn({ repo: form.repo.value.trim(), branch: form.branch.value.trim() || 'main', token: form.token.value.trim() }, form.remember.value);
    } catch (err) {
      msg.textContent = err.message;
      form.querySelector('button').disabled = false;
    }
  });
}

start().catch((err) => {
  document.body.append(h('pre', { class: 'fatal', text: `관리자 화면을 열지 못했습니다.\n${err.stack ?? err}` }));
});
