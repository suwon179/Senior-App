'use client';
// 피드의 게시물 한 장: 영상(유튜브/파일) · 사진 여러 장 · 블로그 글 + 좋아요·댓글·공유·신고
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from './Shell';
import Comments from './Comments';
import { toggleLike, deletePost, reportPost, timeAgo } from '@/lib/supa';
import { say } from '@/lib/speech';

const Heart = ({ on }) => <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.3C1 8 3.4 4.5 7 4.5c2 0 3.4 1 5 3 1.6-2 3-3 5-3 3.6 0 6 3.5 4.5 7.2C19.5 16.4 12 21 12 21z" fill={on ? '#e4572e' : 'none'} stroke={on ? '#e4572e' : 'currentColor'} strokeWidth="2" /></svg>;

function VideoMedia({ m }) {
  const ref = useRef(null);
  const [muted, setMuted] = useState(true);
  useEffect(() => { // 화면에 보이면 소리 없이 자동 재생, 벗어나면 멈춤
    const v = ref.current; if (!v) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && e.intersectionRatio > 0.6) v.play().catch(() => {}); else v.pause(); }, { threshold: [0, 0.6, 1] });
    io.observe(v); return () => io.disconnect();
  }, []);
  if (m.type === 'youtube') return <div className="media vid"><iframe src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(m.id)}?playsinline=1&rel=0`} title="영상" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" /></div>;
  return (
    <div className="media vid">
      <video ref={ref} src={m.url} poster={m.poster || undefined} muted={muted} loop playsInline preload="metadata" onClick={() => setMuted(x => !x)} />
      <button className="soundbtn" onClick={() => { setMuted(x => !x); ref.current?.play().catch(() => {}); }}>{muted ? '소리 켜기' : '소리 끄기'}</button>
    </div>
  );
}

function Images({ list }) {
  const ref = useRef(null);
  const [i, setI] = useState(0);
  const go = (n) => { const el = ref.current; if (!el) return; const k = Math.max(0, Math.min(list.length - 1, n)); el.children[k]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' }); };
  return (
    <div className="media imgs">
      <div className="slides" ref={ref} onScroll={e => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} tabIndex={0}
        onKeyDown={e => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); }}>
        {list.map((m, k) => <img key={k} src={m.url} alt={`${k + 1}번째 사진`} loading="lazy" />)}
      </div>
      {list.length > 1 && <>
        <button className="nav prev" onClick={() => go(i - 1)} disabled={i === 0} aria-label="이전 사진">‹</button>
        <button className="nav next" onClick={() => go(i + 1)} disabled={i >= list.length - 1} aria-label="다음 사진">›</button>
        <div className="dots" aria-hidden="true">{list.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
        <span className="count">{i + 1} / {list.length}</span>
      </>}
    </div>
  );
}

function Blog({ post, full }) {
  const b = post.body || {};
  const cover = post.media?.[0];
  return (
    <div className="blogpost">
      {cover && <img className="bcover" src={cover.url} alt="" loading="lazy" />}
      <h3>{post.title}</h3>
      <p className="pre">{b.intro}</p>
      {full ? (b.sections || []).map((s, i) => (
        <section key={i}><h4>{s.heading}</h4>{s.image && <img src={s.image} alt="" loading="lazy" />}<p className="pre">{s.body}</p></section>
      )).concat(<p key="o" className="pre">{b.outro}</p>) : <Link href={`/p/${post.id}`} className="more">글 전체 보기 ›</Link>}
    </div>
  );
}

export default function PostCard({ post: initial, me, full = false, onDeleted }) {
  const [post, setPost] = useState(initial);
  const [open, setOpen] = useState(full);
  const [menu, setMenu] = useState(false);
  const [flash, setFlash] = useState('');
  const a = post.author || {};
  const mine = me && me === post.user_id;
  const vids = (post.media || []).filter(m => m.type === 'video' || m.type === 'youtube');
  const imgs = (post.media || []).filter(m => m.type === 'image');
  const note = (t) => { setFlash(t); setTimeout(() => setFlash(''), 2200); };

  const like = async () => {
    if (!me) return note('좋아요는 로그인 후에 누를 수 있어요');
    const was = post.liked;
    setPost(p => ({ ...p, liked: !was, like_count: p.like_count + (was ? -1 : 1) }));
    try { await toggleLike({ ...post, liked: was }, me); } catch { setPost(p => ({ ...p, liked: was, like_count: p.like_count + (was ? 1 : -1) })); }
  };
  const share = async () => {
    const url = `${location.origin}/p/${post.id}`;
    try { if (navigator.share) await navigator.share({ title: post.title || '말하면 영상', text: post.caption.slice(0, 80), url }); else { await navigator.clipboard.writeText(url); note('주소를 복사했어요. 카톡에 붙여넣어 보내세요'); } } catch {}
  };
  const report = async () => {
    setMenu(false);
    if (!me) return note('신고는 로그인 후에 할 수 있어요');
    const { error } = await reportPost(post.id, me, '부적절한 게시물');
    note(error ? (error.code === '23505' ? '이미 신고하셨어요' : '신고하지 못했어요') : '신고했어요. 확인 후 조치할게요');
  };
  const remove = async () => {
    setMenu(false);
    if (!window.confirm('이 게시물을 지울까요? 되돌릴 수 없어요.')) return;
    const { error } = await deletePost(post.id);
    if (error) note('지우지 못했어요'); else onDeleted?.(post.id);
  };
  const readAloud = () => say([post.title, post.caption, post.body?.intro].filter(Boolean).join('. ').slice(0, 1500));

  return (
    <article className="post">
      <header className="post-h">
        <Link href={`/u/${post.user_id}`} className="who"><Avatar p={a} /><span><b>{a.nickname || '이웃'}</b><small>{timeAgo(post.created_at)}</small></span></Link>
        <button className="more-btn" aria-label="더보기" aria-expanded={menu} onClick={() => setMenu(m => !m)}>⋯</button>
        {menu && <div className="menu" role="menu">
          <button role="menuitem" onClick={share}>주소 복사·공유</button>
          {mine ? <button role="menuitem" className="danger" onClick={remove}>게시물 지우기</button> : <button role="menuitem" className="danger" onClick={report}>신고하기</button>}
        </div>}
      </header>

      {post.kind === 'video' && vids[0] && <VideoMedia m={vids[0]} />}
      {post.kind === 'images' && imgs.length > 0 && <Images list={imgs} />}
      {post.kind === 'text' && <Blog post={post} full={full} />}

      <div className="actions">
        <button className={'act' + (post.liked ? ' on' : '')} onClick={like} aria-pressed={post.liked}><Heart on={post.liked} /><span>좋아요 {post.like_count > 0 && post.like_count}</span></button>
        <button className="act" onClick={() => setOpen(o => !o)} aria-expanded={open}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg><span>댓글 {post.comment_count > 0 && post.comment_count}</span></button>
        <button className="act" onClick={share}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 4v12M7 9l5-5 5 5M5 14v6h14v-6" /></svg><span>보내기</span></button>
        <button className="act" onClick={readAloud}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></svg><span>읽어주기</span></button>
      </div>
      {flash && <p className="flash" role="status">{flash}</p>}
      {post.kind !== 'text' && (post.title || post.caption) && <div className="cap">{post.title && <b>{post.title} </b>}<span className="pre">{post.caption}</span></div>}
      {post.tags?.length > 0 && <p className="tags">{post.tags.slice(0, 10).map(t => '#' + t).join(' ')}</p>}
      {open && <Comments post={post} me={me} onCount={n => setPost(p => ({ ...p, comment_count: n }))} />}
    </article>
  );
}
