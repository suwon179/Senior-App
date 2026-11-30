'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Shell from '@/components/Shell';
import PostCard from '@/components/PostCard';
import AdSlot from '@/components/AdSlot';
import { useUser, fetchPost } from '@/lib/supa';

export default function PostView({ id }) {
  const { user, loading } = useUser();
  const [post, setPost] = useState(undefined);
  useEffect(() => { if (!loading) fetchPost(id).then(setPost).catch(() => setPost(null)); }, [id, loading, user]);
  return (
    <Shell>
      <div className="wrap feedwrap">
        {post === undefined ? <p className="note band">불러오는 중…</p>
          : post === null ? <div className="band"><p>지워졌거나 볼 수 없는 이야기예요.</p><Link href="/" className="btn">홈으로</Link></div>
          : <><PostCard post={post} me={user?.id} full onDeleted={() => (location.href = '/')} /><AdSlot name="done" size="320×250" /></>}
      </div>
    </Shell>
  );
}
