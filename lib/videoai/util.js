// AI 영상 어댑터 공통 도구 (서버 전용)
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/** "a.b.0.c" 같은 경로로 값 꺼내기 */
export function getPath(obj, path) {
  if (!path) return undefined;
  return String(path).split('.').reduce((o, k) => (o == null ? undefined : o[/^\d+$/.test(k) ? Number(k) : k]), obj);
}

/** 응답 어디에 있든 영상 주소(.mp4 / video URL)를 찾아냅니다 */
export function findVideoUrl(obj, depth = 0) {
  if (!obj || depth > 8) return null;
  if (typeof obj === 'string') return /^https:\/\/\S+/.test(obj) && /(\.mp4|\.mov|\.webm|video)/i.test(obj) ? obj : null;
  if (Array.isArray(obj)) { for (const v of obj) { const r = findVideoUrl(v, depth + 1); if (r) return r; } return null; }
  if (typeof obj === 'object') {
    for (const k of ['video', 'videos', 'url', 'uri', 'output', 'outputs', 'result', 'data']) if (k in obj) { const r = findVideoUrl(obj[k], depth + 1); if (r) return r; }
    for (const v of Object.values(obj)) { const r = findVideoUrl(v, depth + 1); if (r) return r; }
  }
  return null;
}

export const splitDataUrl = (d) => { const m = /^data:([^;]+);base64,(.+)$/.exec(d || ''); return m ? { mime: m[1], b64: m[2] } : null; };

export async function jfetch(url, opts = {}, label = 'AI') {
  const r = await fetch(url, opts);
  const text = await r.text();
  let j; try { j = text ? JSON.parse(text) : {}; } catch { j = { raw: text.slice(0, 500) }; }
  if (!r.ok) {
    const msg = j?.error?.message || j?.error || j?.detail?.[0]?.msg || j?.detail || j?.message || j?.failure || j?.raw || r.statusText;
    const e = new Error(`${label} 오류 (${r.status}): ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`.slice(0, 400));
    e.status = r.status; throw e;
  }
  return j;
}

/** 영상 길이를 모델이 허용하는 값으로 맞추기 */
export const nearest = (v, list) => list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
