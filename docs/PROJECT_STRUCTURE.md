# 프로젝트 구조 (IHBS v2)

Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind CSS v4 + Supabase.

## 폴더

```
app/
  (public)/                 학생 화면 (로그인 없음, 하단 탭바 레이아웃) — URL에 (public)은 안 붙음
    page.tsx                홈: 방송 상태 배너, 바로가기, 오늘의 방송, 플레이리스트, 공지, 소개
    broadcast/              방송 편성표 (오늘 + 특별 편성 + 주간)
    request/                사연·신청곡 보내기
    playlist/               점심방송 플레이리스트
    scripts/, scripts/[id]  공개된 대본 목록 / 상세
    layout.tsx, loading.tsx, error.tsx
  admin/
    (auth)/                 login, signup, pending — 관리자 메뉴 없는 단순 레이아웃
    (dashboard)/            관리자 화면 (layout에서 requireStaffPage로 권한 확인)
      page.tsx              대시보드
      schedules/ scripts/ playlists/ stories/ song-requests/ notices/ members/ settings/
                            각 폴더: page.tsx(화면 조립) + actions.ts(서버 액션, 매번 권한 재검증)
  api/
    requests/               POST 사연·신청곡 접수 (zod 검증, honeypot, Turnstile, 쿨다운)
    scripts/[id]/file/      GET 공개 조건 통과 대본 파일 → 짧은 signed URL
    admin/scripts/[id]/file GET 방송국원용 대본 파일 보기
    admin/members/[id]/     DELETE 방송국원 계정 삭제 (super_admin 재검증 + service_role)
  layout.tsx                metadata / viewport(viewport-fit=cover) / SW 등록
  manifest.ts               PWA manifest
  globals.css               디자인 토큰(색·모서리·그림자·글자 크기) + 탭바/안전영역 스타일
components/
  layout/                   BottomTabBar, AutoRefresh(상태 자동 갱신), ServiceWorkerRegister
  common/                   Button, Card, Banner, States(빈/오류/로딩), StatusBadge, Icons, PageHeader
  cards/                    OnAirBanner, BroadcastCard, PlaylistSongItem, NoticeCard, ShortcutGrid
  forms/                    Field, SubmitButton, Honeypot, Turnstile, RequestForm, useNoResetAction
  admin/                    AdminNav, ResponsiveTable(표↔카드), ConfirmButton, 각 리소스 폼
data/fallback.ts            Supabase 미연결 시 개발용 임시 데이터 (운영 데이터 아님)
types/database.ts           테이블 타입
lib/
  time/kst.ts               한국 시간 계산 (모든 날짜/요일/시각은 여기 함수만 사용)
  broadcast/resolveStatus.ts 방송 상태·다음 방송·대본 공개 판단 (순수 함수 + 테스트)
  supabase/                 env, client(브라우저), server(쿠키), admin(server-only, service_role),
                            public(anon), proxy(세션 갱신), queries(학생용), adminQueries(관리자용)
  auth/                     actions(로그인/가입/로그아웃), session(getUser 기반 권한 확인),
                            permissions(active+role 판정), internalEmail(학번→내부 식별자, server-only)
  admin/                    crud(공통 저장/삭제·권한 재검증·오류 메시지), messages, submission*
  validation/               zod 스키마 (auth, submission, admin) + 테스트
  security/                 safeExternalUrl, turnstile, cooldown, clientIp
  scripts/                  대본 파일 형식 규칙, 공개 대본 조회(server-only), HTML sanitize
  playlist/group.ts         날짜별 묶기 (오늘 우선, 미래 숨김)
  theme.ts                  manifest/브라우저 테마색 (globals.css와 같은 값)
proxy.ts                    /admin 접근 1차 차단 (Next 16에서 middleware → proxy로 이름 변경)
public/                     icons/(PNG 4종), sw.js(서비스 워커), offline.html
supabase/
  migrations/0001~0005      테이블, 함수·트리거, RLS, Storage, 기본 설정
  tests/rls_test.sql        RLS 검증 SQL
  SCHEMA_INTRO.md           SUPABASE_SCHEMA.md 머리말
scripts/
  generate-icons.mjs        임시 아이콘 생성 (npm run icons)
  build-schema-doc.mjs      docs/SUPABASE_SCHEMA.md 생성 (npm run docs:schema)
docs/                       이 문서들
```

## 규칙

- 페이지 파일은 화면 조립만, 반복 UI는 `components/`로.
- Supabase 접근은 `lib/supabase/`, 인증은 `lib/auth/`, 타입은 `types/`, 임시 데이터는 `data/`.
- service_role을 쓰는 코드는 `lib/supabase/admin.ts`를 통해서만, 그 파일을 import하는 곳은 모두 server-only.
- 시간 계산은 `lib/time/kst.ts`만 사용. `getDay()`, `getHours()`, `toISOString().split("T")` 금지.
- 방송 상태는 DB에 저장하지 않고 `resolveStatus.ts`로 계산. 수동 값은 휴방뿐.
- 서버 액션/API는 UI 노출 여부와 상관없이 매번 권한을 다시 확인.

## npm 스크립트

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 (http://localhost:3000) |
| `npm run build` / `npm start` | 운영 빌드 / 실행 |
| `npm run lint` | ESLint |
| `npm test` | vitest 단위 테스트 |
| `npm run icons` | 임시 아이콘 다시 생성 |
| `npm run docs:schema` | SQL → docs/SUPABASE_SCHEMA.md 재생성 |

## 추가한 외부 라이브러리와 이유

- `@supabase/supabase-js`, `@supabase/ssr`: Supabase Auth/DB/Storage, 쿠키 기반 세션 (요구사항)
- `zod`: 서버 입력 검증 (요구사항)
- `server-only`: service_role 등 서버 전용 코드가 클라이언트 번들에 들어가면 빌드 실패하게 함
- `mammoth`: docx 대본을 웹에서 보여주기 위한 HTML 변환
- `sanitize-html`: 변환된 HTML에서 스크립트/이벤트/위험 링크 제거 (jsdom이 필요 없는 순수 Node 라이브러리라 isomorphic-dompurify 대신 선택)
- `vitest` (개발용): 시간·상태 계산, 검증, sanitize 단위 테스트
- `@types/sanitize-html` (개발용): 타입
