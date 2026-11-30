import { NextResponse } from 'next/server';
import { getProvider, checkAccess } from '@/lib/videoai';
import { saveClip } from '@/lib/videoai/storage';
import { seal } from '@/lib/session';
export const maxDuration = 300; // 바로 끝나는 AI(Gemini 등)는 이 안에서 기다립니다

const ASPECTS = ['9:16', '16:9', '1:1'];

export async function POST(req) {
  if (!checkAccess(req)) return NextResponse.json({ error: '이용 코드가 맞지 않아요' }, { status: 403 });
  const { provider, prompt = '', image, seconds = 5, aspect = '9:16' } = await req.json().catch(() => ({}));
  const p = getProvider(provider);
  if (!p) return NextResponse.json({ error: '이 AI는 설정되지 않았어요' }, { status: 400 });
  const text = String(prompt).trim().slice(0, 2000);
  if (!text) return NextResponse.json({ error: '영상 설명이 비어 있어요' }, { status: 400 });
  if (image && (!/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > 5_000_000)) return NextResponse.json({ error: '첫 장면 사진이 너무 크거나 형식이 달라요' }, { status: 400 });
  try {
    const r = await p.start({ prompt: text, image: image || null, seconds: Number(seconds) || 5, aspect: ASPECTS.includes(aspect) ? aspect : '9:16' });
    if (r.state === 'done') return NextResponse.json({ state: 'done', url: await saveClip(r.video) });
    // 작업 정보는 암호화해서 화면에 맡김 (서버 DB 불필요, 조작 불가)
    return NextResponse.json({ state: 'running', token: seal({ p: p.id, j: r.job, t: Date.now() }) });
  } catch (e) {
    console.error('video-ai start', provider, e);
    return NextResponse.json({ error: e.message || 'AI 영상 시작 실패' }, { status: e.status === 429 ? 429 : 502 });
  }
}
