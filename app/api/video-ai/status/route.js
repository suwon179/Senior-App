import { NextResponse } from 'next/server';
import { getProvider, checkAccess } from '@/lib/videoai';
import { saveClip } from '@/lib/videoai/storage';
import { unseal } from '@/lib/session';
export const maxDuration = 120;
export const dynamic = 'force-dynamic';

export async function POST(req) {
  if (!checkAccess(req)) return NextResponse.json({ error: '이용 코드가 맞지 않아요' }, { status: 403 });
  const { token } = await req.json().catch(() => ({}));
  const job = unseal(String(token || ''));
  if (!job || Date.now() - job.t > 24 * 3600_000) return NextResponse.json({ error: '작업 정보가 만료됐어요' }, { status: 400 });
  const p = getProvider(job.p);
  if (!p) return NextResponse.json({ error: 'AI 설정이 바뀌었어요' }, { status: 400 });
  try {
    const r = await p.status(job.j);
    if (r.state === 'done') return NextResponse.json({ state: 'done', url: await saveClip(r.video) });
    if (r.state === 'error') return NextResponse.json({ state: 'error', error: r.error });
    return NextResponse.json({ state: 'running', progress: r.progress ?? null });
  } catch (e) {
    console.error('video-ai status', job.p, e);
    // 일시적인 네트워크 오류는 화면이 다시 물어보도록 running 으로
    if (!e.status || e.status >= 500 || e.status === 429) return NextResponse.json({ state: 'running', progress: null, warn: e.message });
    return NextResponse.json({ state: 'error', error: e.message });
  }
}
