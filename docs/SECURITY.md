# 보안 가이드 (IHBS v2)

## 1. 적용 현황 체크리스트

### 키와 비밀 값
- [x] `SUPABASE_SERVICE_ROLE_KEY`는 서버 코드에서만 사용 (`lib/supabase/admin.ts`, `import "server-only"` → 클라이언트 번들에 들어가면 빌드 실패)
- [x] service_role 사용처는 두 곳뿐: 공개 조건을 통과한 대본 조회/서명 URL(`lib/scripts/publicScripts.ts`), super_admin 재검증 후 계정 삭제(`app/api/admin/members/[id]/route.ts`)
- [x] service_role 변수명에 `NEXT_PUBLIC_` 없음. 브라우저에는 Supabase URL과 anon key만 노출
- [x] `.env.local.example`에는 이름과 설명만 있음
- [x] `.gitignore`: `.env`, `.env*.local`, `.env*`(예시 파일만 예외), `.vercel`, `node_modules`, `.next`
- [x] 빌드 결과 검사: `.next/static`에서 `service_role`/`SERVICE_ROLE` 0건, 내부 이메일 도메인(`ihbs.local`) 0건 (아래 "점검 명령" 참고)

### 인증과 서버 검증
- [x] 진짜 방어선은 RLS. `proxy.ts`는 화면 접근만 1차 차단
- [x] 서버에서 사용자 확인은 `getUser()` (토큰 검증), `getSession()` 미사용
- [x] proxy: 비로그인 → `/admin/login`, pending → `/admin/pending`, inactive/rejected → 세션 종료 후 안내, staff의 `/admin/members` → `/admin`
- [x] 모든 서버 액션/API가 매번 active + role 재검증 (`lib/admin/crud.ts`의 `adminContext`, `getActiveSuperAdmin`)
- [x] 로그인 실패 메시지는 한 가지("학번 또는 비밀번호가 올바르지 않습니다."). 내부 이메일·DB 오류 상세 미노출
- [x] 쿠키 세션은 `@supabase/ssr` 방식 (`lib/supabase/server.ts`, `lib/supabase/proxy.ts`)
- [x] 학번 → 내부 이메일 변환은 server-only 파일에서만 (`lib/auth/internalEmail.ts`)

### 데이터베이스(RLS)
- [x] 9개 테이블 모두 RLS 활성, 필요한 정책만 추가
- [x] 정책은 `is_active_staff()`, `is_super_admin()` (SECURITY DEFINER, `search_path = ''`) 사용 → 무한 재귀 없음
- [x] profiles: INSERT 정책 없음(가입 트리거만), UPDATE/DELETE는 super_admin만 → 본인이 role/status를 바꿀 경로 없음
- [x] 가입 트리거가 role=staff, status=pending 강제. metadata의 다른 값 무시
- [x] 학번/계정 연결(auth_user_id) 변경 금지, 마지막 super_admin 강등·비활성화·삭제 금지, 자기 자신 강등·삭제 금지 (트리거 + 서버 로직 양쪽)
- [x] 사연/신청곡 INSERT는 WITH CHECK(동의=true, status=pending, 길이, 필수값). 조회/수정/삭제는 staff만. 수정은 `status` 컬럼만(컬럼 권한)
- [x] app_settings는 `is_public`, notices는 `is_public=true`만 일반 공개
- [x] scripts는 일반 사용자 직접 조회 불가. 학생 열람은 서버 API만
- [x] 감사 로그: 클라이언트 INSERT 불가, 트리거와 서버(service_role)만 기록, super_admin만 조회
- [x] 모든 테이블에 CHECK 제약 (상태값, 길이, 형식)
- [x] RLS 테스트 SQL: `docs/SUPABASE_SCHEMA.md` 마지막 절 (`supabase/tests/rls_test.sql`)

### 입력 검증과 스팸 방지
- [x] 사연/신청곡: Route Handler(`/api/requests`)에서 zod 검증 → 길이, 허용 유형, 동의 필수, 공백만 입력 거부, 본문 16KB 제한
- [x] honeypot 필드(가입, 사연), Turnstile은 환경변수로 켜고 끔
- [x] 연속 제출 쿨다운 30초 (쿠키 + 서버 메모리). ⚠️ 서버리스 인스턴스 간 공유되지 않음 → 남용 시 Redis 기반으로 교체 (`lib/security/cooldown.ts`의 shortcut 주석)
- [x] 연락처는 선택. 연락 동의를 안 하면 저장하지 않음
- [x] 사용자 입력은 텍스트로만 렌더링. `dangerouslySetInnerHTML`은 대본 docx 변환 결과 1곳뿐이며 sanitize-html 통과 후 사용(스크립트, 이벤트 핸들러, `javascript:` 링크, 이미지, iframe 제거 — 테스트 있음)

### 파일 업로드 (대본)
- [x] 비공개 버킷 `scripts`, 버킷 설정으로 10MB / MIME 화이트리스트 강제
- [x] 확장자(pdf, docx, hwp, hwpx, txt) + MIME + 용량을 업로드 전에 검사, Storage 정책이 파일명(`uuid.확장자`)과 staff 권한을 서버에서 다시 강제
- [x] 저장 파일명은 무작위 uuid, 원본 파일명은 `scripts.file_name`에만
- [x] 학생은 공개 조건(공개 승인 + 방송 연결 + 휴방 아님 + 방송 종료 후)을 통과한 대본만 300초 signed URL로 열람. 조건 미통과 시 404
- [x] docx는 서버에서 mammoth → sanitize, pdf는 iframe/새 창, hwp/hwpx는 다운로드, 텍스트는 `white-space: pre-wrap`

### 외부 링크
- [x] 모든 `target="_blank"`에 `rel="noopener noreferrer"`
- [x] 입력 URL은 `safeExternalUrl()`로 http/https만 허용 (`javascript:`, `data:`, `file:`, 계정정보 포함 URL 거부, 테스트 있음)
- [x] 인스타그램은 `instagram.com`/`www.instagram.com` 호스트만 (앱 + DB CHECK 양쪽)
- [x] 플레이리스트 링크가 없거나 위험하면 유튜브 검색 링크로 대체

### HTTP 보안 헤더와 배포
- [x] CSP(`default-src 'self'`, Supabase/Turnstile만 허용, `frame-ancestors 'none'`, `object-src 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Powered-By` 제거
- [x] `/admin`, `/api` 응답 `Cache-Control: no-store`
- [x] 서비스 워커는 `/admin`, `/api`, 외부(Supabase) 요청에 관여하지 않음
- [x] 오류 로그에는 오류 코드만 남김 (연락처, 비밀번호, 토큰 미기록)

## 2. Supabase 대시보드에서 직접 확인할 설정

| 위치 | 설정 | 값 |
|---|---|---|
| Authentication → Sign In / Providers → Email | **Confirm email** | **끄기** (학번 가입이 동작하려면 필수) |
| Authentication → Sign In / Providers → Email | Secure email change | 상관없음 (이메일을 쓰지 않음) |
| Authentication → Policies(또는 Passwords) | Minimum password length | **8 이상** |
| Authentication → Policies(또는 Passwords) | Password requirements | **"Letters and digits"** 이상 권장 (숫자만 비밀번호를 서버에서 한 번 더 차단) |
| Authentication → Rate Limits | Sign-ups and sign-ins | 기본값 유지 또는 낮춤. ⚠️ 로그인·가입이 앱 서버를 거치므로 IP 기준 제한이 서버 IP에 걸립니다. 방송국원 규모(수십 명)에서는 문제없지만, "요청이 많습니다" 오류가 잦으면 값을 올리세요 |
| Authentication → Attack Protection | CAPTCHA protection | 앱의 Turnstile(`TURNSTILE_SECRET_KEY`)을 쓰면 **끄기** (토큰은 한 번만 검증 가능). 대신 Supabase 자체 CAPTCHA를 쓰려면 앱의 Turnstile 환경변수를 비우고 코드에서 `captchaToken`을 넘기도록 수정 필요 |
| Authentication → URL Configuration | Site URL | 배포 주소 |
| Storage → `scripts` 버킷 | Public | **꺼짐(비공개)** 확인 |
| Table Editor | 모든 테이블 | "RLS enabled" 표시 확인 |
| SQL Editor | RLS 테스트 | `docs/SUPABASE_SCHEMA.md` 마지막 SQL 실행 → `ALL RLS TESTS PASSED` |

## 3. 키 유출 시 대응 절차

1. **즉시 키 재발급**: Supabase → Project Settings → API (또는 API Keys) → service_role(또는 secret) 키 **Roll/Regenerate**. anon 키가 유출된 경우는 원래 공개용이라 RLS가 막아 주지만, 의심되면 함께 재발급.
2. **배포 환경변수 교체**: Vercel → Project → Settings → Environment Variables에서 `SUPABASE_SERVICE_ROLE_KEY`(필요 시 `NEXT_PUBLIC_SUPABASE_ANON_KEY`) 값을 새 키로 바꾸고 **Redeploy**. 로컬 `.env.local`도 교체.
3. **피해 확인**: Supabase → Logs(API, Auth)에서 비정상 요청 확인, `admin_audit_logs`와 profiles의 role/status 변경 내역 확인, Storage `scripts` 버킷 파일 확인.
4. **계정 점검**: 의심 계정 비활성화, 필요하면 Authentication → Users에서 세션 강제 종료(Sign out user) 또는 비밀번호 재설정.
5. **원인 제거**: 키가 git에 올라갔다면 저장소 기록에서 제거(키 재발급이 우선), 공유된 메신저/문서에서 삭제.
6. Turnstile 비밀키가 유출됐다면 Cloudflare 대시보드에서 위젯의 Secret Key를 rotate 후 `TURNSTILE_SECRET_KEY` 교체.

## 4. 점검 명령 (작업 완료 시 결과)

```bash
npm audit                  # 결과: found 0 vulnerabilities
npm run lint               # 결과: 통과
npm test                   # 결과: 53개 테스트 통과
npm run build              # 결과: 통과
grep -rliE "service_role|SERVICE_ROLE" .next/static/   # 결과: 0건 (빌드 후 실행)
grep -rl "ihbs.local" .next/static/                     # 결과: 0건
```

- RLS 테스트 SQL은 로컬 PGlite(인메모리 Postgres + auth/storage 흉내)에서 통과 확인. **실제 Supabase에서 한 번 더 실행해야 합니다.**

## 5. 알려진 한계 (의도적으로 단순화한 부분)

- CSP에 `'unsafe-inline'` 스크립트 허용 (Next.js 인라인 스크립트 때문. nonce 방식은 모든 페이지를 동적 렌더링해야 해서 보류)
- 쿨다운은 서버 인스턴스 메모리 + 쿠키라 완벽하지 않음. anon 키로 Supabase에 직접 INSERT하는 것도 RLS WITH CHECK 범위 안에서는 가능(학생 제출 기능 특성상). 스팸이 실제로 생기면 Turnstile 켜기 → 그래도 부족하면 INSERT를 서버 전용으로 옮기는 것을 검토
- Supabase 연결 정보가 없으면 `/admin`은 예시 데이터 "미리보기 모드"로 열림(쓰기 불가). 운영 배포에서는 환경변수가 반드시 있어야 함
