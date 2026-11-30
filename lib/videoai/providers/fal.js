// fal.ai — 키 하나로 Kling · Luma · Hailuo · Wan · Seedance 등 수백 개 영상 모델 사용
// 모델 주소만 바꾸면 됩니다: https://fal.ai/models?categories=video
import { jfetch, findVideoUrl } from '../util';

const H = () => ({ Authorization: `Key ${process.env.FAL_KEY}`, 'Content-Type': 'application/json' });
const T2V = () => process.env.FAL_VIDEO_MODEL_T2V || 'fal-ai/kling-video/v2.5-turbo/pro/text-to-video';
const I2V = () => process.env.FAL_VIDEO_MODEL_I2V || 'fal-ai/kling-video/v2.5-turbo/pro/image-to-video';
const ALLOWED = /^https:\/\/queue\.fal\.run\//;

export default {
  id: 'fal',
  name: 'fal.ai',
  note: () => `그림→영상 ${I2V().split('/').slice(1, 3).join(' ')} · 여러 AI 골라 쓰기`,
  configured: () => !!process.env.FAL_KEY,
  seconds: () => (process.env.FAL_SECONDS || '5,10').split(',').map(Number),

  async start({ prompt, image, seconds, aspect }) {
    const m = image ? I2V() : T2V();
    const body = { prompt: prompt.slice(0, 2000), duration: String(seconds) };
    if (image) body[process.env.FAL_IMAGE_FIELD || 'image_url'] = image; // fal은 data URI를 파일로 받아 줍니다
    else body.aspect_ratio = aspect;
    if (process.env.FAL_NEGATIVE_PROMPT !== 'off') body.negative_prompt = 'blur, distort, low quality, text, watermark';
    if (process.env.FAL_EXTRA_JSON) Object.assign(body, JSON.parse(process.env.FAL_EXTRA_JSON));
    const j = await jfetch(`https://queue.fal.run/${m}`, { method: 'POST', headers: H(), body: JSON.stringify(body) }, 'fal.ai');
    if (!ALLOWED.test(j.status_url || '') || !ALLOWED.test(j.response_url || '')) throw new Error('fal.ai 응답이 올바르지 않아요');
    return { state: 'running', job: { s: j.status_url, r: j.response_url } };
  },

  async status(job) {
    if (!ALLOWED.test(job.s) || !ALLOWED.test(job.r)) return { state: 'error', error: 'bad job' };
    const s = await jfetch(job.s, { headers: H() }, 'fal.ai');
    if (s.status === 'FAILED' || s.status === 'CANCELED' || s.status === 'CANCELLED') return { state: 'error', error: s.error || 'fal.ai가 영상을 만들지 못했어요' };
    if (s.status !== 'COMPLETED') return { state: 'running', progress: null };
    const res = await jfetch(job.r, { headers: H() }, 'fal.ai'); // 실패도 COMPLETED로 오므로 결과에서 확인
    const url = res.video?.url || res.videos?.[0]?.url || findVideoUrl(res);
    return url ? { state: 'done', video: { url } } : { state: 'error', error: res.detail ? JSON.stringify(res.detail).slice(0, 200) : '영상 주소가 없어요' };
  }
};
