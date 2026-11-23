-- 0007: 공지 첨부파일 (이미지·PDF·워드·엑셀·파워포인트·한글·텍스트)
-- 파일은 비공개 버킷 notice-files 에 무작위 이름으로 저장하고,
-- 공지 행에는 [{ "path": "uuid.확장자", "name": "원본 이름", "size": 바이트 }] 목록만 둔다.
-- 학생은 서버가 공개 공지인지 확인한 뒤 발급하는 짧은 signed URL 로만 연다.

alter table public.notices
  add column if not exists attachments jsonb not null default '[]'::jsonb;

alter table public.notices drop constraint if exists notices_attachments_check;
alter table public.notices add constraint notices_attachments_check
  check (jsonb_typeof(attachments) = 'array' and jsonb_array_length(attachments) <= 5);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'notice-files',
  'notice-files',
  false,
  10485760,
  array[
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/x-hwp',
    'application/vnd.hancom.hwpx',
    'text/plain',
    'text/csv'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists notice_files_select_staff on storage.objects;
drop policy if exists notice_files_insert_staff on storage.objects;
drop policy if exists notice_files_delete_staff on storage.objects;

create policy notice_files_select_staff on storage.objects for select to authenticated
  using (bucket_id = 'notice-files' and (select public.is_active_staff()));
create policy notice_files_insert_staff on storage.objects for insert to authenticated
  with check (
    bucket_id = 'notice-files'
    and (select public.is_active_staff())
    and name ~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|gif|webp|pdf|docx|xlsx|xls|pptx|hwp|hwpx|txt|csv)$'
  );
create policy notice_files_delete_staff on storage.objects for delete to authenticated
  using (bucket_id = 'notice-files' and (select public.is_active_staff()));
-- anon 정책 없음
