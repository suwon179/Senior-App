// Runway (gen4.5 기본 · veo3.1 / veo3.1_fast / seedance2 등도 RUNWAY_VIDEO_MODEL 로 선택)
import { jfetch, nearest } from '../util';

const BASE = 'https://api.dev.runwayml.com';
const H = () => ({ Authorization: `Bearer ${process.env.RUNWAYML_API_SECRET}`, 'X-Runway-Version': '2024-11-06', 'Content-Type': 'application/json' });
const model = () => process.env.RUNWAY_VIDEO_MODEL || 'gen4.5';
const RATIO = { '9:16': '720:1280', '16:9': '1280:720', '1:1': '960:960' };

export default {
  id: 'runway',
  name: 'Runway',
  note: () => `모델 ${model()} · 실사·영화풍에 강함`,
  configured: () => !!process.env.RUNWAYML_API_SECRET,
  seconds: () => (model().startsWith('veo') ? [4, 6, 8] : [5, 8, 10]),

  async start({ prompt, image, seconds, aspect }) {
    const m = model();
    const duration = m.startsWith('veo') ? nearest(seconds, [4, 6, 8]) : Math.max(2, Math.min(10, Math.round(seconds)));
    const ratio = m === 'gen4.5' && !image && aspect === '1:1' ? '720:1280' : (RATIO[aspect] || '720:1280');
    const body = { model: m, promptText: prompt.slice(0, 1000), ratio, duration };
    if (image) body.promptImage = image; // data URI (최대 5MB)
    const j = await jfetch(`${BASE}/v1/${image ? 'image_to_video' : 'text_to_video'}`, { method: 'POST', headers: H(), body: JSON.stringify(body) }, 'Runway');
    return { state: 'running', job: { id: j.id } };
  },

  async status(job) {
    const t = await jfetch(`${BASE}/v1/tasks/${encodeURIComponent(job.id)}`, { headers: H() }, 'Runway');
    if (t.status === 'SUCCEEDED') return { state: 'done', video: { url: t.output?.[0] } };
    if (t.status === 'FAILED' || t.status === 'CANCELLED') return { state: 'error', error: t.failure || 'Runway가 영상을 만들지 못했어요' };
    return { state: 'running', progress: typeof t.progress === 'number' ? t.progress : null };
  }
};
