중요 안전 규칙:
모든 파일 생성, 수정, 삭제 작업은 반드시 ~/Desktop/ihbs-v2 폴더 내부에서만 수행해줘.
(맥 기준 절대 경로는 /Users/joker/Desktop/ihbs-v2 이다. 작업 시작 시 `pwd`와 `echo $HOME`으로 실제 경로를 확인하고 그 경로를 기준으로 삼아줘.)
~/Desktop/ihbs-v2 외부의 파일이나 폴더는 절대 수정하거나 삭제하지 마.
파일 삭제가 필요한 경우 먼저 삭제 대상 목록을 보여주고 내 확인을 받은 뒤 진행해줘.
`rm -rf`, 상위 폴더 대상 명령, 홈 디렉터리 전체를 대상으로 하는 명령은 사용하지 마.
`.env.local`의 내용(키 값)은 채팅 출력, 로그, 문서, 커밋 어디에도 노출하지 마.

# 프로젝트명
IHBS 방송국 전용 PWA 웹앱 v2.

# 0. 작업 전제

이 프로젝트는 완전히 새로 시작한다. 이전 버전(ver1)의 코드, 설정, 키는 사용하지 않는다.

프로젝트 경로: ~/Desktop/ihbs-v2

- 프로젝트 관련 파일은 이 폴더 안에서만 관리할 것
- 이미 이 폴더가 만들어져 있으면 폴더 안에서 바로 프로젝트를 초기화할 것 (하위 폴더를 한 겹 더 만들지 말 것)
- 단순 시연용이 아니라 실제 인하공업전문대학 교육방송국 IHBS에서 운영할 목적의 서비스다
- 일반 학우와 방송국원의 사용 범위를 명확히 구분할 것
- 데이터는 코드를 직접 수정하는 방식이 아니라 관리자 페이지에서 추가/수정/삭제할 수 있어야 한다
- 한 파일에 모든 코드를 몰아넣지 말고 역할별로 분리할 것
- 추후 수정과 확장이 쉽도록 폴더 구조와 파일명을 명확하게 만들 것
- 앱스토어용 네이티브 앱이 아니라, 모바일에서 홈 화면에 추가하면 앱처럼 실행되는 PWA 형태로 만들 것
- Next.js는 create-next-app이 설치하는 최신 안정 버전(App Router)을 사용하고, 설치된 버전의 공식 규칙(예: middleware/proxy 파일명, cookies() 비동기 처리)을 따를 것

---

# 1. 서비스 목표

IHBS는 인하공업전문대학 교육방송국이다. 실제 운영용 웹앱/PWA를 만든다.

일반 학우는 로그인 없이 다음 기능을 사용한다.

- 방송 편성표 확인 및 현재 방송 중 여부 확인
- 사연 보내기
- 신청곡 보내기
- 점심방송 플레이리스트 확인 (곡 제목을 누르면 유튜브로 이동)
- 공개된 방송 대본 열람
- 방송국 인스타그램으로 이동 (건의는 인스타그램 DM으로 받는다)

방송국원은 학번 + 비밀번호로 로그인하여 운영 데이터를 관리한다.

- 방송 스케줄 추가/수정/삭제
- 방송 대본 업로드/수정/삭제
- 점심방송 플레이리스트 추가/수정/삭제
- 접수된 사연 확인 및 상태 변경
- 접수된 신청곡 확인 및 상태 변경
- 공지 또는 안내 관리
- 방송국 기본 정보 관리

방송국원 가입은 "가입 신청 → 최고관리자 승인" 방식이다.
방송국원 계정 승인/거절/비활성화/삭제/권한 변경은 최고관리자만 할 수 있다.

---

# 2. v2 핵심 변경점 (반드시 반영)

1. 시간·날짜 기반 UI 자동화: 방송 상태(예정/진행 중/종료/휴방)를 사람이 수동으로 바꾸지 않고, 현재 시각(한국 시간)과 방송 시간을 비교해 자동으로 계산해서 보여준다.
2. 방송국원 가입 신청 → 최고관리자 승인 시스템: 관리자가 Supabase 대시보드에 들어가서 계정을 일일이 만들지 않아도 된다.
3. 건의함 기능은 앱 안에서 제거하고, "건의함" 버튼은 방송국 인스타그램 주소로 이동한다. (suggestions 테이블, 건의함 폼, 관리자 건의함 페이지는 만들지 않는다.)
4. 디자인은 토스 UI의 UX 원칙을 참고하되, 인하공업전문대학의 대표 색상과 분위기를 유지한다.
5. PWA로 홈 화면에 추가했을 때(아이폰·갤럭시 모두) 하단 탭 버튼이 눌리지 않거나 먹히는 느낌이 드는 문제를 해결한다.
6. 학생용 홈 화면을 개편한다. 방송 중인지 한눈에 보이게 하고, 인스타그램/플레이리스트/대본 보기 버튼을 둔다.
7. 보안을 이전 버전보다 강화한다. (5번 섹션의 보안 요구사항을 모두 지킬 것)

---

# 3. 사용자 권한 구조

권한(role)은 3가지, 계정 상태(status)는 4가지다.

## 사용자 유형

- public: 일반 학우, 로그인 없음
- staff: 방송국원 (승인 완료된 계정)
- super_admin: 최고관리자

## 계정 상태 (profiles.status)

- pending: 가입 신청 후 승인 대기. 로그인은 가능하지만 관리자 기능은 전혀 사용할 수 없고 "승인 대기 중" 안내 화면만 보인다.
- active: 승인 완료. 관리자 기능 사용 가능.
- inactive: 최고관리자가 비활성화. 관리자 기능 사용 불가.
- rejected: 가입 거절. 관리자 기능 사용 불가.

## 권한 규칙

- 일반 학우는 관리자 페이지에 접근할 수 없고 데이터를 수정/삭제할 수 없다.
- staff는 방송 스케줄, 대본, 플레이리스트, 사연, 신청곡, 공지, 설정을 관리할 수 있다.
- staff는 방송국원 계정 관리(승인/거절/비활성화/삭제/권한 변경)를 할 수 없다.
- super_admin은 모든 기능과 방송국원 계정 관리를 할 수 있다.
- 권한 판단은 반드시 status = 'active' 이면서 role이 staff 또는 super_admin인 경우에만 통과시킨다.

---

# 4. 인증과 방송국원 가입 시스템

## 4-1. 로그인

- 로그인 ID는 학번, 비밀번호는 사용자가 설정한 비밀번호
- 화면에는 이메일 형식이 보이지 않고 "학번 + 비밀번호" 로그인처럼 보여야 한다.
- 내부적으로는 Supabase Auth의 email/password를 사용하며, 학번을 내부 이메일 형식(예: 20231234 → 20231234@ihbs.local)으로 변환한다. 이 변환은 화면, 안내 문구, 오류 메시지에 노출하지 않는다.
- 로그인 페이지: /admin/login
- 로그인 실패 시 "학번 또는 비밀번호가 올바르지 않습니다"처럼 원인을 구분하지 않는 동일한 메시지를 보여준다. (학번 존재 여부가 노출되면 안 된다.)
- 로그인 성공 후 status에 따라 이동한다: active → /admin, pending → /admin/pending, inactive/rejected → 로그아웃 후 안내 메시지
- 로그아웃 버튼 제공

## 4-2. 가입 신청 (페이지 안에서 직접 가입)

- 가입 페이지: /admin/signup (로그인 페이지에서 "방송국원 가입 신청" 링크로 이동)
- 입력 항목: 학번, 이름, 부서(선택), 비밀번호, 비밀번호 확인, 개인정보 수집 동의
- 학번 형식 검증: 숫자만, 길이 제한 (예: 6~10자리). 서버와 DB 양쪽에서 검증할 것
- 비밀번호 정책: 최소 8자 이상, 학번과 동일하거나 숫자 일부만으로 이뤄진 약한 비밀번호 거부
- 가입 신청 완료 시 "최고관리자 승인 후 이용할 수 있습니다" 안내 화면 표시
- 가입 신청으로 만들어지는 계정은 항상 role = 'staff', status = 'pending'으로 시작해야 한다. 클라이언트가 보낸 role/status 값은 절대 신뢰하지 않는다.
- 구현 방식 (권장): Supabase Auth signUp 시 user metadata에 student_id, name, department만 담고, DB 트리거(auth.users INSERT 후 실행, SECURITY DEFINER, search_path 고정)가 profiles 행을 만든다. 트리거는 role='staff', status='pending'을 강제하고 metadata의 다른 값은 무시한다. 이 방식이면 가입 로직에 service_role key가 필요 없다.
- 학번 중복 가입은 DB unique 제약으로 막고, 사용자에게는 "이미 가입 신청된 학번입니다" 정도의 안내만 한다.
- 가입 남용 방지: 가입 폼에 honeypot 필드를 두고, Cloudflare Turnstile(또는 동급 CAPTCHA)을 환경변수로 켜고 끌 수 있게 설계할 것. Supabase Auth의 rate limit 설정 방법도 docs/SECURITY.md에 안내할 것
- Supabase Auth 설정에서 "Confirm email"을 꺼야 학번 가입이 정상 동작한다. 이 설정 방법을 docs/ADMIN_GUIDE.md에 안내할 것

## 4-3. 승인 (최고관리자)

- /admin/members 에서 super_admin만 접근
- 탭 또는 필터: 승인 대기 / 활성 / 비활성 / 거절
- 승인 대기 목록에서 승인 또는 거절 버튼 제공 (확인 절차 필수)
- 승인 시 status='active', approved_by, approved_at 기록
- 승인된 계정의 기본 권한은 staff. super_admin 부여는 별도 확인 절차를 거칠 것
- 계정 비활성화, 권한 변경, 삭제 기능 제공
- 계정 삭제는 서버 전용 API Route에서 처리한다. 호출자가 super_admin인지 서버에서 다시 검증한 뒤에만 service_role key로 Auth 사용자 삭제를 수행한다.
- 보호 규칙: 마지막 남은 super_admin은 강등/비활성화/삭제할 수 없다. 최고관리자는 자기 자신의 권한을 스스로 낮추거나 삭제할 수 없다. (DB 트리거와 서버 로직 양쪽에서 막을 것)
- 승인/거절/권한 변경/삭제는 감사 로그(admin_audit_logs)에 기록할 것

## 4-4. 최초 최고관리자 생성

- 최초 1명은 Supabase 대시보드에서 수동 생성한다. (학번@ihbs.local 형식 이메일로 Auth 사용자 생성 → SQL로 profiles의 role을 super_admin, status를 active로 변경)
- 이 절차를 docs/ADMIN_GUIDE.md에 스크린샷 없이도 따라 할 수 있게 단계별로 문서화할 것
- 학번@ihbs.local 이 내부 식별자일 뿐이라는 설명도 한 줄 포함할 것

---

# 5. 보안 요구사항 (최우선, 반드시 모두 준수)

## 5-1. 키와 비밀 값

- service_role key는 서버 코드에서만 사용한다. 이를 사용하는 파일은 맨 위에 `import 'server-only'`를 넣어 클라이언트 번들에 포함되면 빌드가 실패하게 할 것
- service_role key 변수명에 NEXT_PUBLIC_ 접두사를 절대 붙이지 말 것
- Supabase URL과 anon key만 NEXT_PUBLIC_ 환경변수로 사용
- .env.local.example에는 변수 이름과 설명만 넣고 실제 값은 넣지 말 것
- .gitignore에 .env*.local, .env, .vercel, node_modules, .next를 반드시 포함하고, 첫 커밋 전에 확인할 것
- 작업 완료 시 `service_role` 문자열이 클라이언트 코드나 빌드 결과(.next/static)에 포함되지 않았는지 검색해서 확인 결과를 보고할 것

## 5-2. 인증과 서버 검증

- 보호 대상 검사는 UI 숨김만으로 끝내지 말 것. 진짜 방어선은 Supabase RLS이고, 미들웨어는 접근 편의를 위한 1차 차단이다.
- 서버에서 로그인 사용자를 확인할 때는 getSession()이 아니라 getUser()를 사용할 것
- 미들웨어에서 /admin/* 접근 시: 비로그인 → /admin/login, pending → /admin/pending, inactive/rejected → 차단, staff가 /admin/members 접근 → /admin 으로 이동
- API Route와 서버 액션에서도 매번 호출자의 인증과 권한(active + role)을 다시 검증할 것
- 로그인 응답과 오류 메시지에서 계정 존재 여부, 내부 이메일, DB 오류 상세를 노출하지 말 것
- 쿠키 기반 세션은 @supabase/ssr 권장 방식을 따를 것

## 5-3. 데이터베이스(RLS)

- 모든 테이블에 RLS를 켜고, 정책이 없으면 접근 불가인 상태에서 필요한 정책만 추가할 것
- 정책에서 profiles를 직접 서브쿼리로 조회하면 무한 재귀가 생길 수 있다. 대신 SECURITY DEFINER 함수(is_active_staff(), is_super_admin())를 만들어 정책에서 사용하고, 함수에는 `set search_path = ''`를 지정하고 스키마를 명시할 것
- profiles 정책: 본인 행 조회 가능, super_admin은 전체 조회/수정/삭제, staff는 다른 사람의 프로필을 수정할 수 없음
- 일반 사용자가 자기 role/status를 바꾸는 경로가 없어야 한다. profiles UPDATE는 super_admin만 가능하게 하고, 이를 우회할 수 있는 컬럼 수정이 없는지 점검할 것
- 사연/신청곡 INSERT 정책은 WITH CHECK로 서버 측 제약을 둘 것: privacy_agreed = true, status = 'pending', 글자 수 제한, 필수값 존재. 일반 사용자는 SELECT/UPDATE/DELETE 불가
- 사연/신청곡에는 연락처 등 개인정보가 들어 있으므로 staff/super_admin만 조회 가능
- app_settings는 공개 키만 일반 사용자가 조회할 수 있게 is_public 컬럼으로 구분 (연락처 이메일 등 비공개 값 보호)
- notices는 is_public=true인 것만 일반 사용자 조회 가능
- scripts는 일반 사용자 직접 조회 불가 (RLS에서 차단). 학생용 열람은 10-6절의 서버 API를 통해서만 이뤄진다
- 모든 테이블의 CHECK 제약(상태값, 길이, 형식)을 DB에 걸어서 클라이언트 검증이 뚫려도 막히게 할 것
- RLS가 의도대로 동작하는지 확인하는 테스트 SQL(anon, staff, super_admin 관점)을 docs/SUPABASE_SCHEMA.md에 포함할 것

## 5-4. 입력 검증과 스팸 방지

- 사연/신청곡 제출은 서버(Route Handler)에서 zod 등으로 검증한 뒤 저장할 것: 길이 제한, 허용된 유형, 개인정보 동의 필수, 공백만 있는 입력 거부
- honeypot 필드와 선택형 Turnstile을 적용하고, 동일 사용자의 연속 제출을 제한하는 구조(쿨다운)를 둘 것
- 연락처는 선택 입력이며, 입력하지 않아도 제출 가능해야 한다.
- 사용자 입력은 항상 텍스트로만 렌더링하고 dangerouslySetInnerHTML을 사용하지 않는다. (아래 대본 HTML 변환은 예외이며 반드시 sanitize 후 사용)

## 5-5. 파일 업로드 (대본)

- Supabase Storage의 비공개(private) 버킷을 사용할 것
- 업로드 허용 형식: pdf, docx, hwp, hwpx, txt. 확장자와 MIME을 모두 검사하고 최대 용량(예: 10MB)을 제한할 것
- 저장 파일명은 사용자가 입력한 이름을 쓰지 말고 무작위(uuid)로 생성하며, 원본 파일명은 DB에 별도 컬럼으로만 저장할 것
- Storage 정책: staff/super_admin만 업로드/수정/삭제 가능
- 학생에게는 10-6절의 공개 조건을 모두 통과한 대본의 파일만 서버가 짧은 유효기간(예: 60초~10분)의 signed URL로 발급해 열람시킨다. 조건을 통과하지 못한 대본은 URL을 알아도 접근할 수 없어야 한다.
- docx를 웹에서 보여줄 때는 서버에서 mammoth 등으로 HTML 변환 후 반드시 sanitize(isomorphic-dompurify 또는 sanitize-html)하고, 스크립트/이벤트 핸들러/javascript: 링크를 제거할 것
- pdf는 뷰어(iframe/object 또는 새 탭)로 열고, hwp/hwpx는 웹에서 직접 렌더링이 어려우므로 "다운로드" 버튼으로 제공하고 관리자 화면에 "가능하면 PDF 또는 워드로 변환해서 올려주세요" 안내 문구를 둘 것
- script_content(텍스트 대본)는 white-space: pre-wrap 텍스트로만 표시

## 5-6. 외부 링크 안전

- 모든 외부 링크는 target="_blank" rel="noopener noreferrer"
- 사용자/관리자가 입력하는 URL(플레이리스트 링크, 인스타그램 주소, 파일 URL)은 공통 유틸 safeExternalUrl()로 검증할 것: http/https만 허용하고 javascript:, data:, file: 등은 거부
- 인스타그램 주소는 app_settings의 instagram_url 값을 사용하며, 호스트가 instagram.com 또는 www.instagram.com인 경우에만 허용
- 플레이리스트에서 곡 제목을 누르면: external_url이 있으면 그 링크(검증 통과 시)로, 없으면 `https://www.youtube.com/results?search_query=` 뒤에 encodeURIComponent(가수명 + ' ' + 곡 제목)을 붙인 검색 링크로 이동

## 5-7. HTTP 보안 헤더와 배포

- next.config에서 보안 헤더 설정: X-Content-Type-Options: nosniff, X-Frame-Options: DENY (또는 CSP frame-ancestors), Referrer-Policy: strict-origin-when-cross-origin, Permissions-Policy(불필요한 권한 차단), 가능하면 Content-Security-Policy (Supabase 도메인, 폰트, 이미지 허용 범위만)
- /admin, /api 응답은 캐시되지 않게 Cache-Control: no-store 설정
- 서비스 워커는 관리자 페이지, API, Supabase 요청을 절대 캐시하지 않는다. (8번 PWA 섹션 참고)
- 에러 로그에 개인정보(연락처, 비밀번호, 토큰)를 남기지 말 것

## 5-8. 점검과 문서

- docs/SECURITY.md를 작성해 위 항목의 적용 현황 체크리스트, Supabase 대시보드에서 직접 확인할 설정(이메일 확인 끄기, rate limit, CAPTCHA, 비밀번호 정책), 키 유출 시 대응 절차(키 재발급, 배포 환경변수 교체)를 정리할 것
- 작업 완료 시 `npm audit`, `npm run lint`, `npm run build` 결과와, 서비스 롤 키 노출 검색 결과를 보고할 것

---

# 6. 기술 스택

- Next.js (App Router), TypeScript, Tailwind CSS
- Supabase (Auth, Database, Storage), @supabase/ssr
- 검증: zod
- 모바일 우선 반응형 UI, PWA 지원
- 환경변수 기반 설정

주의사항:

- API Key, 비밀번호, Webhook URL 같은 민감정보는 코드에 직접 넣지 말 것
- localStorage는 운영 데이터 저장소로 사용하지 말 것
- fallback data는 Supabase 연결 정보가 없을 때 화면이 깨지지 않게 하는 개발용 임시 데이터로만 사용하고, 운영 데이터와 명확히 분리할 것
- 결제 기능이나 불필요하게 복잡한 권한 시스템은 만들지 말 것
- 불필요한 외부 라이브러리는 추가하지 말고, 추가할 때는 이유를 docs/PROJECT_STRUCTURE.md에 한 줄로 적을 것

---

# 7. 디자인 방향

토스 UI처럼 깔끔하고 직관적인 모바일 앱 느낌을 원한다. 특정 서비스를 복제하지 말고 UX 원칙만 참고해서 IHBS만의 스타일로 재해석할 것.

## 색상

- 인하공업전문대학 공식 대표 색상: [여기에 HEX 값을 입력. 예: #233988]
- 값이 비어 있으면 임시로 네이비/블루 계열을 쓰되, 모든 색상은 한 곳(tailwind.config 또는 globals.css의 CSS 변수)에서만 정의하여 나중에 한 번에 교체할 수 있게 할 것
- 색상 토큰 예시: brand-primary, brand-primary-dark, brand-primary-soft, surface, text, muted, success(방송 중), warning, danger
- 기본 배경은 화이트 또는 아주 연한 그레이, 강조 색은 과하지 않게 사용
- "방송 중(ON AIR)" 표시는 브랜드 색과 구분되는 눈에 띄는 색(예: 레드 또는 그린 계열)을 쓰되 토큰으로 관리할 것

## 디자인 원칙

- 흰 배경 중심, 넉넉한 여백, 큰 제목과 짧은 설명
- 카드형 UI, 부드러운 모서리, 약한 그림자
- 한 화면에 너무 많은 정보를 넣지 않고 정보 우선순위를 분명히 할 것
- 글자 크기 위계를 2~3단계로 통일하고, 간격/모서리/그림자 값은 토큰으로 통일할 것
- 모바일에서 누르기 쉬운 버튼 크기 (최소 44px, 권장 48px)
- 모바일에서는 표 대신 카드 목록으로 보여주고, 관리자 페이지는 데스크톱에서 표, 모바일에서 카드로 전환
- 빈 상태, 로딩 상태, 오류 상태 화면을 모두 만들 것
- 관리자 페이지는 정보 관리가 편하도록 실용적으로 구성

---

# 8. PWA 요구사항 (하단 버튼 문제 해결 포함)

## 8-1. 기본 설정

- manifest: 이름 IHBS, 짧은 이름 IHBS, display standalone, theme color는 브랜드 색, background color 화이트, start_url '/'
- 아이콘은 PNG로 준비할 것: 192x192, 512x512, maskable 512x512, apple-touch-icon 180x180. (iOS는 SVG 아이콘을 홈 화면 아이콘으로 쓰지 못하므로 SVG만 쓰지 말 것)
- 임시 아이콘은 생성해도 되지만 실제 IHBS 로고로 쉽게 교체할 수 있는 구조로 만들고, 교체 방법을 docs에 적을 것
- 메타데이터는 Next.js metadata/viewport API로 설정하고 head에 중복 선언하지 말 것

## 8-2. 하단 탭바가 먹히는 느낌(눌림 불량) 해결

홈 화면에 추가한 PWA(아이폰 Safari standalone, 갤럭시 Chrome)에서 하단 버튼이 잘 안 눌리거나 하단 영역이 시스템 제스처 영역과 겹치는 문제가 있었다. 아래를 모두 적용하고 두 환경에서 확인 가능한 체크리스트를 docs에 남길 것.

- viewport에 viewport-fit: cover 를 설정할 것. (이 값이 없으면 env(safe-area-inset-*)가 0으로 계산되어 아이폰 홈 인디케이터/갤럭시 제스처바와 탭바가 겹친다.)
- 탭바 컨테이너에 padding-bottom: env(safe-area-inset-bottom)을 적용하고, 탭 버튼 자체의 높이는 최소 56px로 유지하며 안전 영역은 그 아래에 추가할 것
- 본문 하단 여백은 탭바 높이 + 안전 영역만큼 줘서 마지막 콘텐츠가 탭바에 가려지지 않게 할 것
- 높이 계산에는 100vh 대신 100dvh를 사용할 것
- 탭 버튼과 카드 링크에 touch-action: manipulation을 적용해 터치 지연과 더블탭 확대를 막을 것
- 하단 탭에 -webkit-touch-callout: none, user-select: none을 적용해 길게 눌렀을 때 메뉴가 뜨지 않게 할 것
- 탭의 터치 영역은 아이콘이 아니라 버튼 전체(가로 균등 분할, 세로 전체)가 눌리도록 할 것
- 눌렀을 때 즉시 반응하는 :active 상태(배경 또는 살짝 축소)를 줘서 "먹힌 느낌"이 없게 할 것
- 탭 이동은 next/link의 prefetch를 활용하고, 탭 전환 중 흰 화면이 길어지지 않게 로딩 UI(loading.tsx 또는 스켈레톤)를 둘 것
- 탭바와 겹칠 수 있는 다른 fixed 요소(토스트, 모달)는 안전 영역과 탭바 높이를 고려해 배치할 것

## 8-3. 서비스 워커 캐시 정책

- 예전 화면이 계속 보이는 문제를 막기 위해 HTML 페이지 이동은 network-first로 처리하고, 정적 파일(_next/static, 아이콘, 폰트)만 캐시할 것
- /admin, /api, Supabase 요청은 절대 캐시하지 않을 것
- 새 버전 배포 시 이전 캐시를 정리하는 버전 관리 로직을 둘 것
- 오프라인일 때는 간단한 안내 화면을 보여줄 것

---

# 9. 시간·날짜 기반 자동화 (v2 핵심)

## 9-1. 원칙: 상태를 저장하지 말고 계산한다

- 방송의 "예정/진행 중/종료"는 DB에 저장하지 않고, 시작/종료 시각과 현재 시각을 비교해서 계산한다.
- DB에 저장하는 수동 값은 "휴방(취소)" 여부뿐이다. 휴방이면 계산 결과보다 우선한다.
- 이렇게 하면 타이머나 크론이 없어도 항상 정확하고, 중간에 서버가 멈춰도 값이 틀어지지 않는다.

## 9-2. 한국 시간(KST) 처리

- 모든 날짜/요일/시각 계산은 Asia/Seoul 기준으로 한다.
- new Date().toISOString().split('T')[0], getDay(), getHours() 같은 UTC/로컬 의존 코드를 사용하지 말 것. (한국 시간 0~9시 사이에 전날 날짜와 요일이 나오는 버그의 원인이다.)
- lib/time/kst.ts 에 getKstNow, getKstDateString, getKstDayOfWeek, timeToMinutes 같은 공통 함수를 만들고 모든 곳에서 이것만 사용할 것
- 자정을 넘기는 방송(예: 23:30~01:00)과 종료 시간이 시작 시간보다 이른 경우를 올바르게 처리할 것

## 9-3. 방송 데이터 구조

- 편성 유형: weekly(요일 반복) 또는 date(특정 날짜 1회)
- weekly는 day_of_week 필수, date는 broadcast_date 필수 (CHECK 제약으로 강제)
- 시작 시간과 종료 시간은 모두 필수 입력
- 휴방: date 유형은 is_cancelled, weekly 유형은 특정 날짜만 쉬는 경우를 위해 cancelled_dates (date[]) 사용
- 화면 표시용 상태는 계산 함수가 반환: scheduled(예정) / on_air(방송 중) / completed(종료) / cancelled(휴방)

## 9-4. 계산 함수와 테스트

- lib/broadcast/resolveStatus.ts 같은 순수 함수로 구현하고 현재 시각을 인자로 받게 해서 테스트하기 쉽게 만들 것
- 함수 예: 오늘의 방송 목록과 각 상태 반환, 지금 방송 중인 방송 반환, 다음 방송과 남은 시간 반환
- 단위 테스트(vitest 등)로 최소한 다음 경우를 검증할 것: 한국 시간 00:00~09:00, 방송 시작 직전/직후, 종료 직전/직후, 자정 넘김 방송, 휴방, 일요일→월요일 넘어가는 경계, weekly와 date 혼합

## 9-5. 화면 반영과 자동 갱신

- 시간에 의존하는 페이지는 서버에서 계산하되 캐시되지 않게 할 것 (dynamic 렌더링)
- 클라이언트 컴포넌트가 30초마다, 그리고 앱이 다시 포그라운드로 돌아올 때(visibilitychange/focus) router.refresh()로 서버 계산을 다시 받아오게 하고, 다음 시작/종료 시각에 맞춘 타이머로도 정확히 한 번 갱신할 것
- 기기의 시계가 틀려도 상태가 잘못 보이지 않도록 상태 계산은 서버 시각 기준으로 할 것
- 플레이리스트와 대본의 "오늘"도 KST 날짜 기준. 오늘 항목이 없으면 가장 최근 날짜 항목을 "지난 방송"으로 표시
- 내일 방송은 자정이 지나면 자동으로 "오늘의 방송"에 올라오고 지난 방송은 "종료"로 바뀌게 할 것
- 관리자 대시보드의 "오늘의 방송", "오늘 플레이리스트 등록 여부"도 KST 기준으로 계산할 것

---

# 10. 일반 사용자 메뉴와 화면

## 10-1. 하단 탭바 (5개)

1. 홈
2. 방송
3. 사연·신청곡
4. 플레이리스트
5. 건의함 (앱 내부 페이지가 아니라 방송국 인스타그램으로 이동하는 외부 링크)

- 건의함 탭은 외부 링크임을 알 수 있도록 작은 외부 링크 아이콘 또는 인스타그램 아이콘을 사용할 것
- 인스타그램 주소가 설정되어 있지 않으면 탭을 누를 때 "준비 중입니다" 안내를 보여줄 것

## 10-2. 홈 화면

- IHBS 로고, 오늘 날짜, 환영 문구
- 방송 상태 배너 (가장 눈에 띄는 영역)
  - 방송 중이면: 맥박처럼 깜빡이는 ON AIR 표시, 방송 제목, 진행자, 종료까지 남은 시간 또는 종료 시각을 크게 표시
  - 방송 중이 아니면: "다음 방송 · N시간 N분 후" 또는 "오늘 방송 종료"를 표시하고, 오늘 방송이 없으면 다음 방송 일정을 표시
- 바로가기 버튼 영역 (큰 터치 영역)
  - 방송국 인스타그램 (외부 링크)
  - 오늘의 플레이리스트
  - 대본 보기
  - 사연 보내기
  - 신청곡 보내기
- 오늘의 방송 카드 목록
- 오늘의 플레이리스트 미리보기 (곡 제목 클릭 시 유튜브 이동)
- 공지 & 안내
- IHBS 간단한 소개

## 10-3. 방송 화면

- 오늘의 방송 일정과 주간 편성표를 요일별로 구분
- 방송 제목, 시간, 진행자, 코너명, 설명, 자동 계산된 상태(예정/방송 중/종료/휴방)
- 방송 중인 카드는 색상과 ON AIR 표시로 강조
- 일반 학우는 확인만 가능

## 10-4. 사연·신청곡 화면

- 한 화면에서 제출. 유형: 사연, 신청곡, 축하, 고민, 제보
- 입력: 이름 또는 닉네임, 익명 여부, 내용, (신청곡이면) 곡 제목과 가수명, 연락 가능 여부와 연락처(선택), 개인정보 동의 체크박스
- 사연/축하/고민/제보는 stories 테이블, 신청곡은 song_requests 테이블에 저장
- 서버 검증, 성공 메시지, 오류 메시지, 중복 제출 방지(제출 중 버튼 비활성화)
- 개인정보 동의 없이 제출 불가
- 개인정보 수집 항목과 보관 기간 안내 문구를 짧게 표시할 것

## 10-5. 플레이리스트 화면

- 날짜별 목록, 방송 제목, 곡 제목, 가수명, 설명, 담당자
- 곡 제목 전체가 눌리는 링크이며 5-6절의 규칙대로 유튜브로 이동
- 오늘 플레이리스트가 가장 위에 오도록 정렬

## 10-6. 대본 화면 (학생용 신규)

- 경로: /scripts, 상세: /scripts/[id]
- 아래 "대본 공개 규칙"을 통과한 대본만 날짜 최신순으로 목록 표시, 오늘 대본은 상단에 강조
- 상세 화면에서 텍스트 대본은 그대로, docx는 변환된 HTML, pdf는 뷰어, hwp/hwpx는 다운로드 버튼으로 제공
- 5-5절의 보안 규칙을 따를 것

### 대본 공개 규칙 (방송 연동 자동 공개)

- 대본은 broadcast_id(연결된 방송)와 broadcast_date(방송 날짜)를 가진다. 방송에 연결되지 않은 대본은 학우에게 절대 보이지 않는다.
- 학우에게 보이는 조건: (1) is_public = true (공개 승인) (2) 해당 날짜의 방송이 휴방이 아님 (3) 한국 시간 기준 현재 시각이 해당 방송의 종료 시각 이후
- 예: 12:40~13:00 방송의 대본은 관리자가 미리 올려 두고 공개 승인을 체크해 두면, 13:00 이후 학우 화면에 자동으로 나타난다.
- 휴방으로 설정하면 해당 날짜의 대본은 자동으로 공개되지 않는다. 휴방을 해제하면 다시 정상 규칙을 따른다.
- 공개 여부 판단은 lib/broadcast/resolveStatus.ts의 방송 상태 계산 함수를 재사용해 서버에서 수행한다. (자정 넘김 방송 포함)
- 학우는 scripts 테이블과 대본 Storage에 직접 접근할 수 없다. 조건을 통과한 대본만 서버 API가 반환하고 파일은 짧은 유효기간의 signed URL로만 제공한다.
- 이 서버 코드는 lib 아래 server-only 파일에 두고, service_role 사용 범위를 "조건을 통과한 대본 조회"로 한정한다.
- 관리자 대본 화면에는 "방송 종료 후 자동 공개됩니다. 개인정보와 가사를 확인한 뒤 공개 승인을 체크하세요" 안내 문구를 표시한다.
- 단위 테스트: 방송 종료 직전/직후, 휴방일, 자정 넘김 방송, 방송에 연결되지 않은 대본, 공개 승인 안 한 대본

---

# 11. 관리자 페이지

## 11-1. 라우트

- /admin/login, /admin/signup, /admin/pending
- /admin (대시보드)
- /admin/schedules, /admin/scripts, /admin/playlists
- /admin/stories, /admin/song-requests
- /admin/notices, /admin/members, /admin/settings

## 11-2. 공통 요구사항

- 관리자 전용 레이아웃, 모바일/데스크톱 모두 사용 가능
- 목록 보기, 추가, 수정, 삭제 (삭제/상태 변경 전 확인 절차)
- 저장 성공/실패 메시지, 로딩 상태, 빈 상태
- CRUD 로직은 재사용 가능한 구조로 작성
- 권한에 따른 메뉴 노출 (members 메뉴는 super_admin에게만 표시)
- 마지막으로 수정한 사람과 시각을 확인할 수 있으면 좋음 (선택)

## 11-3. 기능별 상세

- 대시보드: 오늘의 방송(자동 계산), 등록된 방송 수, 미확인 사연 수, 미확인 신청곡 수, 오늘 플레이리스트 등록 여부, 등록된 대본 수, 방송국원 수, 승인 대기 수(super_admin에게만)
- 방송 스케줄: 편성 유형(weekly/date), 제목, 요일 또는 날짜, 시작/종료 시간, 진행자, 코너명, 설명, 휴방 설정. 상태 선택 칸은 없다 (자동 계산)
- 대본: 제목, 연결할 방송과 방송 날짜, 코너명, 작성자, 텍스트 내용, 파일 업로드(비공개 버킷), 공개 승인 체크(방송 종료 후 자동 공개), 비고. 파일 형식/용량 오류를 친절하게 안내
- 플레이리스트: 방송 날짜, 방송 제목, 곡 제목, 가수명, 설명, 담당자, 외부 링크(선택), 표시 순서. 링크를 비워도 유튜브 검색 링크가 자동 생성됨을 안내 문구로 표시
- 사연/신청곡: 목록, 상세 보기, 상태 변경(미확인/확인 완료/방송 반영(선곡 완료)/보류), 삭제. 내용 수정은 불가
- 공지: 제목, 내용, 카테고리, 작성자, 공개 여부
- 방송국원 관리: 4-3절 그대로
- 설정: 방송국 이름과 소개, 대표 이메일(비공개 가능), 앱 환영 문구, 점심방송 기본 시간, 인스타그램 주소(검증 적용)

---

# 12. Supabase 요구사항

## 12-1. 테이블

필수 테이블: profiles, broadcasts, scripts, playlists, stories, song_requests, notices, app_settings, admin_audit_logs

- members 테이블은 만들지 않는다. 방송국원 정보는 profiles 하나로 통일한다.
- suggestions 테이블은 만들지 않는다.
- 모든 테이블에 id(uuid), created_at, updated_at 포함하고 updated_at 자동 갱신 트리거 적용

## 12-2. 주요 필드

- profiles: id, auth_user_id(unique, auth.users 참조), student_id(unique, 형식 CHECK), name, role(staff|super_admin, 기본 staff), department, position, status(pending|active|inactive|rejected, 기본 pending), show_profile, approved_by, approved_at
- broadcasts: id, title, schedule_type(weekly|date), day_of_week, broadcast_date, broadcast_time, end_time, host, corner_name, description, is_cancelled, cancelled_dates(date[]) (+ CHECK 제약)
- scripts: id, title, broadcast_id(broadcasts 참조), broadcast_date, corner_name, writer, script_content, file_path, file_name, file_type, is_public, notes
- playlists: id, broadcast_date, broadcast_title, song_title, artist, description, host, external_url, display_order
- stories: id, nickname, is_anonymous, category(story|congratulation|concern|report|other), content, contact_allowed, contact_info, privacy_agreed, status(pending|confirmed|aired|held)
- song_requests: id, nickname, is_anonymous, song_title, artist, message, contact_allowed, contact_info, privacy_agreed, status(pending|confirmed|selected|held)
- notices: id, title, content, category, author, is_public
- app_settings: id, key(unique), value, description, is_public (instagram_url, station_name, station_description, welcome_message, lunch_broadcast_time 등)
- admin_audit_logs: id, actor_id, action, target_id, detail(jsonb), created_at (super_admin만 조회, 클라이언트 직접 INSERT 금지)

## 12-3. 문서와 파일

- 테이블 생성 SQL, 트리거(가입 시 profiles 생성, updated_at, 마지막 super_admin 보호), 헬퍼 함수, RLS 정책, Storage 정책, RLS 검증용 테스트 SQL을 docs/SUPABASE_SCHEMA.md에 순서대로 작성할 것 (Supabase SQL Editor에 그대로 붙여 넣어 실행할 수 있어야 한다)
- 가능하면 supabase/migrations 폴더에도 같은 SQL을 번호순 파일로 분리해 둘 것
- Supabase 연결 정보가 없을 때는 fallback data로 화면이 깨지지 않게 처리하되, 관리자 페이지에서는 연결이 없다는 경고 배너를 보여주고 쓰기 동작을 막을 것

---

# 13. 파일 구조

~/Desktop/ihbs-v2 기준으로 아래 구조를 사용해줘.

- app/ (홈, broadcast, request, playlist, scripts, scripts/[id])
- app/admin/ (login, signup, pending, schedules, scripts, playlists, stories, song-requests, notices, members, settings)
- app/api/ (공개 제출, signed URL 발급, 멤버 삭제 등 서버 전용 라우트)
- components/layout, components/admin, components/common, components/cards, components/forms
- data/ (fallback data만)
- types/
- lib/time/ (kst.ts)
- lib/broadcast/ (resolveStatus.ts 및 테스트)
- lib/supabase/ (client.ts, server.ts, admin.ts(server-only), queries.ts, adminQueries.ts)
- lib/auth/, lib/validation/(zod 스키마), lib/security/(safeExternalUrl 등)
- public/ (manifest, icons, sw.js)
- supabase/migrations/
- docs/ (PROJECT_STRUCTURE.md, NEXT_STEPS.md, SUPABASE_SCHEMA.md, ADMIN_GUIDE.md, SECURITY.md)
- README.md

파일 관리 규칙:

1. 한 파일에 너무 많은 코드를 몰아넣지 말 것
2. 페이지 파일은 화면 조립 중심, 반복 UI는 components로 분리
3. Supabase 관련 로직은 lib/supabase, 인증은 lib/auth, 타입은 types, fallback은 data에 분리
4. service_role을 쓰는 코드는 lib/supabase/admin.ts 등 server-only 파일에만 둘 것
5. 파일명은 의미가 명확하게 작성하고, 사용하지 않는 기본 코드와 파일은 정리할 것

---

# 14. 코드 품질 요구사항

- TypeScript 타입 정의, 재사용 가능한 컴포넌트
- UI 문구는 한국어
- 모바일 최우선, 데스크톱에서도 어색하지 않게 반응형
- 에러 발생 시 사용자에게 알기 쉬운 한국어 메시지, 내부 오류 상세는 노출하지 않음
- 로딩/빈/오류 상태 처리
- 삭제나 상태 변경 같은 중요한 작업에는 확인 절차
- 코드 주석은 필요한 최소한만
- 접근성: 버튼 라벨, 포커스 표시, 충분한 색 대비

---

# 15. 작업 방식

먼저 작업 환경을 확인해줘: ~/Desktop/ihbs-v2 폴더 존재 여부, 폴더가 비어 있는지, node/npm 버전.

그다음 아래 단계로 진행하고, 각 단계가 끝날 때마다 `npm run lint`와 `npm run build`(가능하면 테스트 포함)로 확인한 뒤 결과를 짧게 보고해줘. 한 단계가 실패하면 다음 단계로 넘어가지 말고 먼저 고칠 것.

1. 프로젝트 초기화 (Next.js + TypeScript + Tailwind), .gitignore와 .env.local.example 확인, 보안 헤더 설정
2. 디자인 토큰, 공통 컴포넌트, 레이아웃, 하단 탭바, PWA 기본 설정(안전 영역 포함)
3. Supabase 스키마 문서와 SQL, RLS, 트리거, 클라이언트 구조
4. 인증: 로그인, 가입 신청, 승인 대기 화면, 미들웨어, 권한 검증
5. 시간 자동화: kst 유틸, 방송 상태 계산 함수, 단위 테스트
6. 학생용 화면: 홈, 방송, 사연·신청곡, 플레이리스트, 대본, 인스타그램 이동
7. 관리자 화면: 대시보드, 스케줄, 대본(업로드 포함), 플레이리스트, 사연, 신청곡, 공지, 방송국원 승인/관리, 설정
8. 서비스 워커 캐시 정책 점검, 보안 점검(키 노출 검색, npm audit, RLS 테스트 SQL), 문서 작성
9. 실행 방법 안내와 다음 개발 단계 제안

중요:

- 불필요하게 질문을 많이 하지 말고 합리적으로 판단해서 진행하되, 삭제 작업과 보안에 영향을 주는 결정은 먼저 알려줄 것
- 인증/권한/RLS/업로드 같은 보안 관련 부분은 "일단 동작하게" 만들지 말고 5번 섹션의 요구사항을 만족하는 구조로 처음부터 구현할 것
- 내가 직접 해야 하는 일(Supabase 프로젝트 생성, SQL 실행, 이메일 확인 끄기, 환경변수 입력, 첫 super_admin 생성, 실제 폰에서 홈 화면 추가 테스트)은 마지막에 순서대로 정리해서 알려줄 것

---

# 16. 완료 기준

- ~/Desktop/ihbs-v2 안에 프로젝트가 생성되어 있고 `npm run build`가 통과한다.
- 학생은 로그인 없이 홈/방송/사연·신청곡/플레이리스트/대본을 사용할 수 있고, 건의함 탭은 인스타그램으로 이동한다.
- 방송 상태가 시간에 따라 자동으로 예정 → 방송 중 → 종료로 바뀌고, 한국 시간 0~9시에도 날짜/요일이 틀리지 않는다.
- 홈 화면에서 방송 중 여부와 남은 시간이 한눈에 보인다.
- 플레이리스트 곡 제목을 누르면 유튜브(직접 링크 또는 검색)로 이동한다.
- 방송국원이 /admin/signup에서 가입 신청을 하고, super_admin이 승인해야만 관리자 기능을 쓸 수 있다.
- pending/inactive/rejected 계정은 RLS 수준에서도 관리자 데이터에 접근할 수 없다.
- staff는 계정 관리를 할 수 없고, 마지막 super_admin은 삭제/강등할 수 없다.
- 대본 파일은 비공개 버킷에 저장되고 공개 대본만 signed URL로 열람된다.
- service_role key가 클라이언트 코드와 빌드 결과에 없다.
- 모든 외부 링크가 검증을 통과한 http/https 주소이며 rel="noopener noreferrer"가 적용된다.
- 아이폰과 갤럭시에서 홈 화면에 추가했을 때 하단 탭바가 시스템 영역과 겹치지 않고 한 번에 눌린다. (확인 체크리스트를 docs에 남기고, 실기기 확인은 내가 직접 한다고 명시)
- 서비스 워커가 관리자/API/Supabase 응답을 캐시하지 않는다.
- docs/SUPABASE_SCHEMA.md, SECURITY.md, ADMIN_GUIDE.md, PROJECT_STRUCTURE.md, NEXT_STEPS.md와 README.md가 작성되어 있다.
- 운영자가 코드를 수정하지 않고 관리자 페이지에서 모든 운영 데이터를 관리할 수 있다.
