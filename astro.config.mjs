// @ts-check
import { defineConfig } from 'astro/config';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

/** 리틱체 제목 그림을 다시 만든다. 글꼴이나 Python 이 없는 곳에서는 조용히 넘어간다. */
function regenTitles() {
  for (const py of ['python', 'python3']) {
    const run = (f) => spawnSync(py, [f], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    if (run('scripts/make_display_titles.py').error) continue;
    run('scripts/make_lab_titles.py'); // Visual GameMath 와 Visual Shader 의 장 제목
    return;
  }
}

// 관리자 화면이 로컬에서 고칠 수 있는 곳. 이 밖의 경로는 읽지도 쓰지도 못한다.
const WRITABLE = [
  { dir: 'src/data/', ext: ['.json'] },
  { dir: 'src/content/pages/', ext: ['.json'] },
  { dir: 'src/content/projects/', ext: ['.json'] },
  { dir: 'src/content/blog/', ext: ['.md'] },
  { dir: 'public/shots/', ext: ['.webp', '.png', '.jpg', '.jpeg', '.avif', '.mp4', '.webm', '.pdf'] },
];
function allowed(rel) {
  const p = path.posix.normalize(String(rel || '').replaceAll('\\', '/'));
  if (p.startsWith('/') || p.includes('..') || p.endsWith('.generated.json')) return null;
  const rule = WRITABLE.find((w) => p.startsWith(w.dir) && w.ext.includes(path.posix.extname(p).toLowerCase()));
  return rule ? p : null;
}

/**
 * 개발 서버(npm run dev)에서만 켜지는 관리자 화면용 통로.
 * 관리자 화면(/admin/)이 이 통로를 발견하면 GitHub 로그인 없이 이 폴더의 파일을 바로 고친다.
 * 배포된 사이트에는 없다. 다른 사이트가 몰래 부르지 못하게 X-Admin 머리말을 요구한다.
 */
function localAdmin() {
  return {
    name: 'local-admin',
    hooks: {
      'astro:config:setup': () => regenTitles(),
      'astro:server:setup': ({ server }) => {
        let timer;
        server.watcher.on('change', (f) => {
          const rel = path.relative(ROOT, f).replaceAll('\\', '/');
          if (/^src\/(data|content|(lab|shader)\/chapters)\//.test(rel) && !rel.endsWith('.generated.json')) {
            clearTimeout(timer);
            timer = setTimeout(regenTitles, 150);
          }
        });

        // 개발 서버는 public 폴더의 /admin/ 을 index.html 로 이어 주지 않는다(GitHub Pages 는 이어 준다). 여기서 맞춘다.
        server.middlewares.use((req, res, next) => {
          const [p, q = ''] = (req.url ?? '').split('?');
          if (p === '/admin' || p === '/admin/posts') {
            res.statusCode = 302;
            res.setHeader('Location', `${p}/${q ? `?${q}` : ''}`);
            return res.end();
          }
          if (p === '/admin/' || p === '/admin/posts/') req.url = `${p}index.html${q ? `?${q}` : ''}`;
          next();
        });

        server.middlewares.use('/__admin', (req, res) => {
          const send = (code, body) => {
            res.statusCode = code;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify(body));
          };
          const from = req.headers['sec-fetch-site'];
          if (req.headers['x-admin'] !== '1' || (from && from !== 'same-origin')) return send(403, { error: 'forbidden' });
          const url = new URL(req.url ?? '/', 'http://localhost');
          const rel = url.searchParams.get('path') ?? '';

          if (url.pathname === '/ping') return send(200, { ok: true });

          if (url.pathname === '/titles' && req.method === 'POST') {
            regenTitles();
            return send(200, { ok: true });
          }

          if (url.pathname === '/list') {
            const dir = WRITABLE.find((w) => w.dir === rel);
            if (!dir) return send(400, { error: 'bad dir' });
            const abs = path.join(ROOT, rel);
            const names = fs.existsSync(abs) ? fs.readdirSync(abs).filter((n) => dir.ext.includes(path.extname(n).toLowerCase())) : [];
            return send(200, { files: names });
          }

          if (url.pathname === '/file') {
            const p = allowed(rel);
            if (!p) return send(400, { error: 'bad path' });
            const abs = path.join(ROOT, p);
            if (req.method === 'GET') {
              if (!fs.existsSync(abs)) return send(404, { error: 'not found' });
              return send(200, { text: fs.readFileSync(abs, 'utf-8') });
            }
            if (req.method === 'DELETE') {
              if (fs.existsSync(abs)) fs.unlinkSync(abs);
              return send(200, { ok: true });
            }
            if (req.method === 'PUT') {
              const chunks = [];
              req.on('data', (c) => chunks.push(c));
              req.on('end', () => {
                try {
                  const { text, base64 } = JSON.parse(Buffer.concat(chunks).toString('utf-8'));
                  fs.mkdirSync(path.dirname(abs), { recursive: true });
                  fs.writeFileSync(abs, base64 != null ? Buffer.from(base64, 'base64') : text);
                  send(200, { ok: true });
                } catch (e) {
                  send(400, { error: String(e) });
                }
              });
              return;
            }
          }
          send(404, { error: 'not found' });
        });
      },
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://parkyongseok1120.github.io',
  integrations: [localAdmin()],
  devToolbar: { enabled: false }, // 관리자 화면의 미리보기를 가리지 않게
});
