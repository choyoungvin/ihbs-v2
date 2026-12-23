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
