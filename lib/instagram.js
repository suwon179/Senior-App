'use client';
import { upload } from '@vercel/blob/client';
import { sb, platformOn } from './supa';

export async function igStatus() {
  try { return await (await fetch('/api/instagram/me', { cache: 'no-store' })).json(); } catch { return { connected: false }; }
}
/** 작은 창으로 인스타그램 로그인 (만든 영상이 사라지지 않도록). 창이 막히면 페이지 이동 */
export function igLogin(onDone) {
  const w = window.open('/api/instagram/login?popup=1', 'ig_login', 'width=480,height=720');
  if (!w) { window.location.href = '/api/instagram/login'; return; }
  const h = (e) => { if (e.origin === location.origin && e.data === 'ig-connected') { window.removeEventListener('message', h); onDone?.(); } };
  window.addEventListener('message', h);
}
export const igLogout = () => fetch('/api/instagram/logout', { method: 'POST' });

/** 인스타그램이 가져갈 수 있게 영상·사진을 잠깐 공개 주소에 올림
 *  - 우리 앱(Supabase)에 로그인돼 있으면 Supabase 저장소 (무료 1GB, 게시 후 바로 삭제)
 *  - 아니면 Vercel Blob */
const temp = [];
async function put(name, blob, type, onP) {
  if (platformOn) {
    const { data: { session } } = await sb().auth.getSession();
    if (session) {
      const path = `${session.user.id}/ig-temp/${name.replace(/\//g, '-')}`;
      const { error } = await sb().storage.from('media').upload(path, blob, { contentType: type, upsert: true });
      if (error) throw new Error('인스타그램용 파일을 올리지 못했어요: ' + error.message);
      onP?.(1); temp.push(path);
      return { url: sb().storage.from('media').getPublicUrl(path).data.publicUrl };
    }
  }
  return upload(name, blob, { access: 'public', handleUploadUrl: '/api/blob', contentType: type, onUploadProgress: e => onP?.(e.percentage / 100) });
}
async function clearTemp() { if (temp.length && platformOn) { const list = temp.splice(0); await sb().storage.from('media').remove(list).catch(() => {}); } }

async function waitAndPublish(containerId, files, onStep, base) {
  for (let i = 0; i < 72; i++) { // 최대 6분
    onStep?.('인스타그램이 정리하고 있어요… (1~3분)', base + Math.min(0.4, i * 0.012));
    await new Promise(s => setTimeout(s, i === 0 ? 3000 : 5000));
    const c = await (await fetch('/api/instagram/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ containerId, urls: files }) })).json();
    if (c.state === 'done') return { url: c.permalink || 'https://www.instagram.com/' };
    if (c.state === 'error' || c.error) throw new Error(c.error || '인스타그램 게시에 실패했어요');
  }
  throw new Error('인스타그램 처리가 오래 걸려요. 잠시 뒤 인스타그램 앱에서 확인해 주세요.');
}
async function create(body) {
  const r = await fetch('/api/instagram/publish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || '인스타그램이 받지 못했어요');
  return j.containerId;
}

/** 릴스(영상) 게시 */
export async function uploadReel(blob, caption, onStep) {
  if (!blob.type.includes('mp4')) throw new Error('인스타그램은 MP4 영상만 받아요. 크롬 최신 버전이나 휴대폰에서 다시 만들어 주세요.');
  onStep?.('영상을 인스타그램에 보내는 중이에요…', 0.05);
  const b = await put(`reels/${Date.now()}.mp4`, blob, 'video/mp4', p => onStep?.('영상을 인스타그램에 보내는 중이에요…', 0.05 + 0.45 * p));
  try { const id = await create({ kind: 'reel', videoUrl: b.url, caption }); return await waitAndPublish(id, [b.url], onStep, 0.55); }
  finally { clearTemp(); }
}

/** 카드뉴스(사진 여러 장) 게시 — JPEG 2~10장 */
export async function uploadCarousel(blobs, caption, onStep) {
  const urls = [];
  for (let i = 0; i < Math.min(10, blobs.length); i++) {
    onStep?.(`카드뉴스 사진 보내는 중… (${i + 1}/${Math.min(10, blobs.length)})`, 0.05 + 0.45 * (i / blobs.length));
    urls.push((await put(`cards/${Date.now()}-${i + 1}.jpg`, blobs[i], 'image/jpeg')).url);
  }
  try { const id = await create({ kind: urls.length > 1 ? 'carousel' : 'image', imageUrls: urls, caption }); return await waitAndPublish(id, urls, onStep, 0.55); }
  finally { clearTemp(); }
}
