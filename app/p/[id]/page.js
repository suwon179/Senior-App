import PostView from './PostView';

// 카카오톡·문자로 보낼 때 미리보기(제목·사진)가 보이도록 서버에서 정보를 읽습니다
export async function generateMetadata({ params }) {
  const { id } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !/^[0-9a-f-]{36}$/.test(id)) return { title: '말하면 영상' };
  try {
    const r = await fetch(`${url}/rest/v1/posts?id=eq.${id}&select=title,caption,media,author:profiles!posts_user_id_fkey(nickname)`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, next: { revalidate: 300 } });
    const [p] = await r.json();
    if (!p) return { title: '말하면 영상' };
    const img = (p.media || []).find(m => m.type === 'image')?.url || (p.media || []).find(m => m.poster)?.poster
      || ((p.media || []).find(m => m.type === 'youtube') ? `https://i.ytimg.com/vi/${p.media.find(m => m.type === 'youtube').id}/hqdefault.jpg` : undefined);
    const title = `${p.title || '이야기'} · ${p.author?.nickname || '이웃'}`;
    return { title, description: p.caption?.slice(0, 120), openGraph: { title, description: p.caption?.slice(0, 120), images: img ? [img] : [] } };
  } catch { return { title: '말하면 영상' }; }
}

export default async function Page({ params }) {
  const { id } = await params;
  return <PostView id={id} />;
}
