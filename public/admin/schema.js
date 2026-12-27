// 관리자 화면 오른쪽에 어떤 칸을 보여 줄지 적은 곳.
// 칸을 더하거나 빼면 src/content.config.ts(프로젝트·페이지) 또는 src/data/*.json 도 같이 고친다.

const text = (key, label, o = {}) => ({ type: 'text', key, label, ...o });
const area = (key, label, o = {}) => ({ type: 'area', key, label, rows: 3, ...o });
const md = (key, label, o = {}) => ({ type: 'md', key, label, rows: 7, help: 'Markdown 을 쓸 수 있습니다(빈 줄로 문단 나눔, - 목록, **굵게**, [글자](주소)).', ...o });
const file = (key, label, o = {}) => ({ type: 'file', key, label, accept: 'media', ...o });
const num = (key, label, min, max, step, o = {}) => ({ type: 'num', key, label, min, max, step, ...o });
const color = (key, label, o = {}) => ({ type: 'color', key, label, ...o });
const bool = (key, label, o = {}) => ({ type: 'bool', key, label, ...o });
const select = (key, label, options, o = {}) => ({ type: 'select', key, label, options, ...o });
const group = (key, label, fields, o = {}) => ({ type: 'group', key, label, fields, ...o });
const section = (label, fields, o = {}) => ({ type: 'section', label, fields, ...o });
const list = (key, label, fields, blank, o = {}) => ({ type: 'list', key, label, fields, blank, itemLabel: 'title', ...o });

const DISPLAY_HELP = '리틱체로 그려지는 큰 제목입니다.';

const cardFields = [
  text('title', '제목'),
  area('desc', '설명'),
  select('project', '이어질 프로젝트', 'projects', { help: '고르면 카드를 눌렀을 때 그 프로젝트 페이지로 갑니다.' }),
  file('image', '사진·클립', { help: '이어질 프로젝트의 테마 틀에 담겨 나옵니다.' }),
];
const blankCard = { title: '', desc: '', project: '', image: '' };

const sectionHead = (extra = []) => [
  text('title', '구역 제목'),
  text('button', '버튼 글자', { help: '비우면 버튼이 사라집니다.' }),
  text('label', '떠 있는 메뉴에 쓰는 이름', { help: '스크롤하면 위에 뜨는 알약 메뉴의 이름. 비우면 메뉴에서 빠집니다.' }),
  ...extra,
];

export const DOCS = {
  home: {
    label: '첫 화면',
    file: 'src/data/home.json',
    url: () => '/',
    fields: [
      group('hero', '맨 위', [
        text('eyebrow', '제목 위 작은 글'),
        area('title', '큰 제목', { help: `${DISPLAY_HELP} 줄을 바꾸면 화면에서도 줄이 바뀝니다.` }),
        area('titleNarrow', '큰 제목(휴대폰 폭)', { help: '화면 폭이 720px 이하일 때 쓰는 줄바꿈. 비우면 위 제목을 그대로 씁니다.' }),
        text('button', '버튼 글자'),
        file('cover', '배경 사진·영상', { accept: 'media', help: '사진(가로 2560px 이상 권장) 또는 배경 영상(mp4/webm, 소리 없음). 영상을 넣으면 첫 화면 배경에 자동 반복 재생됩니다.' }),
        file('clip', '화면 틀에 넣을 클립 (선택)', { help: '비워 두면 아래 기기 화면 틀이 숨겨지고 배경 사진·영상이 전체로 보입니다. 넣으면 제목 아래 16:9 화면 틀에 표시됩니다.' }),
        file('clipPoster', '클립이 뜨기 전 정지 화면', { accept: 'image' }),
      ], { open: true }),
      group('intro', '소개 띠 (맨 위 바로 아래)', [
        text('title', '이름', { help: DISPLAY_HELP }),
        text('role', '이름 아래 작은 글', { help: '비우면 나오지 않습니다.' }),
        list('facts', '줄', [text('title', '구분'), text('body', '내용')], { title: '', body: '' }),
        text('button', '버튼 글자', { help: '소개 페이지(/about/)로 갑니다. 비우면 버튼이 사라집니다.' }),
        text('label', '떠 있는 메뉴에 쓰는 이름', { help: '스크롤하면 위에 뜨는 알약 메뉴의 이름. 비우면 메뉴에서 빠집니다.' }),
      ]),
      group('projects', '프로젝트 구역', sectionHead()),
      group('strengths', '강점 구역', sectionHead([list('cards', '카드', cardFields, blankCard)])),
      group('ai', 'AI 구역', sectionHead([list('cards', '카드', cardFields, blankCard)])),
      group('posts', '최근 글 구역', sectionHead()),
      group('about', '기술, 사이트 제작 칸', [
        text('button', '아래 링크 글자'),
        list('items', '항목', [text('title', '제목'), md('body', '내용', { rows: 5 })], { title: '', body: '' }),
      ]),
      group('learning', 'Visual Learning 구역 (학습 페이지 묶음)', [
        text('title', '제목', { help: DISPLAY_HELP }),
        area('desc', '소개 글', { rows: 2 }),
        text('label', '떠 있는 메뉴에 쓰는 이름', { help: '스크롤하면 위에 뜨는 알약 메뉴의 이름. 비우면 메뉴에서 빠집니다.' }),
      ]),
      group('gamemath', 'Visual Learning: GameMath', [
        text('title', '제목', { help: DISPLAY_HELP }),
        area('desc', '소개 글', { rows: 3 }),
        text('chapters', '장 수 앞의 이름', { help: '개수는 학습 페이지에서 세어 자동으로 나옵니다.' }),
        text('formulas', '공식 수 앞의 이름', { help: '개수는 학습 페이지에서 세어 자동으로 나옵니다.' }),
        list('facts', '줄', [text('title', '구분'), text('body', '내용')], { title: '', body: '' }),
        text('button', '버튼 글자', { help: '학습 페이지(/visual-gamemath/)로 갑니다.' }),
        list('slides', '차례로 넘어가는 화면', [text('title', '테마 이름'), file('image', '화면 사진', { accept: 'image', help: '16:9' })], { title: '', image: '' }),
      ]),
      group('shader', 'Visual Learning: Shader', [
        text('title', '제목', { help: DISPLAY_HELP }),
        area('desc', '소개 글', { rows: 3 }),
        text('pixel', '픽셀 셰이더 수 앞의 이름', { help: '개수는 학습 페이지에서 세어 자동으로 나옵니다.' }),
        text('vertex', '버텍스 셰이더 수 앞의 이름', { help: '개수는 학습 페이지에서 세어 자동으로 나옵니다.' }),
        text('pipeline', '렌더링 파이프라인 수 앞의 이름', { help: '개수는 학습 페이지에서 세어 자동으로 나옵니다.' }),
        text('read', '코드 읽는 법 수 앞의 이름', { help: '개수는 학습 페이지에서 세어 자동으로 나옵니다.' }),
        text('make', '생각하고 구현하는 법 수 앞의 이름', { help: '개수는 학습 페이지에서 세어 자동으로 나옵니다.' }),
        text('object', '물체 그리기 수 앞의 이름', { help: '개수는 학습 페이지에서 세어 자동으로 나옵니다.' }),
        list('facts', '줄', [text('title', '구분'), text('body', '내용')], { title: '', body: '' }),
        text('button', '버튼 글자', { help: '학습 페이지(/visual-shader/)로 갑니다.' }),
        list('slides', '차례로 넘어가는 화면', [text('title', '예제 이름'), file('image', '화면 사진', { accept: 'image', help: '16:9' })], { title: '', image: '' }),
      ]),
      group('algo', 'Visual Learning: Game Algorithm', [
        text('title', '제목', { help: DISPLAY_HELP }),
        area('desc', '소개 글', { rows: 3 }),
        text('chapters', '장 수 앞의 이름', { help: '개수는 학습 페이지에서 세어 자동으로 나옵니다.' }),
        text('examples', '예제 수 앞의 이름', { help: '개수는 학습 페이지에서 세어 자동으로 나옵니다.' }),
        list('facts', '줄', [text('title', '구분'), text('body', '내용')], { title: '', body: '' }),
        text('button', '버튼 글자', { help: '학습 페이지(/visual-game-algorithm/)로 갑니다.' }),
        list('slides', '차례로 넘어가는 화면', [text('title', '장 이름'), file('image', '화면 사진', { accept: 'image', help: '16:9' })], { title: '', image: '' }),
      ]),
    ],
  },

  site: {
    label: '사이트 공통',
    file: 'src/data/site.json',
    url: null,
    fields: [
      section('기본', [
        text('name', '이름', { help: `왼쪽 위에 나옵니다. ${DISPLAY_HELP}` }),
        text('role', '직무', { help: '브라우저 탭 제목에 쓰입니다.' }),
        text('tagline', '한 줄 소개', { help: '바닥글 왼쪽에 나옵니다.' }),
        area('description', '검색·공유 설명', { rows: 2 }),
        bool('noindex', '검색에 나오지 않게 하기', { help: '내용을 채우는 동안 켜 둡니다. 지원서에 주소를 넣기 전에 끕니다. 주소를 아는 사람은 켜져 있어도 볼 수 있습니다.' }),
      ], { open: true }),
      section('블로그', [
        text('blogCategories', '기본 카테고리', { help: '쉼표로 나눕니다. 글이 없어도 글쓰기 화면의 카테고리 고르기에 나옵니다. 사이트의 카테고리 줄에는 글이 있는 카테고리만 나옵니다.' }),
      ]),
      section('연락처', [
        text('github', 'GitHub 주소'),
        text('email', '이메일', { help: '비워 두면 이메일 버튼이 나오지 않습니다.' }),
        text('discord', 'Discord 아이디', { help: '누르면 아이디가 복사되는 버튼으로 나옵니다. 비워 두면 나오지 않습니다.' }),
        file('resume', '이력서 PDF', { accept: 'pdf', help: '비워 두면 이력서 버튼이 나오지 않습니다.' }),
      ]),
      list('nav', '맨 위 메뉴', [text('label', '이름'), text('href', '주소', { help: '주소를 바꾸면 메뉴가 엉뚱한 곳으로 갑니다. 이름만 바꾸는 것을 권합니다.' })],
        { label: '', href: '/' }, { itemLabel: 'label', fixed: true }),
      group('labels', '공통 이름표', [
        section('버튼과 맺음', [
          text('contact', '오른쪽 위 버튼'), text('closing', '맨 아래 큰 제목', { help: DISPLAY_HELP }),
          text('email', '이메일 버튼'), text('discord', 'Discord 버튼'), text('copied', 'Discord 복사 알림'), text('github', 'GitHub 버튼'), text('resume', '이력서 버튼'), text('repo', '프로젝트 저장소 버튼'),
        ], { open: true }),
        section('프로젝트 페이지의 구역 이름', [
          text('work', '작업 내역'), text('features', '기능'), text('progress', '진행 상황'), text('verify', '검증'), text('aiSplit', 'AI 분담'), text('retro', '회고'),
          text('problem', '기능: 문제'), text('choice', '기능: 선택'), text('result', '기능: 결과와 한계'),
          text('code', '코드 펼침'), text('codeLink', '코드 링크'),
          text('aiDelegated', 'AI 분담: 맡긴 것'), text('aiMine', 'AI 분담: 직접 한 것'), text('aiChecked', 'AI 분담: 검증'),
          text('nextProject', '다음 프로젝트'),
        ]),
        section('프로젝트 요약 칸 이름', [
          text('period', '기간'), text('teamRole', '인원·역할'), text('stack', '엔진·언어'), text('status', '상태'), text('awards', '출품·수상'),
          text('groupGame', '묶음: 게임'), text('groupAi', '묶음: AI'), text('groupResearch', '묶음: 개인 연구'), text('aiProjects', 'AI 페이지의 프로젝트 묶음'),
        ]),
        section('바닥글과 블로그', [
          text('footProjects', '바닥글: 프로젝트'), text('footAi', '바닥글: AI'), text('footBlog', '바닥글: 블로그'), text('footContact', '바닥글: 연락'),
          text('all', '전체 보기'), text('postList', '글 목록'), text('allPosts', '블로그 카테고리 줄의 전체'), text('categories', '카테고리 줄 이름(화면 읽기용)'), text('noPosts', '글이 없을 때'), text('draft', '초안 표시'),
        ]),
      ]),
    ],
  },

  style: {
    label: '글씨 크기·색·여백',
    file: 'src/data/style.json',
    url: null,
    fields: [
      section('글씨 크기', [
        num('displayScale', '큰 제목(리틱체)', 0.6, 1.4, 0.05, { unit: '배' }),
        num('h2Scale', '구역 제목', 0.7, 1.5, 0.05, { unit: '배' }),
        num('cardTitleSize', '카드 제목', 15, 30, 1, { unit: 'px' }),
        num('bodySize', '본문', 13, 20, 1, { unit: 'px' }),
        num('proseSize', '긴 글 본문(소개, 블로그, 검증·회고)', 14, 21, 1, { unit: 'px' }),
      ], { open: true }),
      section('색과 사진', [
        num('heroDim', '배경 사진 어둡게', 0, 0.85, 0.05, { help: '0 이면 사진 그대로. 글자가 안 읽히면 올립니다.' }),
        color('dark1', '짙은 구역 색 1 (강점, 작업 내역)'),
        color('dark2', '맺음 구역의 빛 색'),
      ], { open: true }),
      section('레이아웃·여백·비율', [
        num('maxWidth', '콘텐츠 최대 폭 (좁힐수록 좌우 여백 증가)', 960, 1600, 20, { unit: 'px' }),
        num('pad', '좌우 최소 여백', 16, 120, 2, { unit: 'px' }),
        num('gap', '카드·요소 간격', 12, 56, 2, { unit: 'px' }),
        num('sectionSpace', '구역 아래 여백', 48, 180, 4, { unit: 'px' }),
        select('mediaRatio', '카드 이미지·클립 비율', [
          ['16 / 9', '16:9 (와이드 기본)'],
          ['16 / 10', '16:10'],
          ['4 / 3', '4:3'],
          ['21 / 9', '21:9 (시네마틱)'],
        ]),
        num('radius', '카드 모서리 둥글기', 0, 24, 1, { unit: 'px' }),
      ], { open: true }),
    ],
  },
};

export const PAGE_IDS = ['projects', 'ai', 'blog', 'about'];
const PAGE_LABEL = { projects: '프로젝트 목록 페이지', ai: 'AI 페이지', blog: '블로그 목록 페이지', about: '소개 페이지' };
const PAGE_URL = { projects: '/projects/', ai: '/ai/', blog: '/blog/', about: '/about/' };

export const pageDoc = (id) => ({
  label: PAGE_LABEL[id],
  file: `src/content/pages/${id}.json`,
  url: () => PAGE_URL[id],
  fields: [
    text('title', '제목', { help: `${DISPLAY_HELP} 맨 위 메뉴의 이름은 "사이트 공통"에서 따로 고칩니다.` }),
    area('lede', '제목 아래 설명', { rows: 2, help: '비우면 나오지 않습니다.' }),
    file('cover', '배경 사진', { accept: 'image' }),
    ...(id === 'about' ? [file('portrait', '제목 오른쪽 그림', { accept: 'image', help: '배경이 투명한 PNG 나 WebP 를 넣습니다. 비워 두면 페이지에 그림 자리가 나오지 않습니다.' })] : []),
    ...(id === 'ai' || id === 'about'
      ? [md('body', '본문', { rows: 22, help: 'Markdown. "## 제목" 한 줄이 구역 하나가 되고 떠 있는 메뉴에도 들어갑니다. 표는 | 로 그립니다.' })]
      : []),
    ...(id === 'about' ? [
      text('talkTitle', '질문과 답 구역 제목', { help: '위 본문 아래에 나옵니다. PC 에서는 왼쪽 질문을 고르면 오른쪽에 답이 나오고, 휴대폰에서는 질문 아래에 펼쳐집니다.' }),
      list('talk', '질문과 답', [
        text('title', '질문'),
        md('body', '답', { rows: 8 }),
        select('project', '관련 프로젝트', 'projects', { help: '고르면 답 옆에 그 프로젝트의 색이 붙고 아래에 이동 버튼이 나옵니다.' }),
        select('project2', '관련 프로젝트 2', 'projects', { help: '이동 버튼을 하나 더 넣을 때만 고릅니다.' }),
      ], { title: '', body: '', project: '' }),
      md('more', '질문과 답 아래 본문', { rows: 14, help: '쓰는 법은 위 본문과 같습니다.' }),
    ] : []),
  ],
});

const LANGS = [
  ['cpp', 'C++'], ['csharp', 'C#'], ['hlsl', 'HLSL'], ['glsl', 'GLSL'], ['python', 'Python'],
  ['json', 'JSON'], ['ini', 'INI'], ['plaintext', '그냥 글자'],
];

export const projectDoc = (slug) => ({
  label: slug,
  file: `src/content/projects/${slug}.json`,
  url: (d) => (d.group === 'ai' ? `/ai/${slug}/` : `/projects/${slug}/`),
  fields: [
    section('기본 정보', [
      text('title', '제목', { help: DISPLAY_HELP }),
      area('summary', '한 줄 설명', { rows: 2 }),
      select('group', '묶음', [['game', '게임 프로젝트'], ['ai', 'AI 프로젝트'], ['research', '개인 연구']],
        { help: 'AI 로 두면 주소가 /ai/ 아래로 가고, 프로젝트 목록의 AI 묶음과 AI 페이지에 나옵니다.' }),
      num('order', '순서(작을수록 앞)', 1, 30, 1),
      text('period', '기간'), text('team', '인원'), text('role', '역할'), text('stack', '엔진·언어'),
      text('status', '상태', { help: '네모 칸으로 나옵니다. 「 / 」로 나누면 칸이 따로 생기고, 「개발 중」이나 「진행 중」이 들어간 칸은 색이 채워집니다.' }),
      text('awards', '출품·수상', { help: '비우면 나오지 않습니다.' }),
      text('repo', 'GitHub 저장소 주소', { help: '비우면 버튼이 나오지 않습니다.' }),
      bool('draft', '숨기기(사이트에 올리지 않음)'),
    ], { open: true }),
    section('사진·영상', [
      file('cover', '대표 캡처', { accept: 'image', help: '맨 위 배경과 목록 카드에 같이 쓰입니다. 가로 2560px 이상 권장.' }),
      text('video', 'YouTube 영상', { help: '영상 주소나 ID. 넣으면 화면 틀에 이 영상이 들어갑니다.' }),
      file('clip', '화면 틀에 넣을 클립', { help: 'YouTube 영상이 없을 때 씁니다. mp4 또는 사진.' }),
      file('clipPoster', '클립이 뜨기 전 정지 화면', { accept: 'image' }),
      num('hue', '사진이 없을 때 쓰는 색', 0, 360, 1),
    ]),
    list('work', '작업 내역', [text('title', '제목'), area('desc', '설명'), file('image', '사진·클립')], { title: '', desc: '', image: '' }),
    list('features', '기능', [
      text('title', '기능 이름'),
      md('problem', '문제', { rows: 4 }),
      md('choice', '선택', { rows: 4 }),
      md('result', '결과와 한계', { rows: 4 }),
      file('clip', '클립', { help: 'mp4 5~15초, 5MB 이하 권장, 소리 없음. 사진도 됩니다.' }),
      { type: 'code', key: 'code', label: '코드', rows: 8, help: '30줄 안쪽으로. 저장하면 색이 입혀집니다.' },
      select('codeLang', '코드 언어', LANGS),
      text('link', '이 코드의 GitHub 주소'),
    ], { title: '', problem: '', choice: '', result: '', clip: '', code: '', codeLang: 'cpp', link: '' }),
    section('진행 상황', [md('progress', '진행 상황', { rows: 10, help: '마일스톤과 상태. Markdown, 표는 | 로 그립니다. 비우면 구역이 사라집니다.' })]),
    section('검증', [md('verify', '검증', { rows: 8, help: '수치와 측정 조건. Markdown, 표는 | 로 그립니다. 비우면 구역이 사라집니다.' })]),
    group('aiSplit', 'AI 분담', [md('delegated', 'AI에 맡긴 것', { rows: 4 }), md('mine', '직접 설계·구현·디버깅한 것', { rows: 4 }), md('checked', '검증한 방법', { rows: 4 })]),
    section('회고', [md('retro', '회고', { rows: 8, help: '비우면 구역이 사라집니다.' })]),
  ],
});

export const blankProject = (title, groupId, order) => ({
  title, summary: '', group: groupId, order,
  period: '', team: '', role: '', stack: '', status: '', awards: '',
  repo: '', video: '', cover: '', clip: '', clipPoster: '', hue: Math.floor(Math.random() * 360),
  work: [], features: [], progress: '', verify: '', aiSplit: { delegated: '', mine: '', checked: '' }, retro: '', draft: false,
});

export const blogDoc = (slug) => ({
  label: slug,
  file: `src/content/blog/${slug}.md`,
  url: () => `/blog/${slug}/`,
  fields: [
    section('글 정보', [
      text('title', '제목'),
      text('date', '작성일 (YYYY-MM-DD)', { help: '예: 2026-12-21' }),
      { type: 'tags', key: 'tags', label: '카테고리', help: '눌러서 넣고 뺍니다. 블로그 목록의 카테고리 줄과 /blog/tags/… 페이지, 첫 화면 글 카드의 작은 글씨가 이 값으로 만들어집니다.' },
      area('summary', '요약', { rows: 2 }),
      file('cover', '대표 이미지 (선택)', { accept: 'image', help: '첫 화면과 블로그 목록의 글 카드에 가로 3 : 세로 4로 잘려 나옵니다. 비워 두면 글마다 다른 무작위 그라데이션 무늬가 들어갑니다.' }),
      bool('draft', '비공개(사이트에 나오지 않음)', { help: '체크하면 로컬 미리보기에서만 보이고 배포 사이트에는 올라가지 않습니다.' }),
    ], { open: true }),
    section('본문', [
      md('body', 'Markdown 본문', { rows: 18 }),
    ], { open: true }),
  ],
});

export const blankBlog = (title) => ({
  title,
  date: (() => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })(),
  tags: '',
  summary: '',
  cover: '',
  draft: true,
  body: '## 소제목\n\n여기에 글을 작성하세요.\n',
});

/** style.json 을 CSS 변수로. 같은 식이 src/lib/site.ts 의 styleVars 에도 있다. */
export function styleVars(s) {
  return {
    '--k-display': String(s.displayScale),
    '--k-h2': String(s.h2Scale),
    '--card-title': `${s.cardTitleSize}px`,
    '--body-size': `${s.bodySize}px`,
    '--prose-size': `${s.proseSize}px`,
    '--hero-dim': String(s.heroDim),
    '--dark1': s.dark1,
    '--dark2': s.dark2,
    '--pad-max': `${s.pad}px`,
    '--max-w': `${s.maxWidth ?? 1240}px`,
    '--gap-max': `${s.gap ?? 32}px`,
    '--sec-pb-max': `${s.sectionSpace ?? 120}px`,
    '--media-ratio': s.mediaRatio ?? '16 / 9',
    '--radius': `${s.radius}px`,
  };
}
