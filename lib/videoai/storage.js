// 완성된 AI 클립을 Vercel Blob에 옮겨 담습니다.
// 이유: ① AI 회사 주소는 금방 만료되거나 키가 필요함 ② 브라우저가 캔버스에 그리려면 CORS가 허용된 주소여야 함
import { put } from '@vercel/blob';

export async function saveClip(video) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error('Vercel Blob 저장소가 연결되지 않았어요 (BLOB_READ_WRITE_TOKEN)');
  let data;
  if (video.bytes) data = video.bytes;
  else if (video.url) {
    const r = await fetch(video.url, { headers: video.headers || {}, redirect: 'follow' });
    if (!r.ok) throw new Error(`AI 영상 파일을 받지 못했어요 (${r.status})`);
    data = Buffer.from(await r.arrayBuffer());
  } else throw new Error('영상이 비어 있어요');
  if (data.length > 200 * 1024 * 1024) throw new Error('영상 파일이 너무 커요');
  const b = await put(`aiclips/clip.mp4`, data, { access: 'public', contentType: 'video/mp4', addRandomSuffix: true });
  return b.url;
}
