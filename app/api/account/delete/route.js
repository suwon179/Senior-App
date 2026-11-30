import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// 회원 탈퇴: 로그인 확인 → 내 파일 삭제 → 계정 삭제(게시물·댓글·좋아요는 자동으로 함께 삭제)
export async function POST(req) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return NextResponse.json({ error: '설정 필요 (SUPABASE_SERVICE_ROLE_KEY)' }, { status: 500 });
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user) return NextResponse.json({ error: '로그인이 필요해요' }, { status: 401 });
  for (const dir of [user.id, `${user.id}/ig-temp`]) {
    const { data: files } = await admin.storage.from('media').list(dir, { limit: 1000 });
    const names = (files || []).filter(f => f.id).map(f => `${dir}/${f.name}`);
    if (names.length) await admin.storage.from('media').remove(names);
  }
  const { error: e2 } = await admin.auth.admin.deleteUser(user.id);
  if (e2) return NextResponse.json({ error: e2.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
