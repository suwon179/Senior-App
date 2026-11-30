'use client';
import { useState } from 'react';
import Shell from '@/components/Shell';
import { login, platformOn } from '@/lib/supa';

const PROVIDERS = (process.env.NEXT_PUBLIC_LOGIN_PROVIDERS || 'kakao,google').split(',').map(s => s.trim()).filter(Boolean);
const LABEL = { kakao: '카카오로 시작하기', google: '구글로 시작하기', naver: '네이버로 시작하기' };

export default function Login() {
  const [err, setErr] = useState('');
  const next = typeof window !== 'undefined' ? new URLSearchParams(location.search).get('next') || '/' : '/';
  const go = async (p) => { setErr(''); const { error } = await login(p, next.startsWith('/') ? next : '/'); if (error) setErr('로그인을 시작하지 못했어요: ' + error.message); };
  return (
    <Shell>
      <div className="wrap band login">
        <h1 className="hero">반가워요!</h1>
        <p>버튼 하나로 바로 시작할 수 있어요. 비밀번호는 필요 없어요.</p>
        {!platformOn && <p className="status err">관리자 설정(Supabase)이 아직 안 되어 있어요.</p>}
        <div className="login-btns">
          {PROVIDERS.map(p => <button key={p} className={'big login-' + p} onClick={() => go(p)} disabled={!platformOn}>{LABEL[p] || p}</button>)}
        </div>
        {err && <p className="status err">{err}</p>}
        <p className="note">로그인하면 <a href="/terms">이용약관</a>과 <a href="/privacy">개인정보처리방침</a>에 동의하는 것으로 봐요. 닉네임과 프로필 사진만 받아요.</p>
      </div>
    </Shell>
  );
}
