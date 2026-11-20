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
