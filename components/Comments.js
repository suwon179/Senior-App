'use client';
// 댓글: 손으로 쓰거나, 마이크 버튼을 눌러 "말로" 달 수 있어요
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Avatar } from './Shell';
import { fetchComments, addComment, deleteComment, timeAgo } from '@/lib/supa';
import { useSpeech } from '@/lib/speech';

export default function Comments({ post, me, onCount }) {
  const [list, setList] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const onFinal = useCallback((t) => setText(x => (x ? x + ' ' : '') + t), []);
  const speech = useSpeech({ onFinal, serverStt: false });

  useEffect(() => { fetchComments(post.id).then(setList).catch(() => setList([])); }, [post.id]);
  const send = async (e) => {
    e.preventDefault();
    const body = text.trim(); if (!body || busy) return;
    speech.stop(); setBusy(true); setErr('');
    const { data, error } = await addComment(post.id, me, body);
    setBusy(false);
    if (error) return setErr('댓글을 달지 못했어요');
    const n = [...(list || []), data]; setList(n); setText(''); onCount?.(n.length);
  };
  const del = async (id) => { const { error } = await deleteComment(id); if (!error) { const n = list.filter(c => c.id !== id); setList(n); onCount?.(n.length); } };

  return (
    <div className="comments">
      {list === null ? <p className="note">댓글 불러오는 중…</p> : list.length === 0 ? <p className="note">첫 댓글을 남겨 주세요.</p> : (
        <ul>{list.map(c => (
          <li key={c.id}><Link href={`/u/${c.user_id}`}><Avatar p={c.author} size={34} /></Link>
            <div><b>{c.author?.nickname || '이웃'}</b> <small>{timeAgo(c.created_at)}</small><p className="pre">{c.body}</p>
              {(me === c.user_id || me === post.user_id) && <button className="link" onClick={() => del(c.id)}>지우기</button>}</div>
          </li>))}</ul>
      )}
      {me ? (
        <form className="cform" onSubmit={send}>
          {speech.mode === 'web' && <button type="button" className={'cmic' + (speech.listening ? ' live' : '')} onClick={() => (speech.listening ? speech.stop() : speech.start())} aria-label={speech.listening ? '말하기 멈추기' : '말로 댓글 달기'}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg></button>}
          <input value={speech.listening && speech.interim ? `${text} ${speech.interim}` : text} onChange={e => setText(e.target.value)} placeholder={speech.listening ? '듣고 있어요…' : '댓글을 쓰거나 마이크를 누르세요'} maxLength={500} aria-label="댓글" />
          <button className="btn fill" disabled={busy || !text.trim()}>올리기</button>
        </form>
      ) : <p className="note"><Link href="/login">로그인</Link>하면 댓글을 달 수 있어요.</p>}
      {err && <p className="note err">{err}</p>}
    </div>
  );
}
