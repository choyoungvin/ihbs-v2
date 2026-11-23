-- 0009: 파일 한 개 용량 10MB → 20MB (이미지가 들어간 한글·PDF·공지 첨부용)
-- 무료 플랜 전체 저장 공간(1GB)을 생각해 20MB 로 둔다.
update storage.buckets set file_size_limit = 20971520 where id in ('scripts', 'notice-files');
