'use client';
import { useEffect, useState } from 'react';
import { sb } from '@/lib/supa';

// 카카오·구글 로그인에서 돌아오는 곳: 받은 코드를 로그인 정보로 바꾼 뒤 원래 보던 화면으로
export default function Callback() {
  const [msg, setMsg] = useState('로그인하는 중이에요…');
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const next = (q.get('next') || '/').startsWith('/') ? q.get('next') || '/' : '/';
    if (q.get('error')) { setMsg('로그인을 하지 못했어요: ' + (q.get('error_description') || q.get('error'))); return; }
    const s = sb(); if (!s) return;
    const done = () => location.replace(next);
    const { data: sub } = s.auth.onAuthStateChange((e, session) => { if (session) done(); });
    s.auth.getSession().then(({ data }) => { if (data.session) done(); });
    const t = setTimeout(() => setMsg('로그인이 오래 걸려요. 다시 시도해 주세요.'), 12000);
    return () => { clearTimeout(t); sub.subscription.unsubscribe(); };
  }, []);
  return <main className="wrap band center"><p className="hero" style={{ fontSize: 24 }}>{msg}</p><a href="/login" className="btn">로그인 화면으로</a></main>;
}
