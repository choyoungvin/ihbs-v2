# IHBS v2

인하공업전문대학 교육방송국 **IHBS** 운영용 PWA 웹앱.

- **학우(로그인 없음)**: 방송 편성표와 실시간 방송 상태, 사연·신청곡 보내기, 점심방송 플레이리스트(유튜브 연결), 방송 종료 후 공개되는 대본, 인스타그램 건의함
- **방송국원(학번 + 비밀번호)**: 스케줄·대본·플레이리스트·사연·신청곡·공지·설정 관리. 가입은 "신청 → 최고관리자 승인"
- 방송 상태(예정/방송 중/종료)는 저장하지 않고 **한국 시간 기준으로 자동 계산**

기술: Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Auth, Postgres + RLS, Storage) · zod · vitest

## 실행 방법

필요: Node.js 20 이상 (개발 시 v25에서 확인), npm

```bash
npm install
```

```bash
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

- `.env.local`이 없으면 **개발용 예시 데이터(fallback)**로 화면이 뜨고, `/admin`은 "미리보기 모드"(저장 불가)로 열립니다.
- Supabase를 연결하려면 `.env.local.example`을 복사해 `.env.local`을 만들고 값을 채운 뒤 개발 서버를 다시 시작하세요. 설정 순서는 [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md)에 있습니다.

```bash
cp .env.local.example .env.local
```

### 확인 명령

```bash
npm run lint
```

```bash
npm test
```

```bash
npm run build
```

운영 모드로 실행해 보기 (서비스 워커는 운영 모드에서만 등록됩니다):

```bash
npm run build && npm start
```

## 배포 (Vercel 기준)

1. GitHub 등에 저장소를 올리고 Vercel에서 Import
2. Settings → Environment Variables에 `.env.local.example`의 변수 이름 그대로 등록 (`SUPABASE_SERVICE_ROLE_KEY`는 NEXT_PUBLIC 없이)
3. Deploy. **환경변수를 바꾸면 다시 배포**해야 합니다 (CSP에 Supabase 주소가 빌드 시점에 들어갑니다)
4. Supabase → Authentication → URL Configuration의 Site URL을 배포 주소로

## 문서

| 문서 | 내용 |
|---|---|
| [PROGRESS.md](PROGRESS.md) | 단계별 작업 기록, 판단 근거, **사용자가 직접 할 일** |
| [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) | Supabase 설정, 최초 최고관리자 생성, 운영, 아이콘/색상 교체, 실기기 PWA 체크리스트 |
| [docs/SUPABASE_SCHEMA.md](docs/SUPABASE_SCHEMA.md) | 실행할 SQL 전체 + RLS 테스트 SQL |
| [docs/SECURITY.md](docs/SECURITY.md) | 보안 체크리스트, 대시보드 설정, 키 유출 대응 |
| [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md) | 폴더 구조, 코드 규칙, 라이브러리 |
| [docs/NEXT_STEPS.md](docs/NEXT_STEPS.md) | 다음 개발 제안 |

원본 요구사항: [ihbs-v2-prompt.md](ihbs-v2-prompt.md)
