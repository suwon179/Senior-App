'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Shell, { Avatar } from '@/components/Shell';
import { useUser, fetchAlerts, timeAgo } from '@/lib/supa';

export default function Alerts() {
  const { user, loading } = useUser();
  const [list, setList] = useState(null);
  useEffect(() => { if (user) fetchAlerts(user.id).then(setList).catch(() => setList([])); }, [user]);
  return (
    <Shell title="알림">
      <div className="wrap feedwrap">
        {!loading && !user && <div className="band"><p>로그인하면 내 이야기에 달린 좋아요·댓글을 볼 수 있어요.</p><Link className="big hot" href="/login?next=/alerts">로그인</Link></div>}
        {user && list === null && <p className="note band">불러오는 중…</p>}
        {user && list?.length === 0 && <p className="note band">아직 알림이 없어요.</p>}
        {list?.length > 0 && <ul className="alerts">{list.map((a, i) => (
          <li key={i}>
            <Link href={`/u/${a.author?.id}`}><Avatar p={a.author} size={48} /></Link>
            <div>
              <p><b>{a.author?.nickname || '이웃'}</b>님이 {a.type === 'like' ? <>내 이야기 <Link href={`/p/${a.post_id}`}>「{a.postTitle || '이야기'}」</Link>를 좋아해요</>
                : a.type === 'comment' ? <><Link href={`/p/${a.post_id}`}>「{a.postTitle || '이야기'}」</Link>에 댓글을 달았어요: “{a.body.slice(0, 60)}”</>
                : <>이웃을 맺었어요</>}</p>
              <small>{timeAgo(a.created_at)}</small>
            </div>
          </li>))}</ul>}
      </div>
    </Shell>
  );
}
