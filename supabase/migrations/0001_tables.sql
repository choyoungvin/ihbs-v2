-- 0001: 테이블, CHECK 제약, updated_at 트리거
-- Supabase SQL Editor 에 그대로 붙여 넣어 실행 가능 (순서: 0001 → 0005)

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 방송국원 (members 테이블은 만들지 않는다)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  student_id text not null unique check (student_id ~ '^[0-9]{6,10}$'),
  name text not null check (char_length(btrim(name)) between 1 and 30),
  role text not null default 'staff' check (role in ('staff', 'super_admin')),
  department text check (department is null or char_length(department) <= 50),
  position text check (position is null or char_length(position) <= 50),
  status text not null default 'pending' check (status in ('pending', 'active', 'inactive', 'rejected')),
  show_profile boolean not null default false,
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.broadcasts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  schedule_type text not null check (schedule_type in ('weekly', 'date')),
  day_of_week smallint check (day_of_week between 0 and 6),
  broadcast_date date,
  broadcast_time time not null,
  end_time time not null,
  host text check (host is null or char_length(host) <= 50),
  corner_name text check (corner_name is null or char_length(corner_name) <= 50),
  description text check (description is null or char_length(description) <= 1000),
  is_cancelled boolean not null default false,
  cancelled_dates date[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint broadcasts_schedule_shape check (
    (schedule_type = 'weekly' and day_of_week is not null and broadcast_date is null)
    or (schedule_type = 'date' and broadcast_date is not null and day_of_week is null)
  ),
  constraint broadcasts_time_differs check (broadcast_time <> end_time)
);

create table if not exists public.scripts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  broadcast_id uuid references public.broadcasts (id) on delete set null,
  broadcast_date date,
  corner_name text check (corner_name is null or char_length(corner_name) <= 50),
  writer text check (writer is null or char_length(writer) <= 50),
  script_content text check (script_content is null or char_length(script_content) <= 50000),
  file_path text check (file_path is null or file_path ~ '^[0-9a-f-]{36}\.(pdf|docx|hwp|hwpx|txt)$'),
  file_name text check (file_name is null or char_length(file_name) <= 200),
  file_type text check (file_type is null or file_type in ('pdf', 'docx', 'hwp', 'hwpx', 'txt')),
  is_public boolean not null default false,
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint scripts_file_consistency check (
    (file_path is null and file_type is null) or (file_path is not null and file_type is not null)
  )
);

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  broadcast_date date not null,
  broadcast_title text check (broadcast_title is null or char_length(broadcast_title) <= 100),
  song_title text not null check (char_length(btrim(song_title)) between 1 and 200),
  artist text not null check (char_length(btrim(artist)) between 1 and 100),
  description text check (description is null or char_length(description) <= 500),
  host text check (host is null or char_length(host) <= 50),
  external_url text check (external_url is null or (external_url ~* '^https?://' and char_length(external_url) <= 2048)),
  display_order integer not null default 0 check (display_order between 0 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  nickname text check (nickname is null or char_length(nickname) <= 30),
  is_anonymous boolean not null default false,
  category text not null check (category in ('story', 'congratulation', 'concern', 'report', 'other')),
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  contact_allowed boolean not null default false,
  contact_info text check (contact_info is null or char_length(contact_info) <= 100),
  privacy_agreed boolean not null check (privacy_agreed = true),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'aired', 'held')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.song_requests (
  id uuid primary key default gen_random_uuid(),
  nickname text check (nickname is null or char_length(nickname) <= 30),
  is_anonymous boolean not null default false,
  song_title text not null check (char_length(btrim(song_title)) between 1 and 200),
  artist text not null check (char_length(btrim(artist)) between 1 and 100),
  message text check (message is null or char_length(message) <= 1000),
  contact_allowed boolean not null default false,
  contact_info text check (contact_info is null or char_length(contact_info) <= 100),
  privacy_agreed boolean not null check (privacy_agreed = true),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'selected', 'held')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  content text not null check (char_length(btrim(content)) between 1 and 5000),
  category text check (category is null or char_length(category) <= 30),
  author text check (author is null or char_length(author) <= 50),
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z_]{1,50}$'),
  value text check (value is null or char_length(value) <= 2000),
  description text check (description is null or char_length(description) <= 200),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_settings_instagram_url check (
    key <> 'instagram_url' or value is null or value = ''
    or value ~ '^https://(www\.)?instagram\.com(/[A-Za-z0-9._/?=&%-]*)?$'
  )
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(action) between 1 and 50),
  target_id uuid,
  detail jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists broadcasts_day_idx on public.broadcasts (day_of_week);
create index if not exists broadcasts_date_idx on public.broadcasts (broadcast_date);
create index if not exists scripts_date_idx on public.scripts (broadcast_date desc);
create index if not exists playlists_date_idx on public.playlists (broadcast_date desc, display_order);
create index if not exists stories_status_idx on public.stories (status, created_at desc);
create index if not exists song_requests_status_idx on public.song_requests (status, created_at desc);
create index if not exists audit_created_idx on public.admin_audit_logs (created_at desc);

do $$
declare t text;
begin
  foreach t in array array['profiles','broadcasts','scripts','playlists','stories','song_requests','notices','app_settings','admin_audit_logs']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end;
$$;
