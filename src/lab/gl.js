// WebGL2 그리기. 페이지에서 WebGL 연결을 하나만 만들어 모든 그림이 돌려 쓴다.
// 화면에 없는 캔버스에 그린 다음, 부른 쪽이 그 결과를 자기 2D 캔버스에 옮긴다. 그래서 화살표와 글자는 2D로 겹쳐 그릴 수 있다.
// 스스로 반복해서 그리지 않는다. 값이 바뀔 때 부르는 쪽이 draw 를 부른다.
let gl = null, tried = false;
const live = new Set(); // 지금 쓰고 있는 Scene. 연결이 끊겼다가 돌아오면 다시 만든다

function context() {
  if (tried) return gl;
  tried = true;
  const el = document.createElement('canvas');
  gl = el.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  el.addEventListener('webglcontextlost', e => { e.preventDefault(); live.forEach(s => s.onlost?.()); });
  el.addEventListener('webglcontextrestored', () => live.forEach(s => { s.build(); s.onback?.(); }));
  return gl;
}

/** 드라이버의 오류 글에서 줄 번호와 이유를 꺼낸다. 형식은 "ERROR: 0:12: 'foo' : undeclared identifier" 이다. */
export function readError(log) {
  const m = /ERROR:\s*\d+:(\d+):/.exec(log ?? '');
  const why = /undeclared identifier/.test(log) ? '선언하지 않은 이름을 썼습니다.'
    : /syntax error/.test(log) ? '문법이 맞지 않습니다. 세미콜론이나 괄호가 빠졌는지 확인합니다.'
      : /cannot convert|no matching|wrong operand/.test(log) ? '형식이 서로 맞지 않습니다.' : '셰이더를 컴파일하지 못했습니다.';
  return { line: m ? +m[1] : 0, why, log: (log ?? '').replace(/\0/g, '').trim() };
}

export class Scene {
  /** vs, fs 는 GLSL 글, meshes 는 { 이름: { pos, nor, uv, tan, idx } } 이다. uv 와 tan 은 없어도 된다. images 는 { 셰이더의 이름: 캔버스 } 텍스처이다. */
  constructor(vs, fs, meshes, images = {}) {
    Object.assign(this, { vs, fs, meshes, images, error: null });
    if (context()) { live.add(this); this.build(); }
  }
  /** WebGL2 를 쓸 수 있는 브라우저인지 */
  get can() { return !!gl; }
  get ok() { return !!gl && !gl.isContextLost(); }

  build() {
    this.prog = null; this.vaos = {}; this.bufs = []; this.texs = [];
    if (!this.ok) return;
    this.use(this.vs, this.fs);
    for (const [k, m] of Object.entries(this.meshes)) {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      [m.pos, m.nor, m.uv, m.tan].forEach((data, i) => {
        if (!data) return; const n = i === 2 ? 2 : 3;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.keep(gl.createBuffer())); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0);
      });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.keep(gl.createBuffer())); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.idx), gl.STATIC_DRAW);
      this.vaos[k] = [vao, m.idx.length];
    }
    gl.bindVertexArray(null);
    for (const [k, el] of Object.entries(this.images)) { // 그림의 첫 줄이 v = 0 이라서 언리얼처럼 위가 0 이다. 1을 넘으면 반복한다
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      this.texs.push([k, t]);
    }
  }
  keep(b) { this.bufs.push(b); return b; }

  /** 셰이더를 바꾼다. 컴파일하지 못하면 앞에서 성공한 것을 그대로 쓰고 오류를 남긴다. */
  use(vs, fs) {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, src]) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s;
    });
    gl.linkProgram(p);
    const bad = !gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost();
    this.error = bad ? readError(sh.map(s => gl.getShaderInfoLog(s)).find(Boolean) || gl.getProgramInfoLog(p)) : null;
    sh.forEach(s => gl.deleteShader(s));
    if (bad) { gl.deleteProgram(p); return this.error; }
    if (this.prog) gl.deleteProgram(this.prog);
    this.prog = p; this.loc = {}; return null;
  }

  /**
   * w x h 크기로 그리고 그 캔버스를 돌려준다. u 는 유니폼이고 값의 개수로 형식을 정한다(1, 3, 4, 16).
   * over 가 참이면 지우지 않고 앞의 그림 위에 겹친다. cull 은 그리지 않을 면으로 'front' 나 'back' 이다.
   * blend 가 있으면 앞의 그림과 불투명도에 맞춰 섞는다. 'write' 는 깊이도 적고 'read' 는 견주기만 한다.
   */
  draw(w, h, mesh, u, { over = false, cull = '', blend = '' } = {}) {
    if (!this.ok || !this.prog) return null;
    const d = Math.min(2, devicePixelRatio || 1), W = Math.max(1, Math.round(w * d)), H = Math.max(1, Math.round(h * d)), el = gl.canvas;
    if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); if (!over) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // 왼손 좌표계를 맞추느라 y 를 뒤집어서, 바깥에서 볼 때 시계 방향으로 도는 삼각형이 앞면이 된다
    if (cull) { gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.cullFace(cull === 'front' ? gl.FRONT : gl.BACK); } else gl.disable(gl.CULL_FACE);
    if (blend) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
    gl.depthMask(blend !== 'read');
    gl.useProgram(this.prog);
    for (const [k, v] of Object.entries(u)) {
      const l = this.loc[k] ??= gl.getUniformLocation(this.prog, k);
      if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 16) gl.uniformMatrix4fv(l, false, v); else gl[`uniform${v.length}fv`](l, v);
    }
    this.texs.forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(this.loc[k] ??= gl.getUniformLocation(this.prog, k), i); });
    const [vao, n] = this.vaos[mesh];
    gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
    return el;
  }

  /** 방금 그린 그림에서 (u, v) 자리의 색을 0~255 로 읽는다. 왼쪽 위가 (0, 0), 오른쪽 아래가 (1, 1) 이다. draw 바로 뒤에 불러야 한다. */
  read(u, v) {
    if (!this.ok) return null;
    const { width, height } = gl.canvas, b = new Uint8Array(4); gl.readPixels(Math.floor(u * width), height - 1 - Math.floor(v * height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return [...b];
  }

  /** 연결이 돌아오지 않을 때 새 연결로 다시 만든다. */
  revive() { tried = false; if (context()) live.forEach(s => { s.build(); s.onback?.(); }); }

  /** 장을 나갈 때 부른다. 버퍼와 프로그램을 지우고 연결은 남긴다. */
  dispose() {
    if (!live.delete(this) || !this.ok) return;
    for (const [vao] of Object.values(this.vaos)) gl.deleteVertexArray(vao);
    this.bufs.forEach(b => gl.deleteBuffer(b)); this.texs.forEach(([, t]) => gl.deleteTexture(t));
    if (this.prog) gl.deleteProgram(this.prog);
    this.prog = null; this.vaos = {}; this.bufs = []; this.texs = [];
  }
}

/**
 * 그림을 그리지 못하는 경우를 root 안에 알린다. 그릴 수 있으면 참을 돌려준다.
 * still 은 WebGL2 를 쓸 수 없을 때 대신 보여 줄 사진, redraw 는 연결이 돌아왔을 때 부를 함수이다.
 */
export function watch(scene, root, still, redraw) {
  if (!scene.can) {
    root.innerHTML = `<div class="still"><img src="${still}" alt=""><p>이 브라우저에서는 움직이는 그림을 볼 수 없습니다. 설명과 코드는 그대로 볼 수 있습니다.</p></div>`;
    return false;
  }
  const say = html => { root.querySelector('.glmsg')?.remove(); if (html) root.insertAdjacentHTML('beforeend', `<div class="glmsg" role="status">${html}</div>`); };
  const check = () => { const e = scene.error; say(e ? `<p><b>${e.line ? `${e.line}번째 줄: ` : ''}${e.why}</b></p><pre></pre>` : ''); if (e) root.querySelector('.glmsg pre').textContent = e.log; };
  scene.onlost = () => { say('<p>그래픽 연결이 끊겨 다시 연결하고 있습니다.</p><button type="button" class="btn">다시 그리기</button>'); root.querySelector('.glmsg button').addEventListener('click', () => scene.revive()); };
  scene.onback = () => { check(); redraw(); };
  check(); return true;
}

/** Orbit 카메라의 View 와 Proj. 열을 먼저 적는 16칸이다. 왼손 좌표계(lh)면 Orbit 이 y 를 뒤집어 그리는 것과 똑같이 맞춘다. */
export function camera(O, near = .1, far = 60) {
  const { pos, right, up, fwd } = O.cam, rows = [right, up, fwd], flip = O.lh ? [1, -1, 1] : [1, 1, 1];
  return {
    View: [...[0, 1, 2].flatMap(c => [...rows.map(r => r[c] * flip[c]), 0]), ...rows.map(r => -(r[0] * pos[0] + r[1] * pos[1] + r[2] * pos[2])), 1],
    Proj: [2 * O.f / O.w, 0, 0, 0, 0, 2 * O.f / O.h, 0, 0, 0, 0, (far + near) / (far - near), 1, 0, 0, -2 * far * near / (far - near), 0],
  };
}
