import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { seal, IG_COOKIE, cookieOpts, appUrl, GRAPH } from '@/lib/session';

export async function GET(req) {
  const url = new URL(req.url);
  const base = appUrl(req);
  const fail = (why) => NextResponse.redirect(`${base}/make?ig=error&why=${encodeURIComponent(why)}`);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const jar = await cookies();
  if (!code) return fail(url.searchParams.get('error_description') || '취소됨');
  if (!state || state !== jar.get('svs_ig_state')?.value) return fail('보안 확인 실패, 다시 시도해 주세요');

  // 1) 짧은 토큰
  const fd = new URLSearchParams({
    client_id: process.env.INSTAGRAM_APP_ID, client_secret: process.env.INSTAGRAM_APP_SECRET,
    grant_type: 'authorization_code', redirect_uri: `${base}/api/instagram/callback`, code: code.replace(/#_$/, '')
  });
  const r1 = await fetch('https://api.instagram.com/oauth/access_token', { method: 'POST', body: fd });
  const j1 = await r1.json().catch(() => ({}));
  const short = j1.access_token || j1.data?.[0]?.access_token;
  if (!short) { console.error('ig token', j1); return fail('토큰 발급 실패'); }

  // 2) 60일짜리 토큰으로 교환
  const r2 = await fetch(`https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(process.env.INSTAGRAM_APP_SECRET)}&access_token=${encodeURIComponent(short)}`);
  const j2 = await r2.json().catch(() => ({}));
  const token = j2.access_token || short;
  const exp = Date.now() + ((j2.expires_in || 3600) * 1000) - 60_000;

  // 3) 계정 정보
  const r3 = await fetch(`${GRAPH()}/me?fields=user_id,username,account_type&access_token=${encodeURIComponent(token)}`);
  const me = await r3.json().catch(() => ({}));
  if (!me.user_id && !me.id) return fail('계정 정보를 읽지 못했어요');

  const popup = jar.get('svs_ig_popup')?.value === '1';
  const res = NextResponse.redirect(popup ? `${base}/ig-done` : `${base}/make?ig=connected`);
  res.cookies.delete('svs_ig_popup');
  res.cookies.set(IG_COOKIE, seal({ token, userId: me.user_id || me.id, username: me.username || '', exp }), cookieOpts);
  res.cookies.delete('svs_ig_state');
  return res;
}
