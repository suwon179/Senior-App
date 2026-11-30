'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import Shell, { Avatar } from '@/components/Shell';
import Feed from '@/components/Feed';
import { useUser, fetchProfile, follow } from '@/lib/supa';

export default function Profile({ params }) {
  const { id } = use(params);
  const { user, loading } = useUser();
  const [p, setP] = useState(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => { if (!loading) fetchProfile(id, user?.id).then(x => (x ? setP(x) : setMissing(true))).catch(() => setMissing(true)); }, [id, user, loading]);
  const toggle = async () => {
    if (!user) return (location.href = `/login?next=/u/${id}`);
    const on = !p.iFollow;
    setP(x => ({ ...x, iFollow: on, followers: x.followers + (on ? 1 : -1) }));
    const { error } = await follow(user.id, id, on);
    if (error) setP(x => ({ ...x, iFollow: !on, followers: x.followers + (on ? -1 : 1) }));
  };
  if (missing) return <Shell><p className="wrap band">이웃을 찾을 수 없어요.</p></Shell>;
  if (!p) return <Shell><p className="wrap band note">불러오는 중…</p></Shell>;
  const mine = user?.id === id;
  return (
    <Shell>
      <div className="wrap feedwrap">
        <section className="profile">
          <Avatar p={p} size={96} />
          <div>
            <h1>{p.nickname}</h1>
            {p.bio && <p className="pre">{p.bio}</p>}
            <ul className="stats"><li><b>{p.posts}</b>이야기</li><li><b>{p.followers}</b>이웃</li><li><b>{p.following}</b>관심 이웃</li></ul>
            {mine ? <Link className="btn" href="/me">내 정보 고치기</Link>
              : <button className={'btn' + (p.iFollow ? '' : ' fill')} onClick={toggle}>{p.iFollow ? '이웃 끊기' : '이웃 맺기'}</button>}
          </div>
        </section>
        <Feed mode={`user:${id}`} me={user?.id} empty={<div className="empty-feed"><p>아직 올린 이야기가 없어요.</p>{mine && <Link className="big hot" href="/make">첫 이야기 만들기</Link>}</div>} />
      </div>
    </Shell>
  );
}
