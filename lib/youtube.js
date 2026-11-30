'use client';
// 유튜브 업로드: 구글 로그인(팝업)으로 받은 토큰으로 브라우저에서 유튜브에 직접 올립니다.
// 영상이 서버를 거치지 않아 Vercel 용량 제한에 걸리지 않습니다.
const SCOPE = 'https://www.googleapis.com/auth/youtube.upload';
let client = null, token = null, exp = 0, pending = null;

export function initYouTube(clientId) {
  if (!clientId || typeof window === 'undefined') return Promise.resolve(false);
  return new Promise(resolve => {
    const ready = () => {
      client = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId, scope: SCOPE,
        callback: (r) => { if (r.access_token) { token = r.access_token; exp = Date.now() + (r.expires_in - 60) * 1000; pending?.res(token); } else pending?.rej(new Error('유튜브 연결이 취소됐어요')); pending = null; },
        error_callback: (e) => { pending?.rej(new Error(e?.type === 'popup_closed' ? '유튜브 연결 창이 닫혔어요' : '유튜브 연결에 실패했어요')); pending = null; }
      });
      resolve(true);
    };
    if (window.google?.accounts?.oauth2) return ready();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ready; s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

export const ytConnected = () => !!token && Date.now() < exp;

/** 반드시 버튼 클릭 직후(await 전에) 호출해야 팝업이 막히지 않습니다 */
export function ytToken() {
  if (ytConnected()) return Promise.resolve(token);
  if (!client) return Promise.reject(new Error('유튜브 설정이 안 되어 있어요'));
  return new Promise((res, rej) => { pending = { res, rej }; client.requestAccessToken({ prompt: token ? '' : 'consent' }); });
}

export function ytDisconnect() { if (token) window.google?.accounts?.oauth2?.revoke(token, () => {}); token = null; exp = 0; }

export async function uploadToYouTube(blob, meta, onProgress) {
  const t = await ytToken();
  const init = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': blob.type || 'video/mp4', 'X-Upload-Content-Length': String(blob.size) },
    body: JSON.stringify({
      snippet: { title: meta.title.slice(0, 100), description: meta.description.slice(0, 4900), tags: meta.tags || [], categoryId: '22', defaultLanguage: 'ko', defaultAudioLanguage: 'ko' },
      status: { privacyStatus: meta.privacy || 'public', selfDeclaredMadeForKids: false }
    })
  });
  if (!init.ok) {
    const j = await init.json().catch(() => ({}));
    const reason = j.error?.errors?.[0]?.reason;
    if (reason === 'quotaExceeded' || reason === 'uploadLimitExceeded') throw new Error('오늘 유튜브 업로드 한도를 넘었어요. 내일 다시 해 주세요.');
    if (init.status === 401) { token = null; throw new Error('유튜브 연결이 끊겼어요. 다시 눌러 주세요.'); }
    if (reason === 'youtubeSignupRequired') throw new Error('이 구글 계정에 유튜브 채널이 없어요. 유튜브에서 채널을 먼저 만들어 주세요.');
    throw new Error(j.error?.message || '유튜브 업로드를 시작하지 못했어요');
  }
  const loc = init.headers.get('Location');
  if (!loc) throw new Error('유튜브 업로드 주소를 받지 못했어요');
  const video = await new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('PUT', loc); x.setRequestHeader('Authorization', `Bearer ${t}`); x.setRequestHeader('Content-Type', blob.type || 'video/mp4');
    x.upload.onprogress = e => e.lengthComputable && onProgress?.(e.loaded / e.total);
    x.onload = () => (x.status >= 200 && x.status < 300 ? res(JSON.parse(x.responseText)) : rej(new Error('유튜브 업로드 중 문제가 생겼어요 (' + x.status + ')')));
    x.onerror = () => rej(new Error('인터넷 연결을 확인해 주세요'));
    x.send(blob);
  });
  return { id: video.id, url: `https://youtube.com/shorts/${video.id}`, privacy: video.status?.privacyStatus };
}
