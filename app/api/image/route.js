import { NextResponse } from 'next/server';
export const maxDuration = 120;

// AI 그림
//  1순위: Cloudflare Workers AI flux-1-schnell — 하루 10,000 뉴런 무료 (카드 등록 없이)
//  2순위: OpenAI 이미지 (유료)
const STYLE = {
  watercolor: 'warm Korean watercolor illustration, soft natural light, cozy and nostalgic',
  photo: 'natural documentary-style photograph, soft daylight, warm Korean home atmosphere',
  storybook: 'gentle storybook illustration with soft pastel colors and rounded shapes',
  ink: 'Korean traditional ink-wash painting style with light color accents'
};
const cf = () => process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN;

export async function POST(req) {
  const { prompt = '', style = 'watercolor', shape = 'portrait' } = await req.json().catch(() => ({}));
  const p = String(prompt).trim().slice(0, 600);
  if (!p) return NextResponse.json({ error: 'empty' }, { status: 400 });
  const full = `${p}. ${STYLE[style] || STYLE.watercolor}. No text, no letters, no logos, no watermark.`;

  if (cf()) {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/${process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell'}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: full.slice(0, 2000), steps: 6, seed: Math.floor(Math.random() * 1e9) })
    });
    const j = await r.json().catch(() => ({}));
    const b64 = j.result?.image;
    if (r.ok && b64) return new Response(Buffer.from(b64, 'base64'), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' } });
    console.error('cf image', r.status, JSON.stringify(j.errors || j).slice(0, 300));
    if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: r.status === 429 ? '오늘 무료 그림 사용량을 다 썼어요. 내일 다시 해 주세요.' : '그림을 만들지 못했어요' }, { status: 502 });
  }
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'AI 그림 off' }, { status: 404 });
  const r = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1', prompt: full, size: shape === 'square' ? '1024x1024' : '1024x1536', quality: process.env.OPENAI_IMAGE_QUALITY || 'medium', output_format: 'jpeg', output_compression: 82, n: 1 })
  });
  const j = await r.json().catch(() => ({}));
  const b64 = j.data?.[0]?.b64_json;
  if (!r.ok || !b64) { console.error('image', r.status, j.error); return NextResponse.json({ error: j.error?.message || '그림을 만들지 못했어요' }, { status: 502 }); }
  return new Response(Buffer.from(b64, 'base64'), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' } });
}
