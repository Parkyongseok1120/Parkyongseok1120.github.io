// 패스키로 GitHub 토큰을 잠가 이 브라우저에 저장한다.
//
// 이 사이트에는 서버가 없어서 패스키만으로 GitHub 에 쓸 수는 없다. GitHub 에 쓰려면 토큰이 있어야 한다.
// 그래서 토큰은 기기마다 처음 한 번 넣고, 패스키가 내주는 비밀값(WebAuthn 의 PRF 확장)으로 암호화해 둔다.
// 다음부터는 지문·얼굴·PIN 으로 패스키를 확인하면 그 비밀값이 다시 나와 토큰이 풀린다.
//  - 저장되는 것: 암호화된 토큰, 패스키 번호, 소금값. 패스키 없이는 풀 수 없다.
//  - 패스키가 PRF 를 지원하지 않으면 잠글 수 없다(lock 이 오류를 던진다).
//  - 로그인한 동안에는 토큰이 이 탭의 메모리에만 있다. 새로 고치면 패스키를 다시 확인한다.

const KEY = 'portfolio-admin-passkey';
const INFO = new TextEncoder().encode('portfolio-admin token v1');

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));

export const passkeySupported = () =>
  typeof PublicKeyCredential !== 'undefined' && !!navigator.credentials && isSecureContext && !!crypto.subtle;

export function savedPasskey() {
  try {
    const rec = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return rec?.v === 1 && rec.id && rec.ct ? rec : null;
  } catch {
    return null;
  }
}

export const forgetPasskey = () => localStorage.removeItem(KEY);

async function aesKey(secret, salt) {
  const base = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: INFO },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

// 패스키를 확인하고 비밀값을 받는다.
async function secretFrom(id, salt) {
  const got = await navigator.credentials.get({
    publicKey: {
      challenge: rand(32),
      rpId: location.hostname,
      allowCredentials: [{ type: 'public-key', id }],
      userVerification: 'required',
      extensions: { prf: { eval: { first: salt } } },
    },
  });
  const out = got?.getClientExtensionResults?.().prf?.results?.first;
  if (!out) throw new Error('이 패스키는 잠금에 쓸 비밀값을 내주지 않습니다(PRF 미지원).');
  return new Uint8Array(out);
}

// 패스키를 새로 만들고 cred({ repo, branch, token })를 잠가 저장한다.
export async function lockWithPasskey(cred) {
  if (!passkeySupported()) throw new Error('이 브라우저는 패스키를 지원하지 않습니다.');
  const salt = rand(32);
  const made = await navigator.credentials.create({
    publicKey: {
      challenge: rand(32),
      rp: { id: location.hostname, name: '포트폴리오 관리자 화면' },
      user: { id: rand(16), name: cred.repo, displayName: `관리자 (${cred.repo})` },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
      extensions: { prf: { eval: { first: salt } } },
    },
  });
  if (!made) throw new Error('패스키를 만들지 못했습니다.');
  const ext = made.getClientExtensionResults?.().prf;
  if (ext && ext.enabled === false) throw new Error('이 기기의 패스키는 잠금에 쓸 비밀값을 내주지 않습니다(PRF 미지원).');
  const id = new Uint8Array(made.rawId);
  // 만들 때 비밀값을 같이 주는 기기도 있고, 한 번 더 확인해야 주는 기기도 있다.
  const secret = ext?.results?.first ? new Uint8Array(ext.results.first) : await secretFrom(id, salt);
  const iv = rand(12);
  const key = await aesKey(secret, salt);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(cred)));
  localStorage.setItem(KEY, JSON.stringify({
    v: 1, id: b64(id), salt: b64(salt), iv: b64(iv), ct: b64(ct), repo: cred.repo, branch: cred.branch,
  }));
}

// 저장해 둔 토큰을 패스키로 푼다. → { repo, branch, token }
export async function unlockWithPasskey() {
  const rec = savedPasskey();
  if (!rec) throw new Error('이 브라우저에 저장된 패스키 로그인이 없습니다.');
  const salt = unb64(rec.salt);
  const secret = await secretFrom(unb64(rec.id), salt);
  const key = await aesKey(secret, salt);
  let plain;
  try {
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(rec.iv) }, key, unb64(rec.ct));
  } catch {
    throw new Error('저장된 토큰을 풀지 못했습니다. 패스키가 바뀌었을 수 있습니다. 토큰으로 다시 로그인하세요.');
  }
  return JSON.parse(new TextDecoder().decode(plain));
}

// 패스키 창을 닫았을 때 등 브라우저 오류를 읽을 수 있는 말로 바꾼다.
export function passkeyError(err) {
  if (err?.name === 'NotAllowedError') return '패스키 확인을 취소했거나 시간이 지났습니다.';
  if (err?.name === 'SecurityError') return '이 주소에서는 패스키를 쓸 수 없습니다.';
  if (err?.name === 'InvalidStateError') return '이미 등록된 패스키입니다.';
  return err?.message ?? String(err);
}
