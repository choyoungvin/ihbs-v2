import type { Metadata } from "next";
import { stationFullName } from "@/lib/theme";
import type { ReactNode } from "react";
import { isTurnstileEnabled } from "@/lib/security/turnstile";
import { getPublicSettings } from "@/lib/supabase/queries";

export const metadata: Metadata = { title: "개인정보 처리방침" };
export const dynamic = "force-dynamic";

// 내용을 바꾸면 시행일도 함께 바꾸고, 이전 방침은 docs 등에 보관해 두세요.
const EFFECTIVE_DATE = "2026년 11월 21일";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-body font-bold text-text">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

const th = "border border-line bg-background px-3 py-2 text-left font-semibold";
const td = "border border-line px-3 py-2 align-top";

export default async function PrivacyPage() {
  const settings = await getPublicSettings();
  const station = stationFullName(settings.station_name);
  const email = settings.contact_email || null;
  const contact = email ? `대표 이메일(${email})` : "IHBS 인스타그램 DM";
  const turnstile = isTurnstileEnabled();

  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-16 pt-[calc(var(--safe-top)+24px)] text-caption leading-relaxed text-muted">
      <header className="mb-8">
        <p className="text-caption font-semibold text-brand">{station}</p>
        <h1 className="mt-1 text-title font-bold text-text">개인정보 처리방침</h1>
        <p className="mt-2">
          {station}(이하 &lsquo;IHBS&rsquo;)은 IHBS 웹앱(사연·신청곡 접수, 방송국원 관리)을 운영하면서 이용자의 개인정보를 「개인정보 보호법」에 따라 아래와 같이 처리합니다.
        </p>
      </header>

      <div className="space-y-8">
        <Section title="1. 처리하는 개인정보 항목과 목적">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={th}>구분</th>
                  <th className={th}>항목</th>
                  <th className={th}>목적</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={td}>사연·신청곡 (학생)</td>
                  <td className={td}>
                    필수: 사연·신청곡 내용
                    <br />
                    선택: 이름 또는 닉네임, 연락처
                  </td>
                  <td className={td}>사연·신청곡 확인, 방송 소개, 필요 시 연락</td>
                </tr>
                <tr>
                  <td className={td}>방송국원 계정</td>
                  <td className={td}>학번, 이름, 부서, 비밀번호(암호화하여 저장)</td>
                  <td className={td}>방송국원 가입 승인, 로그인, 관리 기능 이용, 활동 기록(감사 로그)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            서비스 이용 과정에서 접속 기록(IP 주소, 접속 시간, 브라우저 정보)이 서비스 운영을 위한 서버 기록이나 보안 쿠키 형태로 일시적으로 생성될 수 있으며, 이는 오류 확인과 부정 이용(도배 등) 방지에만
            사용합니다.
          </p>
          <p>
            사연·신청곡을 보낼 때는 이름이나 닉네임을 비우거나 익명을 선택할 수 있고, 연락처는 연락을 원할 때만 적으면 됩니다. 사연 내용에 다른 사람의 개인정보를 적지 말아 주세요.
          </p>
        </Section>

        <Section title="2. 보관 기간과 파기">
          <ul className="list-disc space-y-1 pl-5">
            <li>사연·신청곡: 접수일로부터 6개월이 지나면 삭제합니다.</li>
            <li>방송국원 계정: 탈퇴·졸업 등으로 활동이 끝나면 계정을 비활성화하거나 삭제합니다. 가입이 거절된 신청 정보도 확인 후 삭제합니다.</li>
            <li>삭제는 데이터베이스에서 복구할 수 없는 방법으로 지웁니다.</li>
          </ul>
        </Section>

        <Section title="3. 제3자 제공">
          <p>IHBS는 이용자의 개인정보를 다른 사람이나 기관에 제공하지 않습니다. 다만 법령에 따라 요구되는 경우는 예외로 합니다.</p>
        </Section>

        <Section title="4. 처리 위탁">
          <p>서비스 운영을 위해 아래 업체의 클라우드 서비스를 이용하며, 이 업체들은 IHBS를 위해 정보를 보관·처리하는 역할만 합니다.</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={th}>업체</th>
                  <th className={th}>맡기는 일</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={td}>Supabase, Inc.</td>
                  <td className={td}>데이터베이스·로그인·파일 저장 (저장 위치: 대한민국 서울 리전)</td>
                </tr>
                <tr>
                  <td className={td}>Vercel Inc.</td>
                  <td className={td}>웹사이트 호스팅·운영</td>
                </tr>
                {turnstile && (
                  <tr>
                    <td className={td}>Cloudflare, Inc.</td>
                    <td className={td}>자동 입력(스팸) 방지 확인</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="5. 이용자의 권리">
          <p>
            이용자는 언제든지 본인의 개인정보 열람, 정정, 삭제, 처리 정지를 요청할 수 있습니다. {contact}로 요청하면 본인 확인 후 지체 없이 처리합니다. 익명으로 보낸 사연은 본인 확인이 어려워 처리가 제한될 수
            있습니다.
          </p>
          <p>방송국원은 관리자 화면의 &lsquo;내 계정&rsquo;에서 이름·부서·비밀번호를 직접 수정할 수 있습니다.</p>
        </Section>

        <Section title="6. 안전성 확보 조치">
          <ul className="list-disc space-y-1 pl-5">
            <li>개인정보는 승인된 방송국원만 볼 수 있도록 접근 권한을 제한합니다.</li>
            <li>비밀번호는 암호화하여 저장하고, 모든 통신은 암호화(HTTPS)합니다.</li>
            <li>방송국원 승인·권한 변경 등 주요 관리 작업은 기록으로 남깁니다.</li>
          </ul>
        </Section>

        <Section title="7. 개인정보 보호책임자와 문의">
          <p>
            개인정보 보호책임자: IHBS 국장
            <br />
            문의: {contact}
          </p>
          <p>
            개인정보 침해에 대한 상담이 필요하면 개인정보침해신고센터(privacy.kisa.or.kr, 국번 없이 118) 또는 개인정보분쟁조정위원회(kopico.go.kr, 1833-6972)에 문의할 수 있습니다.
          </p>
        </Section>

        <Section title="8. 방침의 변경">
          <p>이 방침의 내용이 바뀌면 시행 전에 이 페이지를 통해 알립니다.</p>
          <p className="font-semibold text-text">시행일: {EFFECTIVE_DATE}</p>
        </Section>
      </div>
    </main>
  );
}
