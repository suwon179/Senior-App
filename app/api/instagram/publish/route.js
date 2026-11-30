import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getIg, GRAPH } from '@/lib/session';

const SB = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
// 허용하는 주소: Vercel Blob 또는 우리 Supabase 저장소(media)
const isBlob = (u) => /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(u || '') || (!!SB && String(u || '').startsWith(`${SB}/storage/v1/object/public/media/`));

// 1단계: 컨테이너 생성
//  kind=reel     → 릴스(영상)
//  kind=carousel → 카드뉴스(사진 2~10장)
//  kind=image    → 사진 1장
export async function POST(req) {
  const ig = await getIg(await cookies());
  if (!ig) return NextResponse.json({ error: '인스타그램 로그인이 필요해요' }, { status: 401 });
  const { kind = 'reel', videoUrl, imageUrls = [], caption = '' } = await req.json().catch(() => ({}));
  const cap = String(caption).slice(0, 2200);
  const post = async (params) => {
    const r = await fetch(`${GRAPH()}/${ig.userId}/media`, { method: 'POST', body: new URLSearchParams({ ...params, access_token: ig.token }) });
    const j = await r.json().catch(() => ({}));
    if (!j.id) { console.error('ig media', j); throw new Error(j.error?.message || '인스타그램이 받지 못했어요'); }
    return j.id;
  };
  try {
    if (kind === 'reel') {
      if (!isBlob(videoUrl)) return NextResponse.json({ error: '영상 주소가 올바르지 않아요' }, { status: 400 });
      return NextResponse.json({ containerId: await post({ media_type: 'REELS', video_url: videoUrl, caption: cap, share_to_feed: 'true' }) });
    }
    const urls = [].concat(imageUrls).filter(isBlob).slice(0, 10);
    if (!urls.length) return NextResponse.json({ error: '사진이 없어요' }, { status: 400 });
    if (kind === 'image' || urls.length === 1) return NextResponse.json({ containerId: await post({ image_url: urls[0], caption: cap }) });
    const children = [];
    for (const u of urls) children.push(await post({ image_url: u, is_carousel_item: 'true' }));
    return NextResponse.json({ containerId: await post({ media_type: 'CAROUSEL', children: children.join(','), caption: cap }) });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}
