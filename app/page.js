'use client';
import Link from 'next/link';
import { useState } from 'react';
import Shell from '@/components/Shell';
import Feed from '@/components/Feed';
import { useUser, platformOn } from '@/lib/supa';

export default function Home() {
  const { user, loading } = useUser();
  const [mode, setMode] = useState('all');
  if (!platformOn) return (
    <Shell><div className="wrap band center">
      <h1 className="hero">말하면 영상이 됩니다</h1>
      <p>이야기만 들려주시면 영상·카드뉴스·블로그 글을 만들어 드려요.</p>
      <Link className="big hot" href="/make">지금 만들기</Link>
      <p className="note">관리자 안내: Supabase를 연결하면 이 화면이 이웃들의 이야기 피드로 바뀝니다 (DEPLOY.md 2단계).</p>
    </div></Shell>
  );
  return (
    <Shell>
      <div className="wrap feedwrap">
        <Link href="/make" className="makebar"><span className="mic-dot" aria-hidden="true" />말로 이야기 들려주기 — 영상으로 만들어 드려요</Link>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'all'} onClick={() => setMode('all')}>모든 이야기</button>
          <button role="tab" aria-selected={mode === 'following'} onClick={() => setMode('following')} disabled={!user}>이웃 소식</button>
        </div>
        {!loading && <Feed mode={mode} me={user?.id} empty={mode === 'following' ? <p className="note center">이웃을 맺으면 이웃의 이야기가 여기에 모여요.</p> : null} />}
      </div>
    </Shell>
  );
}
