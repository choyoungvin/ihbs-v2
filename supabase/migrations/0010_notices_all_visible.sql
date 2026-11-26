-- 0010: 공지는 모두 학생 공지 탭에 보이고, notices.is_public 은 '홈 화면에 게시' 여부로 쓴다
-- (예전 공지를 옮겨 넣으면 홈에는 안 띄우고 공지 탭 '전체 보기'에서만 보이게 하려고)
drop policy if exists notices_select_public on public.notices;
create policy notices_select_public on public.notices for select to anon, authenticated using (true);
comment on column public.notices.is_public is '홈 화면에 게시 (공지 탭에는 항상 보임)';
