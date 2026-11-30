// ─────────────────────────────────────────────────────────────
// 새 영상 AI를 "코드로" 추가하는 틀
//  1) 이 파일을 복사해 providers/내AI.js 로 저장
//  2) start / status 를 그 AI 문서에 맞게 채우기
//  3) lib/videoai/index.js 의 PROVIDERS 목록에 추가
// 화면·업로드·합성은 전부 공통이라 이 두 함수만 맞추면 됩니다.
// ─────────────────────────────────────────────────────────────
import { jfetch } from '../util';

export default {
  id: 'myai',                 // 영문 고유 이름 (환경변수 VIDEO_AI_DEFAULT 에 쓰임)
  name: '내 AI',              // 화면에 보일 이름
  note: () => '설명 한 줄',
  configured: () => !!process.env.MYAI_API_KEY,   // 키가 있을 때만 화면에 나타남
  seconds: () => [5],         // 고를 수 있는 길이(초)

  /**
   * 작업 시작
   * @param {{prompt:string, image?:string(data:image/jpeg;base64,...), seconds:number, aspect:'9:16'|'16:9'|'1:1'}} p
   * @returns {{state:'running', job:object}}  — job 은 암호화되어 화면에 맡겨졌다가 status() 로 돌아옵니다
   *       또는 {{state:'done', video:{url?, headers?, bytes?}}} — 바로 끝나는 AI라면
   */
  async start({ prompt, image, seconds, aspect }) {
    const j = await jfetch('https://api.myai.com/v1/video', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.MYAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, image, duration: seconds, aspect_ratio: aspect })
    }, '내 AI');
    return { state: 'running', job: { id: j.id } };
  },

  /** 상태 확인 — 화면이 6초마다 부릅니다 */
  async status(job) {
    const j = await jfetch(`https://api.myai.com/v1/video/${job.id}`, { headers: { Authorization: `Bearer ${process.env.MYAI_API_KEY}` } }, '내 AI');
    if (j.status === 'succeeded') return { state: 'done', video: { url: j.video_url } };
    if (j.status === 'failed') return { state: 'error', error: j.error || '실패' };
    return { state: 'running', progress: j.progress ?? null };   // progress: 0~1 (모르면 null)
  }
};
