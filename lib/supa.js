'use client';
// 우리 앱 안의 SNS — Supabase(로그인·데이터베이스·사진/영상 저장소) 연결
import { createClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const platformOn = !!(URL_ && KEY);

let client = null;
export function sb() {
  if (!platformOn) return null;
  if (!client) client = createClient(URL_, KEY, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true, autoRefreshToken: true } });
  return client;
}

/* ── 로그인 ── */
export function useUser() {
  const [state, setState] = useState({ user: null, profile: null, loading: platformOn });
  useEffect(() => {
    const s = sb(); if (!s) return;
    let live = true;
    const load = async (user) => {
      if (!user) return live && setState({ user: null, profile: null, loading: false });
      const { data } = await s.from('profiles').select('*').eq('id', user.id).maybeSingle();
      live && setState({ user, profile: data, loading: false });
    };
    s.auth.getSession().then(({ data }) => load(data.session?.user || null));
    const { data: sub } = s.auth.onAuthStateChange((_e, session) => load(session?.user || null));
    return () => { live = false; sub.subscription.unsubscribe(); };
  }, []);
  return state;
}
export function login(provider, next = '/') {
  return sb().auth.signInWithOAuth({ provider, options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
}
export const logout = () => sb().auth.signOut();

/* ── 게시물 ── */
const POST_SELECT = '*, author:profiles!posts_user_id_fkey(id, nickname, avatar_url)';
const PAGE = 8;

async function withMyLikes(posts) {
  const s = sb(); const { data: { session } } = await s.auth.getSession();
  if (!session || !posts.length) return posts.map(p => ({ ...p, liked: false }));
  const { data } = await s.from('likes').select('post_id').eq('user_id', session.user.id).in('post_id', posts.map(p => p.id));
  const set = new Set((data || []).map(x => x.post_id));
  return posts.map(p => ({ ...p, liked: set.has(p.id) }));
}

/** 피드: mode = 'all' | 'following' | 'user:<id>' · before = 마지막 게시물 시각(더 보기) */
export async function fetchFeed({ mode = 'all', before } = {}) {
  const s = sb();
  let q = s.from('posts').select(POST_SELECT).order('created_at', { ascending: false }).limit(PAGE);
  if (before) q = q.lt('created_at', before);
  if (mode === 'following') {
    const { data: { session } } = await s.auth.getSession();
    if (!session) return { posts: [], more: false };
    const { data: f } = await s.from('follows').select('following_id').eq('follower_id', session.user.id);
    const ids = [session.user.id, ...(f || []).map(x => x.following_id)];
    q = q.in('user_id', ids);
  } else if (mode.startsWith('user:')) q = q.eq('user_id', mode.slice(5));
  const { data, error } = await q;
  if (error) throw error;
  return { posts: await withMyLikes(data || []), more: (data || []).length === PAGE };
}
export async function fetchPost(id) {
  const { data, error } = await sb().from('posts').select(POST_SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? (await withMyLikes([data]))[0] : null;
}

export async function toggleLike(post, uid) {
  const s = sb();
  if (post.liked) await s.from('likes').delete().eq('user_id', uid).eq('post_id', post.id);
  else await s.from('likes').insert({ user_id: uid, post_id: post.id });
}
export const deletePost = (id) => sb().from('posts').delete().eq('id', id);
export const reportPost = (id, uid, reason) => sb().from('reports').insert({ post_id: id, user_id: uid, reason: String(reason || '').slice(0, 300) });

/* ── 댓글 ── */
export async function fetchComments(postId) {
  const { data } = await sb().from('comments').select('id, body, created_at, user_id, author:profiles(id, nickname, avatar_url)').eq('post_id', postId).order('created_at').limit(200);
  return data || [];
}
export const addComment = (postId, uid, body) => sb().from('comments').insert({ post_id: postId, user_id: uid, body: body.slice(0, 500) }).select('id, body, created_at, user_id, author:profiles(id, nickname, avatar_url)').single();
export const deleteComment = (id) => sb().from('comments').delete().eq('id', id);

/* ── 프로필·팔로우 ── */
export async function fetchProfile(id, me) {
  const s = sb();
  const [{ data: p }, { count: followers }, { count: following }, { count: posts }, mine] = await Promise.all([
    s.from('profiles').select('*').eq('id', id).maybeSingle(),
    s.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', id),
    s.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', id),
    s.from('posts').select('*', { count: 'exact', head: true }).eq('user_id', id),
    me ? s.from('follows').select('follower_id').eq('follower_id', me).eq('following_id', id).maybeSingle() : Promise.resolve({ data: null })
  ]);
  return p ? { ...p, followers: followers || 0, following: following || 0, posts: posts || 0, iFollow: !!mine.data } : null;
}
export const follow = (me, id, on) => (on ? sb().from('follows').insert({ follower_id: me, following_id: id }) : sb().from('follows').delete().eq('follower_id', me).eq('following_id', id));
export const updateProfile = (id, v) => sb().from('profiles').update(v).eq('id', id);

/* ── 알림: 내 게시물에 달린 좋아요·댓글 ── */
export async function fetchAlerts(uid) {
  const s = sb();
  const { data: mine } = await s.from('posts').select('id, title, caption').eq('user_id', uid).order('created_at', { ascending: false }).limit(50);
  const ids = (mine || []).map(p => p.id);
  if (!ids.length) return [];
  const [{ data: l }, { data: c }, { data: f }] = await Promise.all([
    s.from('likes').select('created_at, post_id, author:profiles(id, nickname, avatar_url)').in('post_id', ids).neq('user_id', uid).order('created_at', { ascending: false }).limit(40),
    s.from('comments').select('created_at, post_id, body, author:profiles(id, nickname, avatar_url)').in('post_id', ids).neq('user_id', uid).order('created_at', { ascending: false }).limit(40),
    s.from('follows').select('created_at, author:profiles!follows_follower_id_fkey(id, nickname, avatar_url)').eq('following_id', uid).order('created_at', { ascending: false }).limit(20)
  ]);
  const title = Object.fromEntries((mine || []).map(p => [p.id, p.title || p.caption.slice(0, 20)]));
  return [...(l || []).map(x => ({ ...x, type: 'like', postTitle: title[x.post_id] })), ...(c || []).map(x => ({ ...x, type: 'comment', postTitle: title[x.post_id] })), ...(f || []).map(x => ({ ...x, type: 'follow' }))]
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 60);
}

/* ── 올리기: 파일 → 저장소 → 게시물 ── */
async function putFile(uid, blob, ext) {
  const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb().storage.from('media').upload(path, blob, { contentType: blob.type || (ext === 'mp4' ? 'video/mp4' : 'image/jpeg'), upsert: false });
  if (error) throw new Error(error.message.includes('exceeded') ? '파일이 너무 커요 (50MB 이하)' : '파일을 올리지 못했어요: ' + error.message);
  return sb().storage.from('media').getPublicUrl(path).data.publicUrl;
}

/**
 * 게시물 만들기
 *  video:  { kind:'video', video: Blob, poster?: Blob, title, caption, tags }
 *  images: { kind:'images', images: Blob[], title, caption, tags }
 *  text:   { kind:'text', title, caption, body:{intro,sections,outro}, images?: Blob[] (대표사진 + 소제목별) , tags }
 */
export async function createPost(uid, p, onStep) {
  const media = [];
  if (p.kind === 'video' && p.youtubeId) {
    media.push({ type: 'youtube', id: p.youtubeId }); // 유튜브에 올라간 영상은 저장 공간을 쓰지 않고 그대로 보여줌 (무료)
  } else if (p.kind === 'video') {
    if (p.video.size > 45 * 1024 * 1024) throw new Error('영상이 너무 커요 (45MB 이하)');
    onStep?.('영상을 올리는 중이에요…');
    const url = await putFile(uid, p.video, p.video.type.includes('mp4') ? 'mp4' : 'webm');
    media.push({ type: 'video', url, poster: p.poster ? await putFile(uid, p.poster, 'jpg') : null });
  }
  const imgs = p.images || [];
  for (let i = 0; i < imgs.length; i++) { onStep?.(`사진 올리는 중… (${i + 1}/${imgs.length})`); media.push({ type: 'image', url: await putFile(uid, imgs[i], 'jpg') }); }
  let body = p.body || null;
  if (p.kind === 'text' && body) body = { ...body, sections: body.sections.map((s, i) => ({ ...s, image: media[i + 1]?.url || null })) };
  const { data, error } = await sb().from('posts').insert({
    user_id: uid, kind: p.kind, title: (p.title || '').slice(0, 80), caption: (p.caption || '').slice(0, 2200),
    media, body, tags: (p.tags || []).map(t => String(t).replace(/^#/, '').slice(0, 30)).slice(0, 20)
  }).select('id').single();
  if (error) throw new Error('게시물을 만들지 못했어요: ' + error.message);
  return data.id;
}

export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return '방금'; if (s < 3600) return `${Math.floor(s / 60)}분 전`; if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}일 전`;
  return new Date(iso).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
}
