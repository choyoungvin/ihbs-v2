/** 긴 사용자 입력: 앞부분만 보이고 펼쳐서 전체 확인 (항상 텍스트로만 렌더링) */
export function LongText({ text, max = 80 }: { text: string | null; max?: number }) {
  if (!text) return <span className="text-muted">-</span>;
  if (text.length <= max) return <p className="whitespace-pre-wrap wrap-anywhere">{text}</p>;
  return (
    <details className="group">
      {/* 사파리 기본 ▶ 표시는 숨기고, 펼치면 미리보기 대신 전체 글이 나온다 */}
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className="whitespace-pre-wrap wrap-anywhere group-open:hidden">{text.slice(0, max)}… </span>
        <span className="font-semibold text-brand group-open:hidden">더 보기</span>
      </summary>
      <p className="whitespace-pre-wrap wrap-anywhere">{text}</p>
    </details>
  );
}
