-- 0005: 기본 설정 값 (관리자 페이지 > 설정에서 수정)
insert into public.app_settings (key, value, description, is_public) values
  ('station_name', 'IHBS 교육방송국', '방송국 이름', true),
  ('station_description', '인하공업전문대학 교육방송국 IHBS입니다.', '방송국 소개', true),
  ('welcome_message', '오늘도 IHBS와 함께해요!', '홈 화면 환영 문구', true),
  ('lunch_broadcast_time', '12:40 ~ 13:00', '점심방송 기본 시간 (안내용)', true),
  ('instagram_url', '', '방송국 인스타그램 주소 (건의함 버튼 연결)', true),
  ('contact_email', '', '대표 이메일', false)
on conflict (key) do nothing;
