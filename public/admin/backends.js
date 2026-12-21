// 저장하는 곳 두 가지.
//  - local : npm run dev 로 띄운 이 PC 의 파일(astro.config.mjs 의 /__admin 통로). 로그인이 없다.
//  - github: 배포된 사이트에서 쓴다. GitHub 토큰으로 저장소에 커밋하고, 커밋이 올라가면 Actions 가 사이트를 다시 만든다.
// 두 쪽 모두 같은 모양이다: read(path) → 글자 또는 null, list(dir) → 파일 이름들, commit(files, message).
//   files: [{ path, text }] 또는 [{ path, blob }]

const blobToBase64 = (blob) => new Promise((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1] ?? '');
  r.onerror = () => fail(r.error);
  r.readAsDataURL(blob);
});

// ── 이 PC ───────────────────────────────────────────
const LOCAL_HEAD = { 'X-Admin': '1' };

export async function detectLocal() {
  try {
    const r = await fetch('/__admin/ping', { headers: LOCAL_HEAD });
    return r.ok && (await r.json()).ok === true;
  } catch {
    return false;
  }
}

export function makeLocal() {
  const q = (p) => `?path=${encodeURIComponent(p)}`;
  return {
    kind: 'local',
    label: '이 PC의 파일',
    async read(path) {
      const r = await fetch(`/__admin/file${q(path)}`, { headers: LOCAL_HEAD, cache: 'no-store' });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`${path} 을 읽지 못했습니다 (${r.status})`);
      return (await r.json()).text;
    },
    async list(dir) {
      const r = await fetch(`/__admin/list${q(dir)}`, { headers: LOCAL_HEAD, cache: 'no-store' });
      if (!r.ok) throw new Error(`${dir} 목록을 읽지 못했습니다 (${r.status})`);
      return (await r.json()).files;
    },
    async commit(files) {
      for (const f of files) {
        if (f.delete) {
          const r = await fetch(`/__admin/file${q(f.path)}`, { method: 'DELETE', headers: LOCAL_HEAD });
          if (!r.ok) throw new Error(`${f.path} 을 지우지 못했습니다 (${r.status})`);
          continue;
        }
        const body = f.blob ? { base64: await blobToBase64(f.blob) } : { text: f.text };
        const r = await fetch(`/__admin/file${q(f.path)}`, {
          method: 'PUT', headers: { ...LOCAL_HEAD, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        });
        if (!r.ok) throw new Error(`${f.path} 을 쓰지 못했습니다 (${r.status})`);
      }
      // 리틱체 제목 그림을 다시 만든다(이 PC 의 Python 스크립트).
      await fetch('/__admin/titles', { method: 'POST', headers: LOCAL_HEAD }).catch(() => {});
      return {};
    },
  };
}

// ── GitHub ──────────────────────────────────────────
const decodeBase64Utf8 = (b64) =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

export function makeGitHub({ repo, branch, token }) {
  async function api(path, opt = {}) {
    const r = await fetch(`https://api.github.com/repos/${repo}${path}`, {
      method: opt.method ?? 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        ...(opt.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: opt.body ? JSON.stringify(opt.body) : undefined,
    });
    if (r.status === 404 && opt.allow404) return null;
    if (!r.ok) {
      let detail = '';
      try { detail = (await r.json()).message ?? ''; } catch { /* 본문이 없을 수 있다 */ }
      const hint = {
        401: '토큰이 틀렸거나 만료됐습니다.',
        403: '이 토큰에 권한이 없습니다. 토큰의 Repository permissions 에서 Contents 를 Read and write 로 주세요.',
        404: '저장소나 브랜치를 찾지 못했습니다. 저장소 이름과, 토큰이 이 저장소를 볼 수 있는지 확인하세요.',
        409: '저장소가 비어 있거나 그사이 다른 변경이 올라왔습니다.',
        422: '그사이 다른 변경이 올라왔습니다. 새로 고친 뒤 다시 하세요.',
      }[r.status] ?? '';
      throw new Error(`GitHub ${r.status}: ${hint} ${detail}`.trim());
    }
    return r.status === 204 ? null : r.json();
  }
  const enc = (p) => p.split('/').map(encodeURIComponent).join('/');

  return {
    kind: 'github',
    label: `GitHub ${repo} (${branch})`,
    repo,
    branch,
    async check() {
      const info = await api('');
      if (info.permissions && info.permissions.push === false) {
        throw new Error('이 계정은 이 저장소에 쓸 수 없습니다.');
      }
      await api(`/branches/${encodeURIComponent(branch)}`);
    },
    async read(path) {
      const j = await api(`/contents/${enc(path)}?ref=${encodeURIComponent(branch)}`, { allow404: true });
      return j && typeof j.content === 'string' ? decodeBase64Utf8(j.content) : null;
    },
    async list(dir) {
      const j = await api(`/contents/${enc(dir.replace(/\/$/, ''))}?ref=${encodeURIComponent(branch)}`, { allow404: true });
      return Array.isArray(j) ? j.filter((x) => x.type === 'file').map((x) => x.name) : [];
    },
    /** 파일 여러 개를 커밋 하나로 올린다(커밋 하나 = 사이트 다시 만들기 한 번). */
    async commit(files, message) {
      const ref = await api(`/git/ref/heads/${enc(branch)}`);
      const parent = ref.object.sha;
      const base = (await api(`/git/commits/${parent}`)).tree.sha;
      const tree = [];
      for (const f of files) {
        if (f.delete) {
          tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null });
          continue;
        }
        const blob = await api('/git/blobs', {
          method: 'POST',
          body: f.blob ? { content: await blobToBase64(f.blob), encoding: 'base64' } : { content: f.text, encoding: 'utf-8' },
        });
        tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
      const newTree = await api('/git/trees', { method: 'POST', body: { base_tree: base, tree } });
      const commit = await api('/git/commits', { method: 'POST', body: { message, tree: newTree.sha, parents: [parent] } });
      await api(`/git/refs/heads/${enc(branch)}`, { method: 'PATCH', body: { sha: commit.sha } });
      return { sha: commit.sha, url: `https://github.com/${repo}/commit/${commit.sha}`, actions: `https://github.com/${repo}/actions` };
    },
  };
}
