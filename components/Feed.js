'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import PostCard from './PostCard';
import AdSlot from './AdSlot';
import { fetchFeed } from '@/lib/supa';

/** 게시물 목록 (밑으로 내리면 저절로 더 불러옴) · 다섯 개마다 광고 자리 */
export default function Feed({ mode = 'all', me, empty }) {
  const [posts, setPosts] = useState([]);
  const [more, setMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const end = useRef(null), state = useRef({});
  state.current = { posts, more, loading };

  const load = useCallback(async (reset) => {
    const s = state.current; if (s.loading || (!reset && !s.more)) return;
    setLoading(true); setErr('');
    try {
      const before = reset ? undefined : s.posts.at(-1)?.created_at;
      const r = await fetchFeed({ mode, before });
      setPosts(p => (reset ? r.posts : [...p, ...r.posts])); setMore(r.more);
    } catch (e) { setErr('불러오지 못했어요. 인터넷을 확인해 주세요.'); }
    setLoading(false);
  }, [mode]);
  useEffect(() => { setPosts([]); setMore(true); load(true); }, [mode, me, load]);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && load(false), { rootMargin: '600px' });
    if (end.current) io.observe(end.current); return () => io.disconnect();
  }, [load]);

  return (
    <div className="feed">
      {posts.map((p, i) => (
        <div key={p.id}>
          <PostCard post={p} me={me} onDeleted={id => setPosts(x => x.filter(y => y.id !== id))} />
          {i % 5 === 4 && <AdSlot name="feed" size="320×250" />}
        </div>
      ))}
      {!loading && !posts.length && !err && (empty || <div className="empty-feed"><p>아직 올라온 이야기가 없어요.</p><Link className="big hot" href="/make">첫 이야기 만들기</Link></div>)}
      {err && <p className="status err">{err} <button className="link" onClick={() => load(true)}>다시 불러오기</button></p>}
      <div ref={end} className="feed-end">{loading ? '불러오는 중…' : more ? '' : posts.length ? '여기까지예요' : ''}</div>
    </div>
  );
}
