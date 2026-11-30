import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { handleUpload } from '@vercel/blob/client';
import { getIg } from '@/lib/session';

// 인스타그램은 "공개 주소에 있는 영상"만 가져가므로, 완성 영상을 Vercel Blob에 잠시 올립니다
export async function POST(req) {
  const body = await req.json();
  try {
    const json = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async () => {
        const ig = await getIg(await cookies());
        if (!ig) throw new Error('인스타그램 로그인이 필요해요');
        return { allowedContentTypes: ['video/mp4', 'video/quicktime', 'image/jpeg'], maximumSizeInBytes: 300 * 1024 * 1024, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {}
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
