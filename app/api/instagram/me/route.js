import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getIg } from '@/lib/session';
export const dynamic = 'force-dynamic';
export async function GET() {
  const ig = await getIg(await cookies());
  return NextResponse.json(ig ? { connected: true, username: ig.username } : { connected: false });
}
