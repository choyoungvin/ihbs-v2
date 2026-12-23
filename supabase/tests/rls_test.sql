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
