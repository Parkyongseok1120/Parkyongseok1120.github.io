// 장 목록. 장 하나는 chapters/<id>.js 파일 하나이고, 순서와 묶음은 여기서 정한다. 파일이 아직 없는 장은 목록에 나오지 않는다.
// 칸의 설명은 ../algo.js 와 src/lab/chapters/index.js 에 있다. 코드는 ../code/<id>.cpp 와 <id>.ue.cpp 이다.
const mods = import.meta.glob(['./*.js', '!./index.js'], { eager: true, import: 'default' });

/** 처음 배우는 사람이 볼 순서. 묶음마다 기초 개념(장)이 먼저 나오고, + 가 붙은 것은 그 개념을 넓힌 예제이다. 예제는 번호와 진도에 세지 않는다. */
const PLAN = [
  ['배열', ['memory', 'bigo', 'grow', '+array']],
  ['넣고 꺼내기', ['list', 'stack', '+undo', '+queue', '+pool']],
  ['찾기', ['linear', '+loot', 'bsearch', 'hash']],
  ['정렬', ['sort', '+ysort', 'recur', 'quick']],
  ['트리', ['tree', '+scene', 'bst', 'heap']],
  ['그래프', ['graph', 'walk', '+reach', '+topo', '+astar']],
  ['상태와 시간', ['binary', '+flags', 'fsm', 'step']],
  ['공간과 충돌', ['circle', '+aabb', '+sight', '+grid', '+quad']],
];
/** 예제와 그 바탕이 되는 장. 양쪽의 더 보기에 서로를 적는다 */
const BASE = {
  array: ['memory'], undo: ['stack'], queue: ['stack'], pool: ['stack', 'memory'], loot: ['linear'], ysort: ['sort'], scene: ['tree'], reach: ['walk'], topo: ['graph', 'stack'], astar: ['walk', 'heap'],
  flags: ['binary'], aabb: ['circle'], sight: ['memory'], grid: ['hash', 'circle'], quad: ['tree', 'circle'], quick: ['recur', 'sort'], heap: ['tree', 'memory'], walk: ['stack', 'graph'], bst: ['bsearch', 'tree'],
};
const ids = PLAN.flatMap(([, list]) => list).filter(id => id[0] !== '+');
export const TOTAL = ids.length;
export const GROUPS = PLAN.map(([name, list]) => [name, list.map(id => mods[`./${id.replace('+', '')}.js`]).filter(Boolean)]).filter(([, list]) => list.length);
export const CH = GROUPS.flatMap(([, list]) => list);
CH.forEach(c => { c.n = ids.indexOf(c.id) + 1; c.no = '예제'; });

/** 먼저 볼 Visual GameMath 장 */
export const MATH = {
  vops: ['GameMath 4장 벡터의 연산', '/visual-gamemath/#vops'],
};
const by = Object.fromEntries(CH.map(c => [c.id, c])), name = c => `${c.n ? `${c.n}장` : '예제'} ${c.short}`;
CH.forEach(c => {
  const from = BASE[c.id] ?? [], to = CH.filter(x => BASE[x.id]?.includes(c.id)); [...from.map(id => by[id]), ...to].forEach(x => { MATH[x.id] ??= [name(x), '#' + x.id]; });
  c.math = [...new Set([...from, ...c.math ?? []])]; if (!c.math.length) delete c.math; if (to.length) c.next = to.map(x => x.id);
});
