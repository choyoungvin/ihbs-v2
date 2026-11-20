# Supabase 스키마 (IHBS v2)

> 이 문서는 `npm run docs:schema`로 `supabase/migrations/*.sql`과 `supabase/tests/rls_test.sql`에서 자동 생성됩니다. SQL을 고칠 때는 migrations 파일을 수정한 뒤 문서를 다시 생성하세요.

## 실행 방법

1. Supabase 대시보드 → **SQL Editor** → New query
2. 아래 1번부터 순서대로 SQL 블록을 하나씩 붙여 넣고 **Run** (모든 파일은 다시 실행해도 안전하게 작성되어 있습니다)
3. 마지막 "RLS 검증 테스트"를 실행해 `ALL RLS TESTS PASSED`가 나오는지 확인

## 구조 요약

| 테이블 | 일반 학우(anon) | 승인 대기/비활성/거절 | staff (active) | super_admin (active) |
|---|---|---|---|---|
| profiles | ✗ | 본인 행 조회만 | 본인 행 조회만 | 전체 조회/수정/삭제 |
| broadcasts | 조회 | 조회 | 조회/쓰기 | 조회/쓰기 |
| scripts | ✗ (서버 API로만 공개분 열람) | ✗ | 조회/쓰기 | 조회/쓰기 |
| playlists | 조회 | 조회 | 조회/쓰기 | 조회/쓰기 |
| stories / song_requests | INSERT만 (WITH CHECK) | INSERT만 | 조회, 상태(status)만 수정, 삭제 | 동일 |
| notices | is_public=true 조회 | 공개분 조회 | 전체 | 전체 |
| app_settings | is_public=true 조회 | 공개분 조회 | 전체 | 전체 |
| admin_audit_logs | ✗ | ✗ | ✗ | 조회만 (기록은 트리거/서버) |
| storage `scripts` 버킷 | ✗ (signed URL만) | ✗ | 업로드/조회/삭제 | 동일 |

- 권한 판단은 `public.is_active_staff()`, `public.is_super_admin()` (SECURITY DEFINER, `search_path = ''`)로만 합니다. 정책 안에서 profiles를 직접 서브쿼리하지 않아 무한 재귀가 생기지 않습니다.
- 가입 트리거(`handle_new_user`)는 role=`staff`, status=`pending`을 강제하고 metadata의 `student_id`, `name`, `department`만 읽습니다. 이메일이 `학번@ihbs.local` 형식이 아니면 가입이 거부됩니다.
- `guard_profile_change` 트리거: 학번/계정 연결 변경 금지, 마지막 super_admin 강등·비활성화·삭제 금지, 자기 자신 강등·삭제 금지, 승인 시 `approved_by`/`approved_at` 자동 기록.
- `log_profile_change` 트리거: 승인/거절/비활성화/권한 변경을 `admin_audit_logs`에 자동 기록. 계정 삭제 기록은 서버 API가 service_role로 남깁니다.
- 사연/신청곡은 컬럼 권한으로 `status`만 UPDATE 가능 (내용 수정 불가).
