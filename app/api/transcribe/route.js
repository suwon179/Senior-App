import { NextResponse } from 'next/server';
export const maxDuration = 60;
// 브라우저 음성인식이 없는 기기(예: 파이어폭스, 일부 앱 내 브라우저)용: 녹음 파일 → 글자
export async function POST(req) {
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'STT off' }, { status: 404 });
  const form = await req.formData();
  const file = form.get('audio');
  if (!file || typeof file === 'string') return NextResponse.json({ error: 'no audio' }, { status: 400 });
  if (file.size > 4 * 1024 * 1024) return NextResponse.json({ error: '녹음이 너무 길어요. 3분 이내로 나눠 말씀해 주세요.' }, { status: 413 });
  const fd = new FormData();
  fd.append('file', file, file.name || 'voice.webm');
  fd.append('model', process.env.OPENAI_STT_MODEL || 'gpt-4o-mini-transcribe');
  fd.append('language', 'ko');
  const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: fd });
  if (!r.ok) { console.error('stt', r.status, await r.text()); return NextResponse.json({ error: '글자로 바꾸지 못했어요.' }, { status: 502 }); }
  const j = await r.json();
  return NextResponse.json({ text: j.text || '' });
}
