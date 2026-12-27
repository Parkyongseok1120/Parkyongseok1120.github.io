// 예제. 스택 두 개로 되돌리기와 다시 하기를 만든다.
import { algo, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const W = 6, H = 5, D = { R: [1, 0, '→', '오른쪽'], L: [-1, 0, '←', '왼쪽'], U: [0, -1, '↑', '위쪽'], D: [0, 1, '↓', '아래쪽'] }, put = c => S => { if (S.ops.length < 80) S.ops += c; };

export default algo({
  id: 'undo',
  short: '되돌리기',
  title: '스택 두 개로 되돌리기',
  lead: '한 일을 스택에 쌓아 두면 마지막 일부터 취소할 수 있습니다. 취소한 일을 다른 스택에 옮겨 두면 다시 할 수도 있습니다.',
  acts: [['←', put('L'), true], ['↑', put('U'), true], ['↓', put('D'), true], ['→', put('R'), true], ['되돌리기', put('Z'), true], ['다시 하기', put('Y'), true], ['비우기', S => { S.ops = ''; }]],
  state: { ops: 'RRD' },
  hint: '화살표로 움직이고 되돌리기를 누릅니다',
  size: [11.6, 6.6],
  run(S, at) {
    let x = 1, y = 1; const done = [], un = [], trail = [[x, y]]; const snap = o => ({ x, y, done: [...done], un: [...un], trail: trail.map(q => [...q]), ...o });
    at('init', '처음 자리입니다. 두 스택이 비어 있습니다.', snap());
    for (const o of S.ops) {
      if (D[o]) {
        const [dx, dy, , t] = D[o], nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) { at('init', '밖으로는 가지 않습니다. 쌓이는 것도 없습니다.', snap()); continue; }
        x = nx; y = ny; done.push(o); trail.push([x, y]); at('do', `${t}으로 움직이고 한 일에 쌓습니다.`, snap({ hot: 'done' }));
        if (un.length) { un.length = 0; at('clear', '새로운 일을 했으므로 취소한 일을 비웁니다.', snap()); }
      } else if (o === 'Z') {
        if (!done.length) { at('noundo', '한 일이 없어서 되돌리지 않습니다.', snap()); continue; }
        const m = done.pop(); x -= D[m][0]; y -= D[m][1]; un.push(m); trail.pop(); at('undo', `맨 위에 있는 ${D[m][3]} 움직임을 꺼내서 거꾸로 움직입니다.`, snap({ hot: 'un' }));
      } else {
        if (!un.length) { at('noredo', '취소한 일이 없습니다.', snap()); continue; }
        const m = un.pop(); x += D[m][0]; y += D[m][1]; done.push(m); trail.push([x, y]); at('redo', `취소한 ${D[m][3]} 움직임을 꺼내서 다시 합니다.`, snap({ hot: 'done' }));
      }
    }
  },
  draw(p, f) {
    for (let i = 0; i < W * H; i++) p.box(.1 + i % W, .8 + Math.floor(i / W), .96, .96, { lw: 1 });
    const c = ([x, y]) => [.58 + x, 1.28 + y]; if (f.trail.length > 1) p.line(f.trail.map(c), { col: 'a', w: 3, a: .6 }); f.trail.forEach(q => p.dot(...c(q), .09, { col: 'a' })); p.dot(...c([f.x, f.y]), .32, { col: 'b', ring: true });
    [['한 일', f.done, 7, 'done', 'a'], ['취소한 일', f.un, 9.4, 'un', 'b']].forEach(([t, L, x, k, col]) => {
      p.text(x + .8, .35, t, { col: 'muted', size: .3 }); const top = Math.max(0, L.length - 6);
      for (let i = 0; i < 6; i++) { const m = L[top + i], last = top + i === L.length - 1; p.cell(x, 5.6 - i * .95, m ? D[m][2] : '', { w: 1.6, h: .9, dash: m ? undefined : [4, 4], on: m && last ? (f.hot === k ? col : 'r') : '', size: .44 }); }
    });
  },
  calc: (S, f) => `<div class="big">(${f.x}, ${f.y})</div>${row('한 일', `${f.done.length}개`)}${row('취소한 일', `${f.un.length}개`)}${row('다음에 되돌릴 일', f.done.length ? D[f.done.at(-1)][2] : '없음')}`,
  story: [
    { h: '한 일 쌓기', t: '앞 장의 스택을 씁니다. 움직일 때마다 무엇을 했는지 맨 위에 올립니다. 화면 전체를 저장하지 않고 달라진 것만 적습니다.', to: { ops: '', go: 0 }, then: { ops: 'RRD', go: 'end' }, ms: 2000 },
    { h: '맨 위부터 되돌리기', t: '맨 위에 있는 일을 꺼내서 거꾸로 합니다. 마지막에 한 일부터 차례로 취소됩니다.', to: { ops: 'RRD', go: 'end' }, then: { ops: 'RRDZZ', go: 'end' }, ms: 1800 },
    { h: '다시 하기', t: '취소한 일은 버리지 않고 두 번째 스택에 올려 둡니다. 다시 하기는 그 맨 위를 꺼내서 한 번 더 합니다.', to: { ops: 'RRDZZ', go: 'end' }, then: { ops: 'RRDZZY', go: 'end' }, ms: 1400 },
    { h: '새로 움직이면', t: '되돌린 다음 다른 일을 하면 취소한 일은 비웁니다. 자리가 달라져서 이어서 할 수 없습니다.', to: { ops: 'RRDZZ', go: 'end' }, then: { ops: 'RRDZZDD', go: 'end' }, ms: 2200 },
  ],
  why: [
    ['되돌리는 방법을 같이 적기', '움직임은 거꾸로 더하면 되지만 지운 물건은 무엇이었는지 적어 두어야 되살립니다. 일마다 하는 방법과 되돌리는 방법을 짝으로 만듭니다.'],
    ['쌓는 개수 정하기', '끝없이 쌓으면 메모리가 늘어납니다. 100개처럼 정해 두고 가장 오래된 것부터 버립니다.'],
  ],
  uses: [['맵 편집기', '놓은 블록을 하나씩 취소합니다.'], ['턴제 전투', '확정하기 전에 움직임을 물립니다.'], ['퍼즐', '잘못 민 상자를 되돌립니다.']],
  mistakes: ['새로 움직였을 때 취소한 일을 비우지 않습니다. 다시 하기를 누르면 엉뚱한 자리로 갑니다.', '되돌리는 일도 한 일로 쌓습니다. 되돌리기를 눌러도 앞뒤로만 오갑니다.', '하지 못한 움직임도 쌓습니다. 되돌리면 벽 속으로 들어갑니다.'],
  missions: [
    { t: '되돌리기만 써서 처음 자리로 돌아오기', c: (S, f) => f.at === 'undo' && !f.done.length && f.un.length >= 3 },
    { t: '다시 하기를 두 번 이어서 하기', c: (S, f, all) => f.at === 'redo' && all[all.indexOf(f) - 1]?.at === 'redo' },
    { t: '취소한 일을 새 움직임으로 비우기', c: (S, f) => f.at === 'clear' },
  ],
  quiz: [
    () => ({ q: 'A, B, C를 차례로 하고 되돌리기를 한 번 눌렀습니다. 취소되는 일은?', o: ['C', 'A', 'B', '셋 모두'], a: 0, why: '스택의 맨 위는 마지막에 한 일입니다.' }),
    () => ({ q: '되돌린 다음 새로운 일을 하면 비워야 하는 것은?', o: ['취소한 일의 스택', '한 일의 스택', '두 스택 모두', '아무것도 없다'], a: 0, why: '자리가 달라져서 취소한 일을 이어서 할 수 없습니다.' }),
    () => ({ q: '블록을 지운 일을 되돌리려면 적어 두어야 하는 것은?', o: ['지운 블록의 종류와 자리', '지운 시각만', '맵 전체의 그림', '남은 블록의 개수'], a: 0, why: '무엇이 어디에 있었는지 알아야 다시 놓습니다.' }),
    () => { const a = rnd(5, 12), b = rnd(2, 4), c = rnd(1, b - 1); return { q: `${a}번 움직이고, 되돌리기를 ${b}번, 다시 하기를 ${c}번 눌렀습니다. 한 일의 스택에는 몇 개가 있을까요?`, n: a - b + c, tol: .01, why: `${a} - ${b} + ${c} = ${a - b + c}입니다.` }; },
    () => { const a = rnd(5, 12), b = rnd(2, 4), c = rnd(1, 5); return { q: `${a}번 움직이고 되돌리기를 ${b}번 누른 다음 새로 ${c}번 움직였습니다. 다시 할 수 있는 일은 몇 개일까요?`, n: 0, tol: .01, why: '새로 움직이는 순간 취소한 일을 비웁니다.' }; },
  ],
});
