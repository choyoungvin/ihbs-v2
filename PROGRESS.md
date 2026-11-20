# IHBS v2 진행 상황

> 각 단계 종료 시 `npm run lint` / `npm run build`(+ 테스트)를 실행하고 통과한 뒤 커밋합니다.

## 내가 할 일 (사용자가 직접 해야 하는 작업)

_마지막 단계에서 순서대로 정리합니다._

## 판단 기록 (질문 대신 내린 결정)

- **create-next-app 실행 방식**: 폴더에 `ihbs-v2-prompt.md`가 있어 create-next-app이 거부했음. 삭제하지 않고 `docs/`로 잠시 옮겨 설치한 뒤 다시 루트로 되돌림(mv만 사용).
- **Next.js 버전**: create-next-app이 설치한 `next@16.4.6` (App Router, Turbopack). 이 버전 규칙에 따라 미들웨어 파일은 `proxy.ts`로 작성.
- **cacheComponents 비활성화**: 기본 템플릿이 `cacheComponents: true`, `partialPrefetching: true`를 켜 둠. 이 앱은 거의 모든 화면이 "현재 KST 시각"과 로그인 쿠키에 의존하는 동적 화면이라, 이전 캐시 모델(공식 지원: `caching-without-cache-components` 가이드)로 두고 `export const dynamic = "force-dynamic"`으로 매 요청 서버 계산을 보장함.
- **.gitignore**: `.env*` 전체 무시 + `!.env.local.example` 예외. `.env`, `.env*.local`, `.vercel`, `node_modules`, `.next`가 포함됨을 첫 커밋 전 `git check-ignore`로 확인.
- **CSP**: Next.js가 인라인 스크립트를 삽입하므로 nonce 없이 `script-src 'unsafe-inline'` 허용. Supabase 도메인은 빌드 시 `NEXT_PUBLIC_SUPABASE_URL`에서 읽어 connect/img/frame-src에 추가.

## 확인 필요 (삭제가 필요하지만 하지 않은 것)

- `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`: create-next-app 기본 파일, 사용하지 않음. 직접 삭제 권장.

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
