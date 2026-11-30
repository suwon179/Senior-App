// ─────────────────────────────────────────────────────────────
// 사용자 정의 AI — 코드 수정 없이 "환경변수만으로" 다른 영상 AI를 연결합니다.
// 대부분의 영상 AI는 ①작업 시작(POST) → ②상태 확인(GET) → ③완료 시 영상 주소 형태라
// 아래 값만 채우면 연결됩니다. (예시는 README '다른 AI 연결하기' 참고)
//
// CUSTOM_VIDEO_NAME          화면에 보일 이름
// CUSTOM_VIDEO_START_URL     작업 시작 주소 (POST)
// CUSTOM_VIDEO_HEADERS       요청 헤더 JSON  예) {"Authorization":"Bearer sk-..."}
// CUSTOM_VIDEO_BODY          요청 본문 JSON 틀. {{prompt}} {{image}} {{seconds}} {{aspect}} 자리가 채워짐
//                            (이미지가 없을 땐 "{{image}}" 값인 칸은 빠짐)
// CUSTOM_VIDEO_ID_PATH       시작 응답에서 작업 ID 위치  예) id  /  data.task_id
// CUSTOM_VIDEO_STATUS_URL    상태 확인 주소 (GET), {{id}} 자리에 ID  예) https://api.x.com/v1/tasks/{{id}}
// CUSTOM_VIDEO_STATE_PATH    상태 값 위치        예) status  /  data.state
// CUSTOM_VIDEO_DONE_VALUES   완료 상태 값들      예) succeeded,completed,SUCCEEDED
// CUSTOM_VIDEO_FAIL_VALUES   실패 상태 값들      예) failed,error,FAILED
// CUSTOM_VIDEO_URL_PATH      완료 응답에서 영상 주소 위치 (비우면 자동으로 찾음) 예) output.0 / data.video.url
// CUSTOM_VIDEO_SECONDS       고를 수 있는 길이   예) 5,10
// ─────────────────────────────────────────────────────────────
import { jfetch, getPath, findVideoUrl } from '../util';

const env = (k, d = '') => process.env[`CUSTOM_VIDEO_${k}`] ?? d;
const headers = () => ({ 'Content-Type': 'application/json', ...(env('HEADERS') ? JSON.parse(env('HEADERS')) : {}) });
const list = (k) => env(k).split(',').map(s => s.trim()).filter(Boolean);

function fill(tpl, vars) {
  if (typeof tpl === 'string') {
    const whole = /^\{\{(\w+)\}\}$/.exec(tpl);
    if (whole) return vars[whole[1]];               // "{{seconds}}" → 숫자 그대로
    return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] ?? ''));
  }
  if (Array.isArray(tpl)) return tpl.map(v => fill(v, vars)).filter(v => v !== undefined);
  if (tpl && typeof tpl === 'object') { const o = {}; for (const [k, v] of Object.entries(tpl)) { const r = fill(v, vars); if (r !== undefined && r !== null && r !== '') o[k] = r; } return o; }
  return tpl;
}

export default {
  id: 'custom',
  name: env('NAME', '사용자 정의 AI'),
  note: () => '환경변수로 연결한 AI',
  configured: () => !!(env('START_URL') && env('BODY')),
  seconds: () => (list('SECONDS').length ? list('SECONDS').map(Number) : [5]),

  async start({ prompt, image, seconds, aspect }) {
    const body = fill(JSON.parse(env('BODY')), { prompt, image: image || undefined, seconds, aspect });
    const j = await jfetch(env('START_URL'), { method: 'POST', headers: headers(), body: JSON.stringify(body) }, env('NAME', 'AI'));
    const direct = env('URL_PATH') ? getPath(j, env('URL_PATH')) : null;
    const id = getPath(j, env('ID_PATH', 'id'));
    if (!env('STATUS_URL')) { const url = direct || findVideoUrl(j); if (url) return { state: 'done', video: { url } }; }
    if (!id) throw new Error('AI 응답에서 작업 ID를 찾지 못했어요 (CUSTOM_VIDEO_ID_PATH 확인)');
    return { state: 'running', job: { id: String(id) } };
  },

  async status(job) {
    const url = env('STATUS_URL').replace('{{id}}', encodeURIComponent(job.id));
    const j = await jfetch(url, { headers: headers() }, env('NAME', 'AI'));
    const st = String(getPath(j, env('STATE_PATH', 'status')) ?? '');
    if (list('FAIL_VALUES').includes(st)) return { state: 'error', error: `${env('NAME', 'AI')}: ${st}` };
    if (list('DONE_VALUES').length ? list('DONE_VALUES').includes(st) : /succe|complet|done|finish/i.test(st)) {
      const v = (env('URL_PATH') && getPath(j, env('URL_PATH'))) || findVideoUrl(j);
      return v ? { state: 'done', video: { url: v } } : { state: 'error', error: '완료됐지만 영상 주소를 찾지 못했어요 (CUSTOM_VIDEO_URL_PATH 확인)' };
    }
    return { state: 'running', progress: null };
  }
};
