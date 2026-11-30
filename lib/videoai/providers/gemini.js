// Google Gemini Omni Flash (Gemini API · Interactions) — 소리까지 만들어 주는 영상 모델
// ※ Gemini API의 Veo 미리보기 모델은 2026-10-22 종료되어 Omni로 연결합니다.
import { jfetch } from '../util';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const H = () => ({ 'x-goog-api-key': process.env.GEMINI_API_KEY, 'Content-Type': 'application/json' });
const model = () => process.env.GEMINI_VIDEO_MODEL || 'gemini-omni-1.2-flash';

// 응답의 steps 안에서 video/* 출력 찾기 (data=base64 또는 uri)
function findVideo(o, d = 0) {
  if (!o || typeof o !== 'object' || d > 10) return null;
  const mime = o.mime_type || o.mimeType;
  if (typeof mime === 'string' && mime.startsWith('video/') && (o.data || o.uri)) return o;
  for (const v of Array.isArray(o) ? o : Object.values(o)) { const r = findVideo(v, d + 1); if (r) return r; }
  return null;
}
function toResult(j) {
  const v = findVideo(j.steps || j.outputs || j);
  if (v?.data) return { state: 'done', video: { bytes: Buffer.from(v.data, 'base64') } };
  if (v?.uri) {
    if (!/^https:\/\/generativelanguage\.googleapis\.com\//.test(v.uri)) return { state: 'error', error: '영상 주소가 올바르지 않아요' };
    return { state: 'done', video: { url: v.uri, headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY } } };
  }
  if (j.status === 'failed' || j.status === 'cancelled') return { state: 'error', error: j.error?.message || 'Gemini가 영상을 만들지 못했어요' };
  return null;
}

export default {
  id: 'gemini',
  name: 'Google Gemini Omni',
  note: () => `모델 ${model()} · 소리까지 함께 만듦`,
  configured: () => !!process.env.GEMINI_API_KEY && process.env.GEMINI_VIDEO_ENABLED === 'true', // 유료 등급 전용
  seconds: () => [4, 6, 8, 10],

  async start({ prompt, image, seconds, aspect }) {
    const m = /^data:([^;]+);base64,(.+)$/.exec(image || '');
    const input = m ? [{ type: 'text', text: prompt }, { type: 'image', data: m[2], mime_type: m[1] }] : prompt;
    const j = await jfetch(`${BASE}/interactions`, {
      method: 'POST', headers: H(),
      body: JSON.stringify({
        model: model(), input, store: true,
        response_format: { type: 'video', duration: `${Math.max(3, Math.min(15, Math.round(seconds)))}s`, resolution: process.env.GEMINI_VIDEO_RESOLUTION || '720p', aspect_ratio: aspect }
      })
    }, 'Gemini');
    return toResult(j) || { state: 'running', job: { id: j.id } };
  },

  async status(job) {
    const j = await jfetch(`${BASE}/interactions/${encodeURIComponent(job.id)}`, { headers: H() }, 'Gemini');
    return toResult(j) || { state: 'running', progress: null };
  }
};
