import { NextResponse } from 'next/server';
import { del } from '@vercel/blob';
// 최종 영상이 완성되면 중간 AI 클립(aiclips/)을 지웁니다
export async function POST(req) {
  const { urls = [] } = await req.json().catch(() => ({}));
  const ok = [].concat(urls).filter(u => /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\/aiclips\//.test(u || '')).slice(0, 30);
  if (ok.length && process.env.BLOB_READ_WRITE_TOKEN) { try { await del(ok); } catch (e) { console.error('cleanup', e); } }
  return NextResponse.json({ deleted: ok.length });
}
