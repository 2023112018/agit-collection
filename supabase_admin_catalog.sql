-- admin_themes: 관리자가 추가한 테마 (모두에게 공개)
create table public.admin_themes (
  id text primary key,
  year int4 not null,
  month int4 not null,
  category text not null,
  title text not null,
  image_url text not null default '',
  description text not null default '',
  start_date text not null default '',
  end_date text not null default '',
  created_at timestamptz not null default now()
);

-- 2026-08-03 추가: 메인 분류(일반/미니/중없뽑 등) 스코프 — 기존 행은 전부 '일반/미니/중없뽑'으로 백필됨
alter table public.admin_themes add column main_category text not null default '일반/미니/중없뽑';

alter table public.admin_themes enable row level security;

create policy "Everyone can view admin themes"
on public.admin_themes for select
to authenticated
using (true);

create policy "Only admin can insert admin themes"
on public.admin_themes for insert
to authenticated
with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.nickname = '아지트팸' and p.mini_code = 'agit0701'
  )
);

create policy "Only admin can update admin themes"
on public.admin_themes for update
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.nickname = '아지트팸' and p.mini_code = 'agit0701'
  )
);

create policy "Only admin can delete admin themes"
on public.admin_themes for delete
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.nickname = '아지트팸' and p.mini_code = 'agit0701'
  )
);

-- admin_items: 관리자가 추가한 아이템 (모두에게 공개)
create table public.admin_items (
  id text primary key,
  theme_id text not null,
  name text not null,
  image_url text not null default '',
  grade text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_items enable row level security;

create policy "Everyone can view admin items"
on public.admin_items for select
to authenticated
using (true);

create policy "Only admin can insert admin items"
on public.admin_items for insert
to authenticated
with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.nickname = '아지트팸' and p.mini_code = 'agit0701'
  )
);

create policy "Only admin can update admin items"
on public.admin_items for update
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.nickname = '아지트팸' and p.mini_code = 'agit0701'
  )
);

create policy "Only admin can delete admin items"
on public.admin_items for delete
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.nickname = '아지트팸' and p.mini_code = 'agit0701'
  )
);

-- hidden_ids: 관리자가 숨긴 기본 테마/아이템/카테고리탭 (모두에게 공개)
create table public.hidden_ids (
  id text not null,
  scope text not null check (scope in ('theme','item','cattab')),
  hidden_at timestamptz not null default now(),
  primary key (id, scope)
);

alter table public.hidden_ids enable row level security;

create policy "Everyone can view hidden ids"
on public.hidden_ids for select
to authenticated
using (true);

create policy "Only admin can insert hidden ids"
on public.hidden_ids for insert
to authenticated
with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.nickname = '아지트팸' and p.mini_code = 'agit0701'
  )
);

create policy "Only admin can delete hidden ids"
on public.hidden_ids for delete
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.nickname = '아지트팸' and p.mini_code = 'agit0701'
  )
);
