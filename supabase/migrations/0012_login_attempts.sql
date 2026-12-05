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
