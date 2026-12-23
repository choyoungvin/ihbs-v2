# IHBS v2 진행 상황

> 각 단계 종료 시 `npm run lint` / `npm run build`(+ 테스트)를 실행하고 통과한 뒤 커밋합니다.

## 내가 할 일 (사용자가 직접 해야 하는 작업, 순서대로)

1. [ ] **Supabase 프로젝트 생성** (Region: Seoul 권장) — `docs/ADMIN_GUIDE.md` 1절
2. [ ] **SQL 실행**: SQL Editor에서 `docs/SUPABASE_SCHEMA.md`의 1~6번 블록 순서대로 실행
3. [ ] **RLS 테스트 실행**: 같은 문서 마지막 SQL → `ALL RLS TESTS PASSED` 확인 (실패 시 `FAIL:` 메시지를 알려 주세요)
4. [ ] **이메일 확인(Confirm email) 끄기**: Authentication → Sign In / Providers → Email
5. [ ] **비밀번호 정책·Rate limit·Storage 비공개 확인**: `docs/SECURITY.md` 2절 표
6. [ ] **`.env.local` 작성**: `.env.local.example` 복사 후 URL, anon key, service_role key 입력 (Turnstile은 선택)
7. [ ] **최초 최고관리자 생성**: Authentication → Users에서 `학번@ihbs.local` 사용자 생성 → SQL로 super_admin/active 지정 — `docs/ADMIN_GUIDE.md` 2절
8. [ ] **로컬에서 흐름 확인**: `npm run dev` → `/admin/login` 로그인 → 다른 학번으로 `/admin/signup` 가입 신청 → 승인 → 방송/대본(파일 포함)/플레이리스트/공지/설정 입력 → 학생 화면 확인
9. [ ] **설정 메뉴에서 인스타그램 주소 입력** (건의함 탭 연결)
10. [ ] **배포** (Vercel 등) + 환경변수 등록 + Supabase Site URL 설정 — README "배포"
11. [ ] **실제 폰 테스트**: 아이폰 Safari / 갤럭시 Chrome에서 홈 화면 추가 후 `docs/ADMIN_GUIDE.md` 6절 체크리스트
12. [ ] **학교 공식 색상 HEX·로고 PNG 적용** (현재 임시 네이비 `#233988`, 임시 아이콘) — `docs/ADMIN_GUIDE.md` 4~5절
13. [ ] **사연 개인정보 보관 기간 확정**: 현재 화면 문구는 "접수일로부터 6개월 후 삭제". 다르면 문구 수정, 학기마다 오래된 사연 삭제
14. [ ] (선택) 아래 "확인 필요"의 사용하지 않는 파일 직접 삭제

## 판단 기록 (질문 대신 내린 결정)

- **create-next-app 실행 방식**: 폴더에 `ihbs-v2-prompt.md`가 있어 create-next-app이 거부했음. 삭제하지 않고 `docs/`로 잠시 옮겨 설치한 뒤 다시 루트로 되돌림(mv만 사용).
- **Next.js 버전**: create-next-app이 설치한 `next@16.4.6` (App Router, Turbopack). 이 버전 규칙에 따라 미들웨어 파일은 `proxy.ts`로 작성.
- **cacheComponents 비활성화**: 기본 템플릿이 `cacheComponents: true`, `partialPrefetching: true`를 켜 둠. 이 앱은 거의 모든 화면이 "현재 KST 시각"과 로그인 쿠키에 의존하는 동적 화면이라, 이전 캐시 모델(공식 지원: `caching-without-cache-components` 가이드)로 두고 `export const dynamic = "force-dynamic"`으로 매 요청 서버 계산을 보장함.
- **.gitignore**: `.env*` 전체 무시 + `!.env.local.example` 예외. `.env`, `.env*.local`, `.vercel`, `node_modules`, `.next`가 포함됨을 첫 커밋 전 `git check-ignore`로 확인.
- **CSP**: Next.js가 인라인 스크립트를 삽입하므로 nonce 없이 `script-src 'unsafe-inline'` 허용. Supabase 도메인은 빌드 시 `NEXT_PUBLIC_SUPABASE_URL`에서 읽어 connect/img/frame-src에 추가.

## 확인 필요 (삭제가 필요하지만 하지 않은 것)

- `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`: create-next-app 기본 파일, 사용하지 않음. 직접 삭제 권장.
- `components/common/ExternalLink.tsx`: 만들었지만 결국 사용하지 않음(외부 링크는 각 컴포넌트에서 직접 `rel="noopener noreferrer"` 적용). 삭제해도 됨.
- `.claude/launch.json`: 개발 서버 미리보기용 설정 파일. 필요 없으면 삭제해도 됨.
- `components/admin/PlaylistForm.tsx` + `app/admin/(dashboard)/playlists/actions.ts`의 `savePlaylistItem`: 플레이리스트를 날짜 단위로 수정하게 바꾸면서 쓰지 않음. 파일 삭제 후 `savePlaylistItem` 함수도 지우면 됨.
- `logo-options.png`, `abc-options.png`, `onair-options.png`: 디자인 비교용 이미지(커밋 안 됨). 지워도 됨.

---

## 1단계: 프로젝트 초기화 ✅

- 한 일: `git init`, Next.js 16 + TypeScript + Tailwind v4 + ESLint 설치, `.gitignore` 보강, `.env.local.example` 작성(값 없음), `next.config.ts`에 보안 헤더(CSP, nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy)와 `/admin`, `/api` `Cache-Control: no-store`, `poweredByHeader: false`.
- lint: 통과 / build: 통과
- 내가 확인할 것: 없음

## 2단계: 디자인 토큰, 공통 컴포넌트, 레이아웃, 탭바, PWA 기본 ✅

- 한 일:
  - `app/globals.css`에 색상/모서리/그림자/글자 크기(3단계) 토큰 정의 (색은 이 파일 한 곳에서 교체). 학교 공식 HEX가 비어 있어 임시로 `#233988`(프롬프트 예시 네이비) 사용.
  - 공통 컴포넌트: `components/common` (Card, Button/LinkButton, ExternalLink, PageHeader, Empty/Error/Skeleton, Banner, Icons)
  - 하단 탭바 `components/layout/BottomTabBar.tsx`: 5탭, `viewport-fit=cover` + `env(safe-area-inset-bottom)` 패딩, 탭 높이 56px, 터치영역=버튼 전체, `touch-action: manipulation`, `-webkit-touch-callout: none`, `:active` 축소 피드백, `next/link prefetch`, 인스타 미설정 시 탭바 위 토스트 "준비 중".
  - 공개 화면 레이아웃 `app/(public)/layout.tsx` (본문 하단 여백 = 탭바 + 안전영역), `loading.tsx` 스켈레톤.
  - PWA: `app/manifest.ts`, PNG 아이콘 4종(`scripts/generate-icons.mjs`로 생성, 외부 라이브러리 없음), `metadata`/`viewport` API만 사용, `public/sw.js`(8단계에서 재점검), `public/offline.html`, 프로덕션에서만 SW 등록.
  - `types/database.ts`, `data/fallback.ts`(개발용 임시 데이터), `lib/security/safeExternalUrl.ts`.
- 판단: manifest는 `public/manifest.json` 대신 Next.js 공식 `app/manifest.ts` 사용(테마색을 `lib/theme.ts`에서 가져와 중복 최소화). 높이는 `100dvh`만 사용.
- lint: 통과 / build: 통과
- 내가 확인할 것: 아이콘은 임시(남색 바탕 + IHBS 글자). 실제 로고로 교체 필요.

## 3단계: Supabase 스키마, RLS, 트리거, 클라이언트 구조 ✅

- 한 일:
  - `supabase/migrations/0001~0005` (테이블+CHECK, 헬퍼 함수/가입 트리거/최고관리자 보호/감사 로그 트리거, RLS, Storage 비공개 버킷, 기본 설정 값)
  - `supabase/tests/rls_test.sql`: anon / pending / inactive / staff / super_admin 관점 RLS 테스트 (트랜잭션 + rollback)
  - `docs/SUPABASE_SCHEMA.md`: `npm run docs:schema`로 위 SQL에서 자동 생성 (문서와 SQL이 어긋나지 않게)
  - `lib/supabase/{env,client,server,admin(server-only),queries}.ts`, `lib/auth/{permissions,session,internalEmail}.ts`
- 검증: 로컬에 Postgres가 없어 scratchpad에 PGlite(인메모리 Postgres)를 설치하고 auth/storage 스키마를 흉내 낸 뒤 마이그레이션 + RLS 테스트 실행 → `ALL RLS TESTS PASSED`. 일부러 정책을 깨뜨리면(anon 조회 허용, 보호 트리거 삭제) 테스트가 실패하는 것도 확인. (실제 Supabase에서의 실행은 사용자가 확인)
- 판단:
  - `pgcrypto` 확장 생성 줄 제거: `gen_random_uuid()`는 Postgres 13+ 기본 내장.
  - 사연/신청곡 "내용 수정 불가"를 컬럼 권한(`grant update (status)`)으로 DB에서 강제.
  - 감사 로그는 DB 트리거가 자동 기록 → 클라이언트가 로그를 위조할 경로 없음.
  - 대본 파일 업로드: Vercel 서버리스 함수 요청 크기 제한(4.5MB) 때문에 10MB 파일을 서버 경유로 올릴 수 없음. 그래서 **staff 브라우저 → 비공개 버킷 직접 업로드**로 결정. 크기(10MB)·MIME은 버킷 설정, 파일명(uuid.확장자)·권한은 Storage 정책이 서버 측에서 강제.
  - 가입 트리거는 이메일이 `학번@ihbs.local` 형식이 아니면 가입을 거부(대시보드에서 다른 형식 이메일로 사용자를 만들면 오류가 남 → ADMIN_GUIDE에 안내).
- lint: 통과 / build: 통과
- 내가 확인할 것: 실제 Supabase SQL Editor에서 0001~0005 실행 후 RLS 테스트 실행

## 4단계: 인증 (로그인, 가입 신청, 승인 대기, proxy, 권한 검증) ✅

- 한 일:
  - `/admin/login`, `/admin/signup`, `/admin/pending` (`app/admin/(auth)/`), 관리자 공통 레이아웃 `app/admin/(dashboard)/layout.tsx` (메뉴, members는 super_admin에게만 표시, 로그아웃).
  - 서버 액션 `lib/auth/actions.ts`: zod 검증 → 학번을 서버에서만 내부 이메일로 변환(`lib/auth/internalEmail.ts`, server-only) → Supabase Auth. 로그인 실패는 항상 "학번 또는 비밀번호가 올바르지 않습니다." 한 가지 메시지.
  - 가입: metadata에 student_id/name/department만 전달(role/status 미전송, DB 트리거가 staff/pending 강제), 약한 비밀번호 거부(8자 미만, 숫자만, 같은 문자 반복, 학번 포함), honeypot, 선택형 Turnstile(`NEXT_PUBLIC_TURNSTILE_SITE_KEY`+`TURNSTILE_SECRET_KEY` 둘 다 있을 때만 켜짐), 중복 학번은 "이미 가입 신청된 학번입니다."
  - `proxy.ts` (Next 16의 middleware 대체): 비로그인 → login, pending → pending, inactive/rejected → 세션 종료 후 login 안내, staff의 /admin/members → /admin. 세션 확인은 `getUser()`.
  - 서버 측 재검증 헬퍼 `lib/auth/session.ts` (`requireStaffPage`, `getActiveStaff`, `getActiveSuperAdmin`) — 7단계 서버 액션/API에서 매번 사용.
- 판단:
  - 로그인/가입은 서버 액션에서 처리(검증·오류 메시지 통제, 내부 이메일 변환이 클라이언트 번들에 안 들어감). 단점: Supabase Auth의 IP별 rate limit이 서버 IP 기준으로 걸림 → SECURITY.md에 안내.
  - Supabase 미연결 시 `/admin`은 "미리보기 모드"(예시 데이터 + 경고 배너, 모든 쓰기 차단). 연결되면 이 모드는 자동으로 사라짐.
- lint: 통과 / build: 통과
- 내가 확인할 것: Supabase 연결 후 실제 가입 → 승인 → 로그인 흐름 (Supabase 없이 자동 테스트 불가)

## 5단계: 시간 자동화 (KST 유틸, 방송 상태 계산, 단위 테스트) ✅

- 한 일:
  - `lib/time/kst.ts`: getKstNow, getKstDateString, getKstDayOfWeek, timeToMinutes, kstToEpochMs, addDays, formatKstDate 등. 한국은 일광절약시간이 없어 UTC+9 고정 오프셋 + `getUTC*`로 계산(서버 로컬 시간대와 무관).
  - `lib/broadcast/resolveStatus.ts`: 현재 시각을 인자로 받는 순수 함수 — 오늘 방송 목록(어제 시작한 자정 넘김 방송 포함), 지금 방송 중, 다음 방송과 남은 시간, 다음 상태 변화 시각(갱신 타이머용), 주간 편성표, **대본 공개 판단(isScriptVisible)**.
  - vitest 단위 테스트 33개 (`npm test`): KST 00~09시, 시작/종료 직전·직후, 자정 넘김, 휴방(weekly 특정일/date), 일→월 경계, weekly+date 혼합, 대본 공개 규칙(종료 직전/직후, 휴방, 자정 넘김, 미연결, 미승인), safeExternalUrl.
- 판단: weekly 방송의 `is_cancelled=true`는 "모든 회차 휴방"으로 처리. 대본 날짜가 연결된 방송의 요일/날짜와 맞지 않으면 공개하지 않음(관리자 저장 시에도 검사).
- test: 33 통과 / lint: 통과 / build: 통과
- 내가 확인할 것: 없음

## 6단계: 학생용 화면 ✅

- 한 일:
  - 홈(`/`): 로고·KST 날짜·환영 문구, 방송 상태 배너(ON AIR 맥박 표시 + 남은 시간/종료 시각, 아니면 "다음 방송 · N시간 N분 후" / "오늘 방송 종료" / 다음 일정), 바로가기 5개(인스타그램·플레이리스트·대본·사연·신청곡), 오늘의 방송, 플레이리스트 미리보기, 공지, 소개.
  - `/broadcast`(오늘 + 14일 내 특별 편성 + 요일별 주간 편성표), `/request`(사연/신청곡/축하/고민/제보 한 화면), `/playlist`(날짜별, 오늘 맨 위), `/scripts`, `/scripts/[id]`.
  - `components/layout/AutoRefresh.tsx`: 30초마다 + 앱 복귀(visibilitychange/focus) 시 `router.refresh()`, 다음 시작/종료 시각에 1회 갱신(지연 시간은 서버 시각으로 계산 → 기기 시계 무관).
  - `POST /api/requests`: zod 검증(길이, 허용 유형, 동의 필수, 공백만 입력 거부), honeypot, 선택형 Turnstile, 10초 쿨다운(쿠키 + IP 메모리), anon 권한으로 insert(RLS WITH CHECK). 오류 로그에 개인정보 없음.
  - 대본: `lib/scripts/publicScripts.ts`(server-only, service_role은 "공개 조건 통과 대본 조회/서명 URL"에만 사용), `GET /api/scripts/[id]/file`(조건 통과 시 300초 signed URL로 302, 아니면 404). docx는 서버에서 mammoth → sanitize-html, txt는 pre-wrap 텍스트, pdf는 iframe + 새 창, hwp/hwpx는 다운로드.
  - 테스트 추가: 사연 검증, docx HTML sanitize, 플레이리스트 정렬 (총 45개 통과).
- 확인: `next start`로 띄워 전 경로 200 응답, 보안 헤더/`/admin`·`/api` no-store, 사연 API 검증·honeypot·미연결 시 503 안내 확인. 브라우저(375×812)에서 홈, 신청곡 폼, 건의함 "준비 중" 토스트가 탭바 위에 뜨는 것 확인.
- 판단:
  - 플레이리스트: 미래 날짜(미리 등록한 내일 목록)는 학생에게 숨기고 자정이 지나면 자동 노출.
  - 사연 개인정보 보관 기간 문구를 "접수일로부터 6개월 후 삭제"로 표기 (자동 삭제 기능은 없음 → 관리자가 주기적으로 삭제. "내가 할 일" 참고).
  - 없는 대본 주소는 "볼 수 없는 대본이에요" 화면 (스트리밍 렌더링 특성상 HTTP 상태는 200, noindex).
- lint: 통과 / build: 통과 / test: 45 통과
- 내가 확인할 것: 실제 데이터가 들어간 상태에서의 화면, 대본 파일(pdf/docx/hwp) 열람

## 7단계: 관리자 화면 ✅

- 한 일:
  - 대시보드(KST 기준 오늘의 방송 자동 상태, 등록 방송 수, 미확인 사연/신청곡, 오늘 플레이리스트 등록 여부, 대본 수, 방송국원 수, 승인 대기 수는 super_admin만), 방송 스케줄(weekly/date, 휴방: 전체/특정 날짜, 상태 선택 칸 없음), 대본(방송 연결 + 날짜, 텍스트, 파일 업로드, 공개 승인, 학생 공개 상태 자동 표시), 플레이리스트, 사연·신청곡(상태 필터, 상태 변경, 삭제, 내용 수정 불가), 공지, 방송국원 관리(승인 대기/활성/비활성/거절 탭, 승인·거절·비활성화·재활성화·권한 변경·삭제, 최근 감사 로그), 설정(인스타그램 주소 검증, 대표 이메일 공개 여부).
  - 재사용 구조: `lib/admin/crud.ts`(매 액션마다 active+role 재검증, 저장/삭제 공통 함수, DB 오류 → 한국어 메시지), `ResponsiveTable`(데스크톱 표 / 모바일 카드), `ConfirmButton`(삭제·상태 변경 전 확인), `FormCard`, `AdminHeader`(처리 결과 메시지).
  - 대본 파일: 브라우저에서 비공개 버킷에 `uuid.확장자`로 직접 업로드(확장자+MIME+10MB 사전 검사, 서버 측은 버킷 설정·Storage 정책이 강제), 교체·삭제 시 이전 파일도 삭제. 방송국원용 파일 보기 `GET /api/admin/scripts/[id]/file`(권한 재검증 후 60초 signed URL).
  - 계정 삭제 `DELETE /api/admin/members/[id]`: 호출자 super_admin 재검증 → 자기 자신/마지막 super_admin 차단 → service_role로 Auth 사용자 삭제 → 감사 로그 기록. 최고관리자 지정은 대상 학번을 다시 입력해야 하며 서버에서도 일치 확인.
  - zod 관리자 스키마 테스트 추가 (총 53개 통과).
- 발견·수정한 문제: React 19의 `<form action>`은 제출 후 입력값을 자동으로 비워서, 검증 오류 시 입력이 사라짐 → `components/forms/useNoResetAction.ts`로 모든 폼(로그인·가입 포함)을 onSubmit 방식으로 바꿔 해결. 브라우저에서 미리보기 모드 저장 시 안내 메시지가 뜨고 입력값이 유지되는 것 확인.
- 확인: 관리자 전 경로 200(미리보기 모드), 비로그인 상태 파일/삭제 API는 403, 모바일 카드·데스크톱 표 레이아웃 확인.
- lint: 통과 / build: 통과 / test: 53 통과
- 내가 확인할 것: Supabase 연결 후 실제 CRUD, 파일 업로드, 승인/권한 변경/삭제 흐름

## 8단계: 서비스 워커 점검, 보안 점검, 문서 ✅

- 서비스 워커(`public/sw.js`) 점검: HTML 이동은 네트워크 우선(HTML은 캐시하지 않음, 오프라인이면 `/offline.html`), `_next/static`·`/icons`·폰트만 캐시, `/admin`·`/api`·외부(Supabase) 요청은 관여하지 않음, `CACHE_VERSION` 변경 시 이전 캐시 삭제. 경로 판정 함수를 node로 직접 검증(`/admin`, `/admin/*`, `/api/*`, Supabase 도메인 제외 / `/administrator`는 오판하지 않음). `/sw.js`는 `no-cache` 헤더.
- 보안 점검 결과:
  - `npm audit`: **0 vulnerabilities**
  - 빌드 결과 `.next/static`에서 `service_role`/`SERVICE_ROLE` **0건**, 내부 이메일 도메인 `ihbs.local` **0건**
  - service_role 사용 파일: `lib/supabase/admin.ts`(server-only), 이를 쓰는 `lib/scripts/publicScripts.ts`(server-only), `app/api/admin/members/[id]/route.ts`(서버 라우트) 뿐. 클라이언트 컴포넌트가 서버 모듈을 import하는 곳 없음.
  - `NEXT_PUBLIC_`이 붙은 서비스 키 없음, git에 올라간 env 파일은 `.env.local.example`(값 없음)뿐
  - `dangerouslySetInnerHTML`은 sanitize된 docx 대본 1곳뿐, 모든 `target="_blank"`에 `rel="noopener noreferrer"`
  - RLS 테스트 SQL: 3단계에서 PGlite로 통과 확인 (실제 Supabase에서 재확인 필요)
- 문서: `docs/SECURITY.md`(체크리스트, 대시보드 설정 표, 키 유출 대응), `docs/ADMIN_GUIDE.md`(Supabase 설정, 이메일 확인 끄기, 최초 최고관리자 생성, 운영, 아이콘·색상 교체, **아이폰/갤럭시 실기기 체크리스트**), `docs/PROJECT_STRUCTURE.md`(구조, 규칙, 라이브러리 추가 이유), `docs/NEXT_STEPS.md`, `docs/SUPABASE_SCHEMA.md`(재생성).
- 추가 수정: 기본 Next.js `app/favicon.ico`를 IHBS 아이콘으로 교체(아이콘 스크립트에서 생성). 첫 시도에서 Turbopack이 "ICO 안의 PNG는 RGBA여야 한다"며 빌드 실패 → PNG를 RGBA로 생성하도록 고쳐 해결(1회 수정).
- lint: 통과 / build: 통과 / test: 53 통과
- 내가 확인할 것: `docs/ADMIN_GUIDE.md` 6절 실기기 체크리스트

## 9단계: 실행 안내와 다음 단계 ✅

- `README.md`: 서비스 소개, 실행 방법(`npm install` → `npm run dev`, `.env.local` 없이도 동작), 확인 명령, 배포 방법, 문서 목록.
- 다음 개발 제안: `docs/NEXT_STEPS.md`.
- 사용자가 직접 할 일: 이 파일 맨 위 "내가 할 일" 목록(순서대로 정리).

## 추가: 비밀번호 변경·초기화 ✅

- 한 일: `/admin/account`(내 계정)에서 본인 비밀번호 변경 (현재 비밀번호 재확인, 가입과 같은 규칙, 변경 후 다른 기기 로그아웃). 방송국원 메뉴에 최고관리자용 "비밀번호 초기화" (임시 비밀번호 10자 생성 → service_role로 설정 → 화면에 1회 표시, 감사 로그 `member.password_reset`)
- 통과: lint ✅ / test 57개 ✅ / build ✅ (DB 변경 없음, SQL 다시 실행할 필요 없음)
- 판단: 임시 비밀번호는 URL·로그에 남기지 않고 액션 응답으로만 전달. 첫 로그인 시 강제 변경은 DB 컬럼 추가가 필요해 생략(안내 문구로 대신)
- 내가 확인할 것: 실제 Supabase에서 ① 내 계정 → 비밀번호 변경 후 새 비밀번호로 로그인 ② 테스트 국원 계정 초기화 → 임시 비밀번호로 로그인

## 완료 기준 대비 현황

| 기준 | 상태 |
|---|---|
| 폴더 안에 프로젝트 생성, `npm run build` 통과 | ✅ |
| 학생이 로그인 없이 홈/방송/사연·신청곡/플레이리스트/대본 사용, 건의함은 인스타그램 | ✅ (인스타 주소는 설정에서 입력 필요) |
| 방송 상태 자동 전환, KST 0~9시 날짜/요일 정확 | ✅ 단위 테스트로 검증 |
| 홈에서 방송 중 여부·남은 시간 확인 | ✅ |
| 플레이리스트 곡 제목 → 유튜브(직접/검색) | ✅ |
| 가입 신청 → super_admin 승인 후에만 관리자 기능 | ✅ (실제 Supabase에서 확인 필요) |
| pending/inactive/rejected는 RLS 수준에서도 차단 | ✅ PGlite RLS 테스트 통과 (실제 Supabase에서 재확인 필요) |
| staff는 계정 관리 불가, 마지막 super_admin 삭제/강등 불가 | ✅ 트리거 + 서버 로직 |
| 대본은 비공개 버킷, 공개분만 signed URL | ✅ |
| service_role 키가 클라이언트 코드·빌드 결과에 없음 | ✅ 검색 0건 |
| 외부 링크 http/https 검증 + noopener noreferrer | ✅ |
| 아이폰/갤럭시 탭바 안전영역·한 번에 눌림 | ⏳ 코드 적용 + 체크리스트 작성, **실기기 확인은 사용자가 직접** |
| 서비스 워커가 관리자/API/Supabase 응답을 캐시하지 않음 | ✅ |
| 문서 6종 + README | ✅ |
| 코드 수정 없이 관리자 페이지에서 운영 데이터 관리 | ✅ |

## 수습국원 삭제 권한, 플레이리스트 저장, 접수 보관 기간
- 0013 직접 삭제 제한 및 날짜별 RPC로 일괄 교체. 같은 날짜 중복 등록·오래된 수정 화면은 거부. 수습의 대본 교체 전 파일은 저장소에 보존.
- 0014 한국 시간 매일 03시 접수 6개월 경과 건 삭제. 기존 자료도 포함.
- lint, Vitest 84개, 로컬 PGlite RLS·롤백·저장소 모의 정책·보관 기간 통과. 기본 빌드는 포트 권한 차단, Webpack 빌드 통과(설정 조회 경고).
### 내가 할 일
- 검토 후 0013과 새 앱을 함께 적용(전환 중 편집 중지). 만료 건수 확인 후 0014 실행 및 Supabase Cron 실행 이력 확인. 실제 Storage와 운영 예약 실행 미검증.
