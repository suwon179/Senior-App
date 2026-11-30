-- ════════════════════════════════════════════════════════════════
-- 말하면 영상 스튜디오 — 우리 앱 안의 SNS(피드·좋아요·댓글·팔로우·신고) 데이터베이스
-- Supabase 대시보드 → SQL Editor → 이 파일 전체를 붙여넣고 Run (한 번만)
-- ════════════════════════════════════════════════════════════════

-- 1) 프로필: 로그인하면 자동으로 만들어집니다
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text not null default '이웃' check (char_length(nickname) between 1 and 20),
  avatar_url text,
  bio text not null default '' check (char_length(bio) <= 150),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nickname, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data->>'nickname', new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', '이웃'), 20),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture')
  ) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- 2) 게시물: video(영상) / images(사진 여러 장·카드뉴스) / text(블로그 글)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('video', 'images', 'text')),
  title text not null default '' check (char_length(title) <= 80),
  caption text not null default '' check (char_length(caption) <= 2200),
  media jsonb not null default '[]',      -- [{url, type:'video'|'image', poster?}]
  body jsonb,                             -- 블로그 글: {intro, sections:[{heading, body, image?}], outro}
  tags text[] not null default '{}',
  like_count int not null default 0,
  comment_count int not null default 0,
  report_count int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_user_idx on public.posts (user_id, created_at desc);

-- 3) 좋아요 · 댓글 · 팔로우 · 신고
create table if not exists public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

-- 4) 숫자 자동 계산 (좋아요·댓글 수) + 신고 5번이면 자동 숨김
create or replace function public.bump_counts() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'likes' then
    update posts set like_count = greatest(0, like_count + (case when tg_op = 'INSERT' then 1 else -1 end))
      where id = coalesce(new.post_id, old.post_id);
  elsif tg_table_name = 'comments' then
    update posts set comment_count = greatest(0, comment_count + (case when tg_op = 'INSERT' then 1 else -1 end))
      where id = coalesce(new.post_id, old.post_id);
  elsif tg_table_name = 'reports' then
    update posts set report_count = report_count + 1, hidden = (report_count + 1 >= 5) or hidden where id = new.post_id;
  end if;
  return null;
end $$;
drop trigger if exists likes_count on public.likes;
create trigger likes_count after insert or delete on public.likes for each row execute function public.bump_counts();
drop trigger if exists comments_count on public.comments;
create trigger comments_count after insert or delete on public.comments for each row execute function public.bump_counts();
drop trigger if exists reports_count on public.reports;
create trigger reports_count after insert on public.reports for each row execute function public.bump_counts();

-- 5) 보안 규칙 (RLS): 누구나 보기, 내 것만 쓰기·지우기
alter table public.profiles enable row level security;
alter table public.posts    enable row level security;
alter table public.likes    enable row level security;
alter table public.comments enable row level security;
alter table public.follows  enable row level security;
alter table public.reports  enable row level security;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select is_admin from profiles where id = auth.uid()), false) $$;

drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (true);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "posts read" on public.posts;
create policy "posts read" on public.posts for select using (not hidden or auth.uid() = user_id or public.is_admin());
drop policy if exists "posts insert own" on public.posts;
create policy "posts insert own" on public.posts for insert with check (auth.uid() = user_id);
drop policy if exists "posts update own" on public.posts;
create policy "posts update own" on public.posts for update using (auth.uid() = user_id or public.is_admin());
drop policy if exists "posts delete own" on public.posts;
create policy "posts delete own" on public.posts for delete using (auth.uid() = user_id or public.is_admin());

drop policy if exists "likes read" on public.likes;
create policy "likes read" on public.likes for select using (true);
drop policy if exists "likes write own" on public.likes;
create policy "likes write own" on public.likes for insert with check (auth.uid() = user_id);
drop policy if exists "likes delete own" on public.likes;
create policy "likes delete own" on public.likes for delete using (auth.uid() = user_id);

drop policy if exists "comments read" on public.comments;
create policy "comments read" on public.comments for select using (true);
drop policy if exists "comments write own" on public.comments;
create policy "comments write own" on public.comments for insert with check (auth.uid() = user_id);
drop policy if exists "comments delete" on public.comments;
create policy "comments delete" on public.comments for delete using (
  auth.uid() = user_id or public.is_admin() or auth.uid() = (select user_id from public.posts p where p.id = post_id));

drop policy if exists "follows read" on public.follows;
create policy "follows read" on public.follows for select using (true);
drop policy if exists "follows write own" on public.follows;
create policy "follows write own" on public.follows for insert with check (auth.uid() = follower_id);
drop policy if exists "follows delete own" on public.follows;
create policy "follows delete own" on public.follows for delete using (auth.uid() = follower_id);

drop policy if exists "reports write own" on public.reports;
create policy "reports write own" on public.reports for insert with check (auth.uid() = user_id);
drop policy if exists "reports admin read" on public.reports;
create policy "reports admin read" on public.reports for select using (public.is_admin());

-- 숫자·숨김·관리자 칸은 본인이 직접 못 바꾸게 (트리거와 관리자만)
revoke update on public.posts from anon, authenticated;
grant update (title, caption, tags, body) on public.posts to authenticated;
revoke update on public.profiles from anon, authenticated;
grant update (nickname, avatar_url, bio) on public.profiles to authenticated;

-- 6) 사진·영상 저장소: 'media' (누구나 보기, 내 폴더에만 올리기)
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 52428800)  -- 50MB
on conflict (id) do update set public = true;

drop policy if exists "media read" on storage.objects;
create policy "media read" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media upload own" on storage.objects;
create policy "media upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "media delete own" on storage.objects;
create policy "media delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

-- 관리자 지정 (내 계정을 관리자로): 로그인 한 번 한 뒤 아래 줄의 닉네임을 바꿔 실행
-- update public.profiles set is_admin = true where nickname = '내닉네임';
