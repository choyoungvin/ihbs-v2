-- 사연·신청곡 상태를 '미확인(pending) / 확인 완료(confirmed)' 두 가지로 줄인다.
-- 이미 운영 중인 DB 에서 한 번 실행한다 (처음 설치하는 경우 0001 에 이미 반영되어 있어 실행해도 변화 없음).
update public.stories set status = 'confirmed' where status not in ('pending', 'confirmed');
update public.song_requests set status = 'confirmed' where status not in ('pending', 'confirmed');

alter table public.stories drop constraint if exists stories_status_check;
alter table public.stories add constraint stories_status_check check (status in ('pending', 'confirmed'));
alter table public.song_requests drop constraint if exists song_requests_status_check;
alter table public.song_requests add constraint song_requests_status_check check (status in ('pending', 'confirmed'));
