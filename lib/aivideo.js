'use client';
// 화면 쪽 AI 영상 도우미: 장면별로 AI 영상(클립)을 만들고, 다 되면 <video>로 불러옵니다.
// 서버의 /api/video-ai/* 가 어떤 AI(Runway·fal·Gemini·사용자 정의)든 같은 모양으로 답해 줍니다.

const code = () => { try { return localStorage.getItem('videoAiCode') || ''; } catch { return ''; } };
const post = async (url, body, signal) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-access-code': code() }, body: JSON.stringify(body), signal });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || `AI 영상 오류 (${r.status})`), { status: r.status });
  return j;
};
const wait = (ms, signal) => new Promise((res, rej) => { const t = setTimeout(res, ms); signal?.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('취소', 'AbortError')); }); });

/** 그림(Image)·Blob → 첫 장면용 JPEG data URI (세로 720×1280로 맞춤, 5MB 이하) */
export async function toFirstFrame(src, aspect = '9:16') {
  const img = src instanceof Blob ? await createImageBitmap(src) : src;
  const [w, h] = aspect === '16:9' ? [1280, 720] : aspect === '1:1' ? [960, 960] : [720, 1280];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, s = Math.max(w / iw, h / ih);
  c.getContext('2d').drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s);
  return c.toDataURL('image/jpeg', 0.88);
}

/** 클립 하나 만들기 (시작 → 6초마다 확인 → 완료 주소) */
export async function makeClip({ provider, prompt, image, seconds, aspect = '9:16', signal, onProgress }) {
  const s = await post('/api/video-ai/start', { provider, prompt, image, seconds, aspect }, signal);
  if (s.state === 'done') return s.url;
  const t0 = Date.now();
  let fails = 0;
  while (Date.now() - t0 < 15 * 60_000) {
    await wait(6000, signal);
    try {
      const st = await post('/api/video-ai/status', { token: s.token }, signal);
      fails = 0;
      if (st.state === 'done') return st.url;
      if (st.state === 'error') throw Object.assign(new Error(st.error || 'AI가 영상을 만들지 못했어요'), { fatal: true });
      // 진행률을 모르면 시간으로 대략 (보통 1~3분)
      onProgress?.(st.progress ?? Math.min(0.95, (Date.now() - t0) / 150_000));
    } catch (e) {
      if (e.name === 'AbortError' || e.fatal || e.status === 400 || e.status === 403) throw e;
      if (++fails > 5) throw e;
    }
  }
  throw new Error('AI 영상이 너무 오래 걸려요. 잠시 뒤 다시 해 주세요.');
}

/**
 * 장면들 → 클립들 (동시에 최대 3개)
 * jobs: [{prompt, image?}]  반환: [url|null]
 */
export async function makeClips(jobs, { provider, seconds, aspect, signal, onEach }) {
  const out = new Array(jobs.length).fill(null), prog = new Array(jobs.length).fill(0), errs = [];
  let next = 0;
  const report = () => onEach?.({ done: out.filter(Boolean).length, total: jobs.length, progress: prog.reduce((a, b) => a + b, 0) / jobs.length, urls: [...out], errs });
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;
      try { out[i] = await makeClip({ provider, seconds, aspect, signal, ...jobs[i], onProgress: p => { prog[i] = p; report(); } }); prog[i] = 1; }
      catch (e) { if (e.name === 'AbortError') return; errs[i] = e.message; prog[i] = 1; }
      report();
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return { urls: out, errs };
}

/** 클립 주소 → <video> (같은 출처 blob: 주소로 바꿔 캔버스에 그려도 안전하게) */
export async function loadClip(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('AI 영상을 불러오지 못했어요');
  const v = document.createElement('video');
  v.src = URL.createObjectURL(await r.blob());
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = true; v.crossOrigin = 'anonymous';
  await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('영상 형식을 읽지 못했어요')); });
  v.dataset.remote = url;
  return v;
}

export const cleanupClips = (urls) => fetch('/api/video-ai/cleanup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ urls: urls.filter(Boolean) }) }).catch(() => {});
