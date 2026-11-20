-- 0004: 대본 파일용 비공개(private) 버킷과 Storage 정책
-- 용량 10MB, MIME 화이트리스트는 버킷 설정으로 서버에서 강제된다.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'scripts',
  'scripts',
  false,
  10485760,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/x-hwp',
    'application/haansofthwp',
    'application/vnd.hancom.hwp',
    'application/vnd.hancom.hwpx',
    'application/haansofthwpx',
    'text/plain'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists scripts_storage_select_staff on storage.objects;
drop policy if exists scripts_storage_insert_staff on storage.objects;
drop policy if exists scripts_storage_update_staff on storage.objects;
drop policy if exists scripts_storage_delete_staff on storage.objects;

-- 파일명은 무작위 uuid + 허용 확장자만 (원본 파일명은 scripts.file_name 에만 저장)
create policy scripts_storage_select_staff on storage.objects for select to authenticated
  using (bucket_id = 'scripts' and (select public.is_active_staff()));
create policy scripts_storage_insert_staff on storage.objects for insert to authenticated
  with check (
    bucket_id = 'scripts'
    and (select public.is_active_staff())
    and name ~ '^[0-9a-f-]{36}\.(pdf|docx|hwp|hwpx|txt)$'
  );
create policy scripts_storage_update_staff on storage.objects for update to authenticated
  using (bucket_id = 'scripts' and (select public.is_active_staff()))
  with check (bucket_id = 'scripts' and (select public.is_active_staff()) and name ~ '^[0-9a-f-]{36}\.(pdf|docx|hwp|hwpx|txt)$');
create policy scripts_storage_delete_staff on storage.objects for delete to authenticated
  using (bucket_id = 'scripts' and (select public.is_active_staff()));
-- anon 정책 없음: 학생은 서버가 발급한 짧은 유효기간 signed URL 로만 열람
