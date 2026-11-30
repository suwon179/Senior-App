import { NextResponse } from 'next/server';
import { listProviders } from '@/lib/videoai';
export const dynamic = 'force-dynamic';
// 화면이 어떤 기능을 켤지 알 수 있도록 설정 여부만 알려줍니다 (키 값은 절대 내보내지 않음)
export async function GET() {
  return NextResponse.json({
    ai: !!(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY),
    tts: !!process.env.OPENAI_API_KEY,
    image: !!((process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) || process.env.OPENAI_API_KEY) && process.env.OPENAI_IMAGE_OFF !== 'true',
    stt: !!process.env.OPENAI_API_KEY,
    instagram: !!(process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET && (process.env.BLOB_READ_WRITE_TOKEN || process.env.NEXT_PUBLIC_SUPABASE_URL)),
    youtube: !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
    videoAi: process.env.BLOB_READ_WRITE_TOKEN ? listProviders() : [],
    videoAiCode: !!process.env.VIDEO_AI_ACCESS_CODE
  });
}
