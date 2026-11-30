'use client';
// 우리 앱의 틀: 위쪽 제목줄 + 아래쪽 큰 버튼 4개 (홈 · 만들기 · 알림 · 내 정보)
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser, platformOn } from '@/lib/supa';

const I = {
  home: <path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" />,
  make: <path d="M12 5v14M5 12h14" />,
  bell: <path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20h4" />,
  me: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>
};
export const Icon = ({ n, size = 28 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[n]}</svg>;

export function Avatar({ p, size = 44 }) {
  const name = p?.nickname || '이웃';
  return p?.avatar_url
    ? <img className="avatar" src={p.avatar_url} alt="" width={size} height={size} style={{ width: size, height: size }} referrerPolicy="no-referrer" />
    : <span className="avatar ph" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden="true">{name.slice(0, 1)}</span>;
}

export default function Shell({ children, title }) {
  const path = usePathname();
  const { user, profile } = useUser();
  const tab = (href, n, label) => {
    const on = href === '/' ? path === '/' : path.startsWith(href);
    return <Link href={href} className={'tab' + (on ? ' on' : '') + (n === 'make' ? ' make' : '')} aria-current={on ? 'page' : undefined}><Icon n={n} /><span>{label}</span></Link>;
  };
  return (
    <div className="shell">
      <header className="appbar">
        <Link href="/" className="brand">말하면 영상</Link>
        {title && <h1 className="apptitle">{title}</h1>}
        {platformOn && (user
          ? <Link href={`/u/${user.id}`} className="me-chip"><Avatar p={profile} size={36} /><span>{profile?.nickname || '내 정보'}</span></Link>
          : <Link href="/login" className="btn fill small">로그인</Link>)}
      </header>
      <main className="appmain">{children}</main>
      <nav className="bottomnav" aria-label="메뉴">
        {tab('/', 'home', '홈')}
        {tab('/make', 'make', '만들기')}
        {tab('/alerts', 'bell', '알림')}
        {tab(user ? `/u/${user.id}` : '/login', 'me', '내 정보')}
      </nav>
    </div>
  );
}
