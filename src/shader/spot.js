// 누른 픽셀. 그림에서 고른 자리의 위치와 노멀을 월드 기준으로 돌려준다. 브라우저 없이도 쓸 수 있게 example.js 에서 떼어 두었다.
import { D2R } from '../lab/engine.js';
import { norm } from '../lab/math3.js';
import { world, normalMatrix, dir, point } from './mesh.js';

/** 빛으로 가는 방향. around 는 옆으로 도는 각도, up 은 높이이다. */
export const light = (around, up) => norm([Math.cos(around * D2R) * Math.cos(up * D2R), Math.sin(around * D2R) * Math.cos(up * D2R), Math.sin(up * D2R)]);
/** 지금 고른 자리. 아직 누르지 않았거나 모양을 바꿨으면 spots 에 적은 자리를 쓴다. */
export function spotOf(S, spots) {
  const s = S.spot?.shape === S.shape ? S.spot : spots[S.shape], W = world(S.yaw, S.sx, S.tilt, S.my);
  return { pos: point(W, s.pos), nor: norm(dir(normalMatrix(W), s.nor)) };
}
/** 매듭처럼 자리를 바로 적기 어려운 모양에서, d 쪽으로 가장 튀어나온 꼭짓점을 고른다. */
export function tipOf(m, d) {
  let best = 0, top = -Infinity;
  for (let i = 0; i < m.pos.length; i += 3) { const h = m.pos[i] * d[0] + m.pos[i + 1] * d[1] + m.pos[i + 2] * d[2]; if (h > top) { top = h; best = i; } }
  return { pos: m.pos.slice(best, best + 3), nor: m.nor.slice(best, best + 3) };
}
