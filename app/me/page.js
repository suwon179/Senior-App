'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Shell, { Avatar } from '@/components/Shell';
import { useUser, updateProfile, logout, sb } from '@/lib/supa';

export default function Me() {
  const { user, profile, loading } = useUser();
  const [v, setV] = useState({ nickname: '', bio: '' });
  const [msg, setMsg] = useState('');
  useEffect(() => { if (profile) setV({ nickname: profile.nickname || '', bio: profile.bio || '' }); }, [profile]);
  if (!loading && !user) return <Shell title="내 정보"><div className="wrap band"><Link className="big hot" href="/login?next=/me">로그인</Link></div></Shell>;
  if (!profile) return <Shell title="내 정보"><p className="wrap band note">불러오는 중…</p></Shell>;

  const save = async (e) => {
    e.preventDefault();
    const nickname = v.nickname.trim().slice(0, 20);
    if (!nickname) return setMsg('닉네임을 적어 주세요');
    const { error } = await updateProfile(user.id, { nickname, bio: v.bio.slice(0, 150) });
    setMsg(error ? '저장하지 못했어요' : '저장했어요');
  };
  const photo = async (f) => {
    if (!f) return;
    // 휴대폰 사진은 커서 400px로 줄여 올립니다 (무료 저장 공간 아끼기)
    const img = await createImageBitmap(f); const c = document.createElement('canvas'); const s = 400 / Math.max(img.width, img.height); c.width = img.width * Math.min(1, s); c.height = img.height * Math.min(1, s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
    const path = `${user.id}/avatar-${Date.now()}.jpg`;
    const { error } = await sb().storage.from('media').upload(path, blob, { contentType: 'image/jpeg' });
    if (error) return setMsg('사진을 올리지 못했어요');
    await updateProfile(user.id, { avatar_url: sb().storage.from('media').getPublicUrl(path).data.publicUrl });
    location.reload();
  };
  const leave = async () => {
    if (!window.confirm('정말 탈퇴할까요? 내 이야기·댓글·사진이 모두 지워지고 되돌릴 수 없어요.')) return;
    const { data: { session } } = await sb().auth.getSession();
    const r = await fetch('/api/account/delete', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } });
    if (!r.ok) return setMsg('탈퇴하지 못했어요. 잠시 뒤 다시 해 주세요.');
    await logout(); location.href = '/';
  };
  return (
    <Shell title="내 정보">
      <div className="wrap band">
        <form className="card" onSubmit={save}>
          <div className="row" style={{ alignItems: 'center' }}><Avatar p={profile} size={80} /><label className="btn file">사진 바꾸기<input type="file" accept="image/*" onChange={e => photo(e.target.files[0])} /></label></div>
          <h3>닉네임</h3><input className="full" value={v.nickname} maxLength={20} onChange={e => setV(x => ({ ...x, nickname: e.target.value }))} />
          <h3>한 줄 소개</h3><textarea className="short" value={v.bio} maxLength={150} onChange={e => setV(x => ({ ...x, bio: e.target.value }))} placeholder="예) 손주 넷 둔 부산 할머니, 된장찌개 전문" />
          <button className="big hot">저장하기</button>
          {msg && <p className="note" role="status">{msg}</p>}
        </form>
        <div className="row"><Link className="btn" href={`/u/${user.id}`}>내 이야기 보기</Link><button className="btn" onClick={() => logout().then(() => (location.href = '/'))}>로그아웃</button></div>
        <p className="note" style={{ marginTop: 40 }}><button className="link danger" onClick={leave}>회원 탈퇴</button></p>
      </div>
    </Shell>
  );
}
