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
