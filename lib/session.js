import crypto from 'node:crypto';

// 인스타그램 토큰을 httpOnly 쿠키에 암호화해 보관합니다 (서버 DB 불필요)
const key = () => crypto.createHash('sha256').update(process.env.SESSION_SECRET || 'dev-only-secret-change-me').digest();

export function seal(obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url');
}

export function unseal(str) {
  try {
    const b = Buffer.from(str, 'base64url');
    const d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
  } catch { return null; }
}

export const IG_COOKIE = 'svs_ig';
export const cookieOpts = { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 55 };

export async function getIg(cookieStore) {
  const v = cookieStore.get(IG_COOKIE)?.value;
  const s = v ? unseal(v) : null;
  if (!s || (s.exp && Date.now() > s.exp)) return null;
  return s;
}

export function appUrl(req) {
  return (process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin).replace(/\/$/, '');
}

export const GRAPH = () => `https://graph.instagram.com/${process.env.INSTAGRAM_GRAPH_VERSION || 'v25.0'}`;
