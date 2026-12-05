-- 0011: 사연·신청곡은 서버 경로(/api/requests)로만 저장한다.
-- 공개(anon) 키로 Supabase REST 에 바로 INSERT 하면 앱의 스팸 방지(쿨다운·honeypot·Turnstile)를 건너뛸 수 있어서,
-- 공개 INSERT 정책과 권한을 없앤다. 서버는 입력 검증 후 service_role 로 저장한다.
-- 주의: 이 SQL 은 새 코드가 배포된 뒤에 실행 (먼저 실행하면 예전 코드의 접수가 실패)
drop policy if exists stories_insert_public on public.stories;
drop policy if exists song_requests_insert_public on public.song_requests;
revoke insert on public.stories from anon, authenticated;
revoke insert on public.song_requests from anon, authenticated;
