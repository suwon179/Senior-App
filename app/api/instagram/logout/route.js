import { NextResponse } from 'next/server';
import { IG_COOKIE } from '@/lib/session';
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(IG_COOKIE);
  return res;
}
