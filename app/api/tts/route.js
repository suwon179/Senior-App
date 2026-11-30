import { NextResponse } from 'next/server';
export const maxDuration = 30;
// 장면 해설을 AI 목소리(mp3)로 바꿉니다 — OPENAI_API_KEY가 있을 때만 동작
export async function POST(req) {
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'TTS off' }, { status: 404 });
  const { text = '' } = await req.json().catch(() => ({}));
  const input = String(text).trim().slice(0, 600);
  if (!input) return NextResponse.json({ error: 'empty' }, { status: 400 });
  const r = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts',
      voice: process.env.OPENAI_TTS_VOICE || 'nova',
      input,
      instructions: '한국어로, 따뜻하고 또박또박, 어르신이 손주에게 이야기하듯 조금 천천히 읽어 주세요.',
      response_format: 'mp3'
    })
  });
  if (!r.ok) { console.error('tts', r.status, await r.text()); return NextResponse.json({ error: 'tts failed' }, { status: 502 }); }
  return new Response(r.body, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
}
