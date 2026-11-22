import type { ReactNode } from "react";
import { LongText } from "./LongText";

/** 모바일 사연·신청곡 카드: 누가·언제 → 내용 → 연락처 → 상태/삭제 */
export function SubmissionCard({
  badge,
  heading,
  sender,
  time,
  text,
  contact,
  controls,
}: {
  badge?: string;
  heading?: ReactNode;
  sender: string;
  time: string;
  text: string | null;
  contact: string | null;
  controls: ReactNode;
}) {
  return (
    <>
      <div className="flex items-center gap-2 text-caption">
        {badge && <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 font-semibold text-brand">{badge}</span>}
        <span className="min-w-0 truncate font-semibold text-text">{sender}</span>
        <span className="ml-auto shrink-0 text-muted">{time}</span>
      </div>
      {heading && <div className="mt-3">{heading}</div>}
      {text && (
        <div className="mt-3 rounded-control bg-background px-4 py-3 text-body leading-relaxed">
          <LongText text={text} max={120} />
        </div>
      )}
      {contact && (
        <p className="mt-3 text-caption">
          <span className="text-muted">연락처</span> <span className="ml-1 font-semibold wrap-anywhere">{contact}</span>
        </p>
      )}
      <div className="mt-4 border-t border-line pt-4">{controls}</div>
    </>
  );
}
