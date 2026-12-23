# Supabase 스키마 (IHBS v2)

> 이 문서는 `npm run docs:schema`로 `supabase/migrations/*.sql`과 `supabase/tests/rls_test.sql`에서 자동 생성됩니다. SQL을 고칠 때는 migrations 파일을 수정한 뒤 문서를 다시 생성하세요.

## 실행 방법

1. Supabase 대시보드 → **SQL Editor** → New query
2. 아래 1번부터 순서대로 SQL 블록을 하나씩 붙여 넣고 **Run** (모든 파일은 다시 실행해도 안전하게 작성되어 있습니다)
3. 마지막 "RLS 검증 테스트"를 실행해 `ALL RLS TESTS PASSED`가 나오는지 확인

## 구조 요약

| 테이블 | 일반 학우(anon) | 승인 대기/비활성/거절 | staff (active) | super_admin (active) |
|---|---|---|---|---|
| profiles | ✗ | 본인 행 조회만 | 본인 행 조회만 | 전체 조회/수정/삭제 |
| broadcasts | 조회 | 조회 | 조회/쓰기 | 조회/쓰기 |
| scripts | ✗ (서버 API로만 공개분 열람) | ✗ | 조회/쓰기 | 조회/쓰기 |
| playlists | 조회 | 조회 | 조회/쓰기 | 조회/쓰기 |
| stories / song_requests | INSERT만 (WITH CHECK) | INSERT만 | 조회, 상태(status)만 수정, 삭제 | 동일 |
| notices | is_public=true 조회 | 공개분 조회 | 전체 | 전체 |
| app_settings | is_public=true 조회 | 공개분 조회 | 전체 | 전체 |
| admin_audit_logs | ✗ | ✗ | ✗ | 조회만 (기록은 트리거/서버) |
| storage `scripts` 버킷 | ✗ (signed URL만) | ✗ | 업로드/조회/삭제 | 동일 |

- 권한 판단은 `public.is_active_staff()`, `public.is_super_admin()` (SECURITY DEFINER, `search_path = ''`)로만 합니다. 정책 안에서 profiles를 직접 서브쿼리하지 않아 무한 재귀가 생기지 않습니다.
- 가입 트리거(`handle_new_user`)는 role=`staff`, status=`pending`을 강제하고 metadata의 `student_id`, `name`, `department`만 읽습니다. 이메일이 `학번@ihbs.local` 형식이 아니면 가입이 거부됩니다.
- `guard_profile_change` 트리거: 학번/계정 연결 변경 금지, 마지막 super_admin 강등·비활성화·삭제 금지, 자기 자신 강등·삭제 금지, 승인 시 `approved_by`/`approved_at` 자동 기록.
- `log_profile_change` 트리거: 승인/거절/비활성화/권한 변경을 `admin_audit_logs`에 자동 기록. 계정 삭제 기록은 서버 API가 service_role로 남깁니다.
- 사연/신청곡은 컬럼 권한으로 `status`만 UPDATE 가능 (내용 수정 불가).

## 1. `0001_tables.sql`

```sql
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
  status text not null default 'pending' check (status in ('pending', 'confirmed')),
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
  status text not null default 'pending' check (status in ('pending', 'confirmed')),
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
```

## 2. `0002_auth_functions_triggers.sql`

```sql
-- 0002: 권한 헬퍼 함수, 가입 트리거, 최고관리자 보호 트리거, 감사 로그 트리거
-- 모든 SECURITY DEFINER 함수는 search_path = '' 로 고정하고 스키마를 명시한다.

-- 현재 로그인 사용자가 승인된(active) staff 또는 super_admin 인지
create or replace function public.is_active_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.auth_user_id = auth.uid()
      and p.status = 'active'
      and p.role in ('staff', 'super_admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.auth_user_id = auth.uid()
      and p.status = 'active'
      and p.role = 'super_admin'
  );
$$;

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id from public.profiles p where p.auth_user_id = auth.uid();
$$;

-- 대시보드용: 활성 방송국원 수 (active staff 만 호출 가능)
create or replace function public.count_active_members()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.is_active_staff()
    then (select count(*)::int from public.profiles where status = 'active')
    else 0 end;
$$;

revoke all on function public.is_active_staff() from public;
revoke all on function public.is_super_admin() from public;
revoke all on function public.current_profile_id() from public;
revoke all on function public.count_active_members() from public;
grant execute on function public.is_active_staff() to anon, authenticated;
grant execute on function public.is_super_admin() to anon, authenticated;
grant execute on function public.current_profile_id() to authenticated;
grant execute on function public.count_active_members() to authenticated;

-- 가입 시 profiles 행 생성. role/status 는 항상 staff/pending 으로 강제하고
-- metadata 에서는 student_id, name, department 만 읽는다.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id text;
  v_name text;
  v_department text;
begin
  v_student_id := btrim(coalesce(new.raw_user_meta_data ->> 'student_id', split_part(new.email, '@', 1)));
  v_name := btrim(coalesce(new.raw_user_meta_data ->> 'name', ''));
  v_department := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'department', '')), '');

  if v_student_id !~ '^[0-9]{6,10}$' or lower(new.email) <> v_student_id || '@ihbs.local' then
    raise exception 'invalid_student_id' using errcode = '22023';
  end if;
  if v_name = '' then
    v_name := v_student_id; -- 대시보드에서 수동 생성한 최초 관리자 등
  end if;

  insert into public.profiles (auth_user_id, student_id, name, department, role, status)
  values (new.id, v_student_id, left(v_name, 30), left(v_department, 50), 'staff', 'pending');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 프로필 변경 보호:
--  * auth_user_id / student_id 변경 금지
--  * 마지막 active super_admin 은 강등/비활성화/삭제 불가
--  * 자기 자신의 권한을 낮추거나 비활성화/삭제 불가
--  * 승인 시 approved_by / approved_at 자동 기록
create or replace function public.guard_profile_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_other_admins int;
  v_losing_admin boolean;
begin
  if tg_op = 'UPDATE' then
    if new.auth_user_id <> old.auth_user_id or new.student_id <> old.student_id then
      raise exception 'immutable_columns' using errcode = '42501';
    end if;
    v_losing_admin := old.role = 'super_admin' and old.status = 'active'
      and (new.role <> 'super_admin' or new.status <> 'active');
  else
    v_losing_admin := old.role = 'super_admin' and old.status = 'active';
  end if;

  if v_losing_admin then
    perform pg_advisory_xact_lock(hashtext('ihbs_super_admin_guard'));
    if v_actor is not null and old.auth_user_id = v_actor then
      raise exception 'cannot_demote_self' using errcode = '42501';
    end if;
    select count(*) into v_other_admins from public.profiles
      where role = 'super_admin' and status = 'active' and id <> old.id;
    if v_other_admins = 0 then
      raise exception 'last_super_admin' using errcode = '42501';
    end if;
  end if;

  if tg_op = 'DELETE' then
    if v_actor is not null and old.auth_user_id = v_actor then
      raise exception 'cannot_delete_self' using errcode = '42501';
    end if;
    return old;
  end if;

  if new.status = 'active' and old.status <> 'active' then
    new.approved_by := public.current_profile_id();
    new.approved_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_change on public.profiles;
create trigger guard_profile_change
  before update or delete on public.profiles
  for each row execute function public.guard_profile_change();

-- 감사 로그: 상태/권한 변경을 자동 기록 (클라이언트는 직접 INSERT 할 수 없다)
create or replace function public.log_profile_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action text;
begin
  if new.status is distinct from old.status then
    v_action := case
      when old.status = 'pending' and new.status = 'active' then 'member.approve'
      when new.status = 'rejected' then 'member.reject'
      when new.status = 'inactive' then 'member.deactivate'
      when new.status = 'active' then 'member.activate'
      else 'member.status'
    end;
    insert into public.admin_audit_logs (actor_id, action, target_id, detail)
    values (public.current_profile_id(), v_action, new.id,
      jsonb_build_object('student_id', new.student_id, 'from', old.status, 'to', new.status));
  end if;
  if new.role is distinct from old.role then
    insert into public.admin_audit_logs (actor_id, action, target_id, detail)
    values (public.current_profile_id(), 'member.role', new.id,
      jsonb_build_object('student_id', new.student_id, 'from', old.role, 'to', new.role));
  end if;
  return new;
end;
$$;

drop trigger if exists log_profile_change on public.profiles;
create trigger log_profile_change
  after update on public.profiles
  for each row execute function public.log_profile_change();

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.guard_profile_change() from public, anon, authenticated;
revoke all on function public.log_profile_change() from public, anon, authenticated;
```

## 3. `0003_rls_policies.sql`

```sql
-- 0003: RLS. 모든 테이블에 RLS 를 켜고(정책이 없으면 접근 불가) 필요한 정책만 추가한다.
-- 정책은 profiles 를 직접 서브쿼리하지 않고 SECURITY DEFINER 헬퍼 함수를 사용한다 (무한 재귀 방지).

alter table public.profiles enable row level security;
alter table public.broadcasts enable row level security;
alter table public.scripts enable row level security;
alter table public.playlists enable row level security;
alter table public.stories enable row level security;
alter table public.song_requests enable row level security;
alter table public.notices enable row level security;
alter table public.app_settings enable row level security;
alter table public.admin_audit_logs enable row level security;

-- 재실행 가능하도록 기존 정책 정리
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('profiles','broadcasts','scripts','playlists','stories','song_requests','notices','app_settings','admin_audit_logs')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end;
$$;

-- profiles: 본인 행 조회, super_admin 전체 조회/수정/삭제. INSERT 정책 없음(가입 트리거만 생성).
create policy profiles_select_self on public.profiles
  for select to authenticated using (auth_user_id = (select auth.uid()));
create policy profiles_select_admin on public.profiles
  for select to authenticated using ((select public.is_super_admin()));
create policy profiles_update_admin on public.profiles
  for update to authenticated using ((select public.is_super_admin())) with check ((select public.is_super_admin()));
create policy profiles_delete_admin on public.profiles
  for delete to authenticated using ((select public.is_super_admin()));

-- broadcasts: 누구나 조회, active staff 만 쓰기
create policy broadcasts_select_all on public.broadcasts for select to anon, authenticated using (true);
create policy broadcasts_write_staff on public.broadcasts for all to authenticated
  using ((select public.is_active_staff())) with check ((select public.is_active_staff()));

-- scripts: 일반 사용자 직접 조회 불가. 학생 열람은 서버 API(service_role, 공개 조건 통과분만)로만.
create policy scripts_all_staff on public.scripts for all to authenticated
  using ((select public.is_active_staff())) with check ((select public.is_active_staff()));

-- playlists: 누구나 조회, staff 쓰기
create policy playlists_select_all on public.playlists for select to anon, authenticated using (true);
create policy playlists_write_staff on public.playlists for all to authenticated
  using ((select public.is_active_staff())) with check ((select public.is_active_staff()));

-- stories / song_requests: 누구나 INSERT (서버 측 제약), 조회/수정/삭제는 staff 만
create policy stories_insert_public on public.stories for insert to anon, authenticated
  with check (
    privacy_agreed = true
    and status = 'pending'
    and char_length(btrim(content)) between 1 and 2000
    and category in ('story', 'congratulation', 'concern', 'report', 'other')
    and (nickname is null or char_length(nickname) <= 30)
    and (contact_info is null or char_length(contact_info) <= 100)
  );
create policy stories_select_staff on public.stories for select to authenticated using ((select public.is_active_staff()));
create policy stories_update_staff on public.stories for update to authenticated
  using ((select public.is_active_staff())) with check ((select public.is_active_staff()));
create policy stories_delete_staff on public.stories for delete to authenticated using ((select public.is_active_staff()));

create policy song_requests_insert_public on public.song_requests for insert to anon, authenticated
  with check (
    privacy_agreed = true
    and status = 'pending'
    and char_length(btrim(song_title)) between 1 and 200
    and char_length(btrim(artist)) between 1 and 100
    and (message is null or char_length(message) <= 1000)
    and (nickname is null or char_length(nickname) <= 30)
    and (contact_info is null or char_length(contact_info) <= 100)
  );
create policy song_requests_select_staff on public.song_requests for select to authenticated using ((select public.is_active_staff()));
create policy song_requests_update_staff on public.song_requests for update to authenticated
  using ((select public.is_active_staff())) with check ((select public.is_active_staff()));
create policy song_requests_delete_staff on public.song_requests for delete to authenticated using ((select public.is_active_staff()));

-- 사연/신청곡 내용 수정 금지: UPDATE 는 status 컬럼만 허용
revoke update on public.stories from anon, authenticated;
revoke update on public.song_requests from anon, authenticated;
grant update (status) on public.stories to authenticated;
grant update (status) on public.song_requests to authenticated;

-- notices: 공개 공지만 누구나, staff 는 전체
create policy notices_select_public on public.notices for select to anon, authenticated using (is_public = true);
create policy notices_select_staff on public.notices for select to authenticated using ((select public.is_active_staff()));
create policy notices_write_staff on public.notices for all to authenticated
  using ((select public.is_active_staff())) with check ((select public.is_active_staff()));

-- app_settings: 공개 키만 누구나, staff 는 전체
create policy app_settings_select_public on public.app_settings for select to anon, authenticated using (is_public = true);
create policy app_settings_select_staff on public.app_settings for select to authenticated using ((select public.is_active_staff()));
create policy app_settings_write_staff on public.app_settings for all to authenticated
  using ((select public.is_active_staff())) with check ((select public.is_active_staff()));

-- admin_audit_logs: super_admin 만 조회. INSERT/UPDATE/DELETE 정책 없음 (트리거/서버 service_role 만 기록)
create policy audit_select_admin on public.admin_audit_logs for select to authenticated using ((select public.is_super_admin()));
revoke insert, update, delete on public.admin_audit_logs from anon, authenticated;
```

## 4. `0004_storage.sql`

```sql
-- 0004: 대본 파일용 비공개(private) 버킷과 Storage 정책
-- 용량 10MB, MIME 화이트리스트는 버킷 설정으로 서버에서 강제된다.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'scripts',
  'scripts',
  false,
  10485760,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/x-hwp',
    'application/haansofthwp',
    'application/vnd.hancom.hwp',
    'application/vnd.hancom.hwpx',
    'application/haansofthwpx',
    'text/plain'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists scripts_storage_select_staff on storage.objects;
drop policy if exists scripts_storage_insert_staff on storage.objects;
drop policy if exists scripts_storage_update_staff on storage.objects;
drop policy if exists scripts_storage_delete_staff on storage.objects;

-- 파일명은 무작위 uuid + 허용 확장자만 (원본 파일명은 scripts.file_name 에만 저장)
create policy scripts_storage_select_staff on storage.objects for select to authenticated
  using (bucket_id = 'scripts' and (select public.is_active_staff()));
create policy scripts_storage_insert_staff on storage.objects for insert to authenticated
  with check (
    bucket_id = 'scripts'
    and (select public.is_active_staff())
    and name ~ '^[0-9a-f-]{36}\.(pdf|docx|hwp|hwpx|txt)$'
  );
create policy scripts_storage_update_staff on storage.objects for update to authenticated
  using (bucket_id = 'scripts' and (select public.is_active_staff()))
  with check (bucket_id = 'scripts' and (select public.is_active_staff()) and name ~ '^[0-9a-f-]{36}\.(pdf|docx|hwp|hwpx|txt)$');
create policy scripts_storage_delete_staff on storage.objects for delete to authenticated
  using (bucket_id = 'scripts' and (select public.is_active_staff()));
-- anon 정책 없음: 학생은 서버가 발급한 짧은 유효기간 signed URL 로만 열람
```

## 5. `0005_seed_settings.sql`

```sql
-- 0005: 기본 설정 값 (관리자 페이지 > 설정에서 수정)
insert into public.app_settings (key, value, description, is_public) values
  ('station_name', 'IHBS 교육방송국', '방송국 이름', true),
  ('welcome_message', '오늘도 IHBS와 함께해요!', '홈 화면 환영 문구', true),
  ('lunch_broadcast_time', '12:40 ~ 13:00', '점심방송 기본 시간 (안내용)', true),
  ('instagram_url', '', '방송국 인스타그램 주소 (하단 인스타그램 탭 연결)', true),
  ('contact_email', '', '대표 이메일', false)
on conflict (key) do nothing;
```

## 6. `0006_simplify_submission_status.sql`

```sql
-- 사연·신청곡 상태를 '미확인(pending) / 확인 완료(confirmed)' 두 가지로 줄인다.
-- 이미 운영 중인 DB 에서 한 번 실행한다 (처음 설치하는 경우 0001 에 이미 반영되어 있어 실행해도 변화 없음).
update public.stories set status = 'confirmed' where status not in ('pending', 'confirmed');
update public.song_requests set status = 'confirmed' where status not in ('pending', 'confirmed');

alter table public.stories drop constraint if exists stories_status_check;
alter table public.stories add constraint stories_status_check check (status in ('pending', 'confirmed'));
alter table public.song_requests drop constraint if exists song_requests_status_check;
alter table public.song_requests add constraint song_requests_status_check check (status in ('pending', 'confirmed'));
```

## 7. `0007_notice_attachments.sql`

```sql
-- 0007: 공지 첨부파일 (이미지·PDF·워드·엑셀·파워포인트·한글·텍스트)
-- 파일은 비공개 버킷 notice-files 에 무작위 이름으로 저장하고,
-- 공지 행에는 [{ "path": "uuid.확장자", "name": "원본 이름", "size": 바이트 }] 목록만 둔다.
-- 학생은 서버가 공개 공지인지 확인한 뒤 발급하는 짧은 signed URL 로만 연다.

alter table public.notices
  add column if not exists attachments jsonb not null default '[]'::jsonb;

alter table public.notices drop constraint if exists notices_attachments_check;
alter table public.notices add constraint notices_attachments_check
  check (jsonb_typeof(attachments) = 'array' and jsonb_array_length(attachments) <= 5);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'notice-files',
  'notice-files',
  false,
  10485760,
  array[
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/x-hwp',
    'application/vnd.hancom.hwpx',
    'text/plain',
    'text/csv'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists notice_files_select_staff on storage.objects;
drop policy if exists notice_files_insert_staff on storage.objects;
drop policy if exists notice_files_delete_staff on storage.objects;

create policy notice_files_select_staff on storage.objects for select to authenticated
  using (bucket_id = 'notice-files' and (select public.is_active_staff()));
create policy notice_files_insert_staff on storage.objects for insert to authenticated
  with check (
    bucket_id = 'notice-files'
    and (select public.is_active_staff())
    and name ~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|gif|webp|pdf|docx|xlsx|xls|pptx|hwp|hwpx|txt|csv)$'
  );
create policy notice_files_delete_staff on storage.objects for delete to authenticated
  using (bucket_id = 'notice-files' and (select public.is_active_staff()));
-- anon 정책 없음
```

## 8. `0008_trainee_permissions.sql`

```sql
-- 0008: 수습국원 권한 제한 + 사연·신청곡 연락처 가리기
-- 수습국원 = profiles.position = '수습국원' (비어 있거나 '정국원'이면 정국원).
-- 수습국원은 만들고 고치는 일은 하되, 삭제·학생에게 바로 공개·설정·공지는 정국원부터.
-- 앱 화면에서 버튼을 숨기는 것과 별개로, 여기서 DB 가 직접 막는다.

-- 정국원 이상(정국원 또는 최고관리자)인지
create or replace function public.is_regular_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.auth_user_id = auth.uid()
      and p.status = 'active'
      and (p.role = 'super_admin' or (p.role = 'staff' and p.position is distinct from '수습국원'))
  );
$$;
revoke all on function public.is_regular_staff() from public;
grant execute on function public.is_regular_staff() to anon, authenticated;

-- broadcasts: 추가·수정은 방송국원 전체, 삭제는 정국원부터
drop policy if exists broadcasts_write_staff on public.broadcasts;
drop policy if exists broadcasts_insert_staff on public.broadcasts;
drop policy if exists broadcasts_update_staff on public.broadcasts;
drop policy if exists broadcasts_delete_regular on public.broadcasts;
create policy broadcasts_insert_staff on public.broadcasts for insert to authenticated
  with check ((select public.is_active_staff()));
create policy broadcasts_update_staff on public.broadcasts for update to authenticated
  using ((select public.is_active_staff())) with check ((select public.is_active_staff()));
create policy broadcasts_delete_regular on public.broadcasts for delete to authenticated
  using ((select public.is_regular_staff()));

-- scripts: 조회·추가·수정은 방송국원 전체, 삭제는 정국원부터, 공개 승인(is_public)은 아래 트리거가 막는다
drop policy if exists scripts_all_staff on public.scripts;
drop policy if exists scripts_select_staff on public.scripts;
drop policy if exists scripts_insert_staff on public.scripts;
drop policy if exists scripts_update_staff on public.scripts;
drop policy if exists scripts_delete_regular on public.scripts;
create policy scripts_select_staff on public.scripts for select to authenticated
  using ((select public.is_active_staff()));
create policy scripts_insert_staff on public.scripts for insert to authenticated
  with check ((select public.is_active_staff()));
create policy scripts_update_staff on public.scripts for update to authenticated
  using ((select public.is_active_staff())) with check ((select public.is_active_staff()));
create policy scripts_delete_regular on public.scripts for delete to authenticated
  using ((select public.is_regular_staff()));

create or replace function public.guard_script_publish()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- 서버(service_role, auth.uid() 없음)는 통과. 로그인한 수습국원만 공개 여부를 바꿀 수 없다
  if auth.uid() is not null and not public.is_regular_staff() then
    if (tg_op = 'INSERT' and new.is_public)
      or (tg_op = 'UPDATE' and new.is_public is distinct from old.is_public) then
      raise exception 'regular_only' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_script_publish() from public, anon, authenticated;
drop trigger if exists guard_script_publish on public.scripts;
create trigger guard_script_publish before insert or update on public.scripts
  for each row execute function public.guard_script_publish();

-- playlists: 수정이 '새 목록 넣고 옛 줄 지우기'라 DB 삭제 권한은 방송국원 전체에 둔다.
-- (날짜 통째 삭제 버튼은 서버 액션에서 정국원부터로 막음)

-- stories / song_requests: 삭제는 정국원부터
drop policy if exists stories_delete_staff on public.stories;
drop policy if exists stories_delete_regular on public.stories;
create policy stories_delete_regular on public.stories for delete to authenticated
  using ((select public.is_regular_staff()));
drop policy if exists song_requests_delete_staff on public.song_requests;
drop policy if exists song_requests_delete_regular on public.song_requests;
create policy song_requests_delete_regular on public.song_requests for delete to authenticated
  using ((select public.is_regular_staff()));

-- 연락처(contact_info)는 직접 조회 불가: 나머지 칸만 조회 권한을 주고,
-- 연락처는 submission_contacts() 로만 받는다 (수습국원에게는 가린 값)
revoke select on public.stories from anon, authenticated;
grant select (id, nickname, is_anonymous, category, content, contact_allowed, privacy_agreed, status, created_at, updated_at)
  on public.stories to authenticated;
revoke select on public.song_requests from anon, authenticated;
grant select (id, nickname, is_anonymous, song_title, artist, message, contact_allowed, privacy_agreed, status, created_at, updated_at)
  on public.song_requests to authenticated;

-- 010-1234-5678 → 010-****-5678 (앞 3자, 뒤 4자, 구분 기호만 남김)
create or replace function public.mask_contact(c text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when c is null then null
    when char_length(c) <= 7 then repeat('*', char_length(c))
    else left(c, 3) || regexp_replace(substr(c, 4, char_length(c) - 7), '[^-\s]', '*', 'g') || right(c, 4)
  end;
$$;

-- 연락처 허용한 접수만 돌려준다. 정국원 이상은 원래 값, 수습국원은 가린 값, 그 외는 빈 결과
create or replace function public.submission_contacts(p_kind text, p_ids uuid[])
returns table (id uuid, contact text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_regular boolean := public.is_regular_staff();
begin
  if not public.is_active_staff() then
    return;
  end if;
  if p_kind = 'stories' then
    return query
      select s.id, case when v_regular then s.contact_info else public.mask_contact(s.contact_info) end
      from public.stories s
      where s.id = any(p_ids) and s.contact_allowed and s.contact_info is not null;
  elsif p_kind = 'song_requests' then
    return query
      select s.id, case when v_regular then s.contact_info else public.mask_contact(s.contact_info) end
      from public.song_requests s
      where s.id = any(p_ids) and s.contact_allowed and s.contact_info is not null;
  end if;
end;
$$;
revoke all on function public.submission_contacts(text, uuid[]) from public, anon;
grant execute on function public.submission_contacts(text, uuid[]) to authenticated;

-- notices: 작성·수정·삭제는 정국원부터 (조회 정책은 그대로)
drop policy if exists notices_write_staff on public.notices;
drop policy if exists notices_write_regular on public.notices;
create policy notices_write_regular on public.notices for all to authenticated
  using ((select public.is_regular_staff())) with check ((select public.is_regular_staff()));

-- notice-files: 첨부 올리기도 정국원부터
drop policy if exists notice_files_insert_staff on storage.objects;
create policy notice_files_insert_staff on storage.objects for insert to authenticated
  with check (
    bucket_id = 'notice-files'
    and (select public.is_regular_staff())
    and name ~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|gif|webp|pdf|docx|xlsx|xls|pptx|hwp|hwpx|txt|csv)$'
  );

-- app_settings: 바꾸기는 정국원부터 (조회 정책은 그대로)
drop policy if exists app_settings_write_staff on public.app_settings;
drop policy if exists app_settings_write_regular on public.app_settings;
create policy app_settings_write_regular on public.app_settings for all to authenticated
  using ((select public.is_regular_staff())) with check ((select public.is_regular_staff()));
```

## 9. `0009_larger_files.sql`

```sql
-- 0009: 파일 한 개 용량 10MB → 20MB (이미지가 들어간 한글·PDF·공지 첨부용)
-- 무료 플랜 전체 저장 공간(1GB)을 생각해 20MB 로 둔다.
update storage.buckets set file_size_limit = 20971520 where id in ('scripts', 'notice-files');
```

## 10. `0010_notices_all_visible.sql`

```sql
-- 0010: 공지는 모두 학생 공지 탭에 보이고, notices.is_public 은 '홈 화면에 게시' 여부로 쓴다
-- (예전 공지를 옮겨 넣으면 홈에는 안 띄우고 공지 탭 '전체 보기'에서만 보이게 하려고)
drop policy if exists notices_select_public on public.notices;
create policy notices_select_public on public.notices for select to anon, authenticated using (true);
comment on column public.notices.is_public is '홈 화면에 게시 (공지 탭에는 항상 보임)';
```

## 11. `0011_submissions_server_only.sql`

```sql
-- 0011: 사연·신청곡은 서버 경로(/api/requests)로만 저장한다.
-- 공개(anon) 키로 Supabase REST 에 바로 INSERT 하면 앱의 스팸 방지(쿨다운·honeypot·Turnstile)를 건너뛸 수 있어서,
-- 공개 INSERT 정책과 권한을 없앤다. 서버는 입력 검증 후 service_role 로 저장한다.
-- 주의: 이 SQL 은 새 코드가 배포된 뒤에 실행 (먼저 실행하면 예전 코드의 접수가 실패)
drop policy if exists stories_insert_public on public.stories;
drop policy if exists song_requests_insert_public on public.song_requests;
revoke insert on public.stories from anon, authenticated;
revoke insert on public.song_requests from anon, authenticated;
```

## 12. `0012_login_attempts.sql`

```sql
-- 0012: 로그인 실패 횟수 기록 (비밀번호 대입 공격 방지)
-- key 는 'id:<학번>' 또는 'ip:<접속 IP>'. 서버(service_role)만 읽고 쓴다: RLS 를 켜고 정책을 두지 않는다.
create table if not exists public.login_attempts (
  key text primary key check (char_length(key) <= 80),
  failed_count integer not null default 0 check (failed_count >= 0),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.login_attempts enable row level security;
revoke all on public.login_attempts from anon, authenticated;
```

## 13. `0013_staff_playlist.sql`

```sql
begin;
drop policy if exists scripts_storage_update_staff on storage.objects;
drop policy if exists scripts_storage_delete_staff on storage.objects;
drop policy if exists notice_files_delete_staff on storage.objects;
drop policy if exists ihbs_files_delete_regular on storage.objects;
create policy ihbs_files_delete_regular on storage.objects for delete to authenticated
  using (bucket_id in ('scripts','notice-files') and (select public.is_regular_staff()));

-- 수습국원은 기존 첨부를 실제로 업로드된 파일로만 교체할 수 있다.
create or replace function public.guard_script_replacement()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_regular_staff()
     and old.file_path is not null and new.file_path is distinct from old.file_path
     and not exists(select from storage.objects where bucket_id='scripts' and name=new.file_path) then
    raise exception 'regular_only' using errcode='42501';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_script_replacement() from public, anon, authenticated;
drop trigger if exists guard_script_replacement on public.scripts;
create trigger guard_script_replacement before update of file_path on public.scripts
  for each row execute function public.guard_script_replacement();

-- 모든 일괄 저장은 아래 함수로만 수행. 날짜 전체 삭제는 정국원부터.
drop policy if exists playlists_write_staff on public.playlists;
drop policy if exists playlists_delete_regular on public.playlists;
create policy playlists_delete_regular on public.playlists for delete to authenticated
  using ((select public.is_regular_staff()));

create or replace function public.save_playlist_day(
  p_date date, p_original date, p_ids uuid[], p_songs jsonb
) returns void language plpgsql security definer set search_path = '' as $$
declare
  current_ids uuid[];
  old_rows public.playlists[];
begin
  if not public.is_active_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;
  if p_date is null or not isfinite(p_date) or jsonb_typeof(p_songs) is distinct from 'array'
     or jsonb_array_length(p_songs) not between 1 and 20 then
    raise exception 'invalid_playlist';
  end if;
  -- 짧은 저장 동안 다른 쓰기만 직렬화. 학생 조회는 계속 허용.
  lock table public.playlists in share row exclusive mode;
  if p_original is not null then
    select array_agg(id order by id), array_agg(p order by display_order)
      into current_ids, old_rows from public.playlists p where broadcast_date = p_original;
    if current_ids is null or current_ids <> array(select unnest(p_ids) order by 1) then
      raise exception 'playlist_changed';
    end if;
    delete from public.playlists where broadcast_date = p_original;
  end if;
  if exists(select from public.playlists where broadcast_date = p_date) then
    raise exception 'playlist_exists';
  end if;
  insert into public.playlists(broadcast_date,broadcast_title,host,song_title,artist,external_url,display_order,description)
  select p_date, song->>'broadcast_title', song->>'host', song->>'song_title', song->>'artist',
         song->>'external_url', n,
         (select o.description from unnest(old_rows) o
           where o.song_title = song->>'song_title' and o.artist = song->>'artist' limit 1)
    from jsonb_array_elements(p_songs) with ordinality as s(song,n);
end;
$$;
revoke all on function public.save_playlist_day(date,date,uuid[],jsonb) from public, anon;
grant execute on function public.save_playlist_day(date,date,uuid[],jsonb) to authenticated;
commit;
```

## 14. `0014_retention.sql`

```sql
-- 실행 전 대상 건수 확인. 다음 예약 시점부터 만료된 접수는 영구 삭제됨.
begin;
create extension if not exists pg_cron;
create or replace function public.purge_expired_submissions()
returns void language plpgsql security invoker set search_path = '' as $$
declare
  cutoff timestamptz := ((now() at time zone 'Asia/Seoul') - interval '6 months') at time zone 'Asia/Seoul';
begin
  delete from public.stories where created_at <= cutoff;
  delete from public.song_requests where created_at <= cutoff;
end;
$$;
revoke all on function public.purge_expired_submissions() from public, anon, authenticated;
-- UTC 18:00 = 한국 시간 다음 날 03:00
select cron.schedule('ihbs-submission-retention','0 18 * * *','select public.purge_expired_submissions()');
commit;
```

## 15. RLS 검증 테스트 (`supabase/tests/rls_test.sql`)

마이그레이션을 모두 실행한 뒤 아래 SQL 전체를 실행한다. 마지막이 `rollback` 이라 데이터가 남지 않는다. `ALL RLS TESTS PASSED` 가 보이면 통과, `FAIL: ...` 오류가 나면 해당 항목이 잘못된 것이다.

```sql
-- RLS 검증 테스트 (anon / pending / staff / super_admin 관점)
-- 사용법: 0001~0014 마이그레이션 실행 후, Supabase SQL Editor 에 이 파일 전체를 붙여 넣고 실행.
-- 맨 끝이 ROLLBACK 이므로 테스트 데이터는 남지 않는다.
-- 오류 없이 끝나면 전부 통과. 실패하면 'FAIL: ...' 메시지와 함께 중단된다.

begin;

-- 테스트용 계정 (학번 99000001~99000004, 실제 학번과 겹치지 않게)
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', '99000001@ihbs.local', '{"student_id":"99000001","name":"테스트관리자"}'),
  ('00000000-0000-0000-0000-0000000000a2', '99000002@ihbs.local', '{"student_id":"99000002","name":"테스트국원"}'),
  ('00000000-0000-0000-0000-0000000000a3', '99000003@ihbs.local', '{"student_id":"99000003","name":"승인대기","role":"super_admin","status":"active"}'),
  ('00000000-0000-0000-0000-0000000000a4', '99000004@ihbs.local', '{"student_id":"99000004","name":"비활성"}');

-- 가입 트리거는 metadata 의 role/status 를 무시해야 한다
do $$ begin
  assert (select role = 'staff' and status = 'pending' from public.profiles where student_id = '99000003'),
    'FAIL: signup trigger trusted client role/status';
end $$;

-- 잘못된 학번 형식은 가입 자체가 거부되어야 한다
do $$ begin
  begin
    insert into auth.users (id, email, raw_user_meta_data)
      values ('00000000-0000-0000-0000-0000000000b1', 'abc@ihbs.local', '{"student_id":"abc"}');
    raise exception 'FAIL: invalid student id accepted';
  exception when invalid_parameter_value then null;
  end;
end $$;

-- 관리자 권한은 SQL(대시보드)로만 부여
update public.profiles set role = 'super_admin', status = 'active' where student_id = '99000001';
update public.profiles set status = 'active' where student_id = '99000002';
update public.profiles set status = 'inactive' where student_id = '99000004';

insert into public.stories (nickname, category, content, privacy_agreed) values ('테스트', 'story', '테스트 사연', true);
insert into public.scripts (title) values ('테스트 대본');
insert into public.notices (title, content, is_public) values ('비공개 공지', '내용', false);
insert into public.app_settings (key, value, is_public) values ('test_private_key', 'secret', false);

------------------------------------------------------------------ anon
set local role anon;
select set_config('request.jwt.claims', '', true);

do $$ begin
  perform 1 from public.broadcasts;
  assert not has_any_column_privilege('anon','public.stories','select');
  assert not has_any_column_privilege('anon','public.song_requests','select');
  assert (select count(*) from public.scripts) = 0, 'FAIL: anon can read scripts';
  assert (select count(*) from public.profiles) = 0, 'FAIL: anon can read profiles';
  assert (select count(*) from public.admin_audit_logs) = 0, 'FAIL: anon can read audit logs';
  assert (select count(*) from public.notices where is_public = false) >= 1, 'FAIL: missing archive notice';
  assert (select count(*) from public.app_settings where is_public = false) = 0, 'FAIL: anon can read private settings';
  assert (select count(*) from storage.objects where bucket_id = 'scripts') = 0, 'FAIL: anon can list script files';
end $$;

do $$ begin
  assert not has_table_privilege('anon','public.stories','insert');
  assert not has_table_privilege('anon','public.song_requests','insert');
end $$;

do $$ begin
  begin
    insert into public.stories (category, content, privacy_agreed) values ('story', '동의 안 함', false);
    raise exception 'FAIL: story without privacy agreement accepted';
  exception when check_violation or insufficient_privilege then null;
  end;
  begin
    insert into public.stories (category, content, privacy_agreed, status) values ('story', '상태 조작', true, 'confirmed');
    raise exception 'FAIL: anon set story status';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.stories (category, content, privacy_agreed) values ('story', '   ', true);
    raise exception 'FAIL: blank story accepted';
  exception when check_violation or insufficient_privilege then null;
  end;
  begin
    insert into public.broadcasts (title, schedule_type, day_of_week, broadcast_time, end_time)
      values ('해킹', 'weekly', 1, '12:00', '13:00');
    raise exception 'FAIL: anon inserted broadcast';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.admin_audit_logs (action) values ('forged');
    raise exception 'FAIL: anon inserted audit log';
  exception when insufficient_privilege then null;
  end;
end $$;

------------------------------------------------------------------ pending (승인 대기)
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);

do $$ begin
  assert (select count(*) from public.profiles) = 1, 'FAIL: pending sees other profiles';
  assert (select count(*) from public.stories) = 0, 'FAIL: pending can read stories';
  assert (select count(*) from public.scripts) = 0, 'FAIL: pending can read scripts';
  assert not public.is_active_staff(), 'FAIL: pending treated as active staff';
  update public.profiles set role = 'super_admin', status = 'active';
  begin
    insert into public.broadcasts (title, schedule_type, day_of_week, broadcast_time, end_time)
      values ('대기자', 'weekly', 1, '12:00', '13:00');
    raise exception 'FAIL: pending inserted broadcast';
  exception when insufficient_privilege then null;
  end;
end $$;

------------------------------------------------------------------ inactive (비활성)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
do $$ begin
  assert (select count(*) from public.stories) = 0, 'FAIL: inactive can read stories';
  assert not public.is_active_staff(), 'FAIL: inactive treated as active staff';
end $$;

reset role;
do $$ begin
  assert (select role = 'staff' and status = 'pending' from public.profiles where student_id = '99000003'),
    'FAIL: pending user changed own role/status';
end $$;

------------------------------------------------------------------ staff
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);

do $$ begin
  assert (select count(*) from public.stories) >= 1, 'FAIL: staff cannot read stories';
  assert (select count(*) from public.scripts) >= 1, 'FAIL: staff cannot read scripts';
  assert (select count(*) from public.profiles) = 1, 'FAIL: staff sees other profiles';
  assert (select count(*) from public.admin_audit_logs) = 0, 'FAIL: staff can read audit logs';
  assert (select count(*) from public.notices where is_public = false) >= 1, 'FAIL: staff cannot read private notices';
  assert public.count_active_members() >= 2, 'FAIL: count_active_members';

  insert into public.broadcasts (title, schedule_type, day_of_week, broadcast_time, end_time)
    values ('국원 방송', 'weekly', 2, '12:40', '13:00');
  update public.stories set status = 'confirmed';
  begin
    update public.stories set content = '내용 변경';
    raise exception 'FAIL: staff edited story content';
  exception when insufficient_privilege then null;
  end;
  -- 다른 사람 프로필 수정 시도 (정책상 0행)
  update public.profiles set role = 'super_admin' where student_id = '99000003';
end $$;

reset role;
do $$ begin
  assert (select role = 'staff' from public.profiles where student_id = '99000003'), 'FAIL: staff changed other profile';
end $$;

------------------------------------------------------------------ super_admin
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

do $$ begin
  assert (select count(*) from public.profiles) >= 4, 'FAIL: super_admin cannot list profiles';
  update public.profiles set status = 'active' where student_id = '99000003';
  assert (select approved_by is not null and approved_at is not null from public.profiles where student_id = '99000003'),
    'FAIL: approved_by/approved_at not recorded';
  assert (select count(*) from public.admin_audit_logs where action = 'member.approve') >= 1, 'FAIL: approve not audited';

  begin
    update public.profiles set role = 'staff' where student_id = '99000001';
    raise exception 'FAIL: super_admin demoted self';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.profiles where student_id = '99000001';
    raise exception 'FAIL: super_admin deleted self';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 마지막 super_admin 보호 (다른 경로로 강등 시도)
reset role;
do $$ begin
  begin
    update public.profiles set status = 'inactive' where student_id = '99000001';
    raise exception 'FAIL: last super_admin deactivated';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set student_id = '99000009' where student_id = '99000002';
    raise exception 'FAIL: student_id changed';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select set_config('request.jwt.claims', '', true);
update public.profiles set position='수습국원' where student_id='99000002';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a2"}',true);
do $$
declare
  d date := date '2199-12-31';
  ids uuid[];
  songs jsonb := '[{"song_title":"곡","artist":"가수"}]';
begin
  assert not public.is_regular_staff() and public.is_active_staff();
  assert not has_function_privilege(current_user,'public.purge_expired_submissions()','execute');
  perform public.save_playlist_day(d,null,'{}',songs);
  select array_agg(id) into ids from public.playlists where broadcast_date=d;
  delete from public.playlists where broadcast_date=d;
  assert not found;
  begin
    perform public.save_playlist_day(d,d,ids,'[{"artist":"가수"}]');
    raise exception 'FAIL: invalid song accepted';
  exception when not_null_violation then null;
  end;
  assert exists(select from public.playlists where id=ids[1]);
  perform public.save_playlist_day(d,d,ids,songs);
  assert (select count(*) from public.playlists where broadcast_date=d)=1;
  begin
    perform public.save_playlist_day(d,d,ids,songs);
    raise exception 'FAIL: stale save';
  exception when raise_exception then
    assert sqlerrm='playlist_changed';
  end;
end $$;
reset role;
select 'ALL RLS TESTS PASSED' as result;

rollback;
```
