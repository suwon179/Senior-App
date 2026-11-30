import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { del } from '@vercel/blob';
import { getIg, GRAPH } from '@/lib/session';
export const dynamic = 'force-dynamic';

// 2단계: 처리 상태 확인 → 끝나면 게시하고 임시 영상 삭제 (화면이 5초마다 호출)
export async function POST(req) {
  const ig = await getIg(await cookies());
  if (!ig) return NextResponse.json({ error: '인스타그램 로그인이 필요해요' }, { status: 401 });
  const { containerId, videoUrl, urls = [] } = await req.json().catch(() => ({}));
  const files = [videoUrl, ...[].concat(urls)].filter(Boolean);
  if (!/^\d+$/.test(String(containerId || ''))) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  const t = encodeURIComponent(ig.token);
  const s = await (await fetch(`${GRAPH()}/${containerId}?fields=status_code,status&access_token=${t}`)).json().catch(() => ({}));
  if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') {
    await cleanup(files);
    return NextResponse.json({ state: 'error', error: s.status || '인스타그램이 영상을 처리하지 못했어요 (MP4·세로 영상인지 확인)' });
  }
  if (s.status_code !== 'FINISHED') return NextResponse.json({ state: 'processing' });

  const p = await (await fetch(`${GRAPH()}/${ig.userId}/media_publish`, { method: 'POST', body: new URLSearchParams({ creation_id: containerId, access_token: ig.token }) })).json().catch(() => ({}));
  if (!p.id) return NextResponse.json({ state: 'error', error: p.error?.message || '게시하지 못했어요' });
  const m = await (await fetch(`${GRAPH()}/${p.id}?fields=permalink&access_token=${t}`)).json().catch(() => ({}));
  await cleanup(files);
  return NextResponse.json({ state: 'done', mediaId: p.id, permalink: m.permalink || '' });
}

async function cleanup(list) {
  const ok = list.filter(u => /\.public\.blob\.vercel-storage\.com\//.test(u || ''));
  if (ok.length) { try { await del(ok); } catch (e) { console.error('blob del', e); } }
}
