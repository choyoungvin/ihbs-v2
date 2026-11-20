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
