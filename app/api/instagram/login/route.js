import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { appUrl } from '@/lib/session';

export async function GET(req) {
  if (!process.env.INSTAGRAM_APP_ID) return NextResponse.json({ error: 'INSTAGRAM_APP_ID 미설정' }, { status: 500 });
  const state = crypto.randomBytes(16).toString('hex');
  const u = new URL('https://www.instagram.com/oauth/authorize');
  u.searchParams.set('client_id', process.env.INSTAGRAM_APP_ID);
  u.searchParams.set('redirect_uri', `${appUrl(req)}/api/instagram/callback`);
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('scope', 'instagram_business_basic,instagram_business_content_publish');
  u.searchParams.set('state', state);
  const res = NextResponse.redirect(u);
  res.cookies.set('svs_ig_popup', new URL(req.url).searchParams.get('popup') ? '1' : '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 600 });
  res.cookies.set('svs_ig_state', state, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 600 });
  return res;
}
