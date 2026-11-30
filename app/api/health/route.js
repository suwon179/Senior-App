import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
// 상태 확인 + Supabase 무료 프로젝트가 1주일 이상 쉬어 잠들지 않도록 깨우는 용도 (GitHub Actions가 3일마다 호출)
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let db = 'off';
  if (url && key) {
    try { const r = await fetch(`${url}/rest/v1/posts?select=id&limit=1`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' }); db = r.ok ? 'ok' : `error ${r.status}`; } catch { db = 'unreachable'; }
  }
  return NextResponse.json({ ok: true, db, at: new Date().toISOString() });
}
