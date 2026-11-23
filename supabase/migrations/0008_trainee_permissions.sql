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
