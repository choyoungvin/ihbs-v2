import { safeInstagramUrl } from "@/lib/security/safeExternalUrl";
import { stationFullName } from "@/lib/theme";
import { getKstNow } from "@/lib/time/kst";
import type { PublicSettings } from "@/types/database";

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

/** 학생 화면 맨 아래 정보. 값은 관리자 '설정'에서 바꾸면 바로 반영된다 (대표 이메일은 '공개' 체크 시에만) */
export function SiteFooter({ settings }: { settings: PublicSettings }) {
  const email = settings.contact_email && EMAIL.test(settings.contact_email) ? settings.contact_email : null;
  const instagram = safeInstagramUrl(settings.instagram_url);
  const handle = instagram ? new URL(instagram).pathname.split("/").filter(Boolean)[0] : null;
  const year = getKstNow().date.slice(0, 4);
  return (
    <footer className="mt-14 space-y-1 border-t border-muted/30 pt-6 text-caption text-muted">
      <p className="font-semibold">{stationFullName(settings.station_name)}</p>
      {settings.lunch_broadcast_time && <p>점심방송 {settings.lunch_broadcast_time}</p>}
      {(email || handle) && (
        <p>
          {email && (
            <>
              문의{" "}
              <a href={`mailto:${email}`} className="inline-block py-1.5 underline-offset-2 hover:underline">
                {email}
              </a>
            </>
          )}
          {email && handle && " · "}
          {handle && (
            <a href={instagram!} target="_blank" rel="noopener noreferrer" className="inline-block py-1.5 underline-offset-2 hover:underline">
              인스타그램 @{handle}
            </a>
          )}
        </p>
      )}
      <p>
        {/* 새 창(설치한 앱에서는 브라우저)으로 열어 읽기 편하게 */}
        <a href="/privacy" target="_blank" rel="noopener" className="inline-block py-1.5 font-bold text-text underline-offset-2 hover:underline">
          개인정보 처리방침
        </a>
      </p>
      <p>© {year} 인하공업전문대학 교육방송국 IHBS</p>
    </footer>
  );
}
