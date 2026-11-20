/** 긴 사용자 입력: 앞부분만 보이고 펼쳐서 전체 확인 (항상 텍스트로만 렌더링) */
export function LongText({ text, max = 60 }: { text: string | null; max?: number }) {
  if (!text) return <span className="text-muted">-</span>;
  if (text.length <= max) return <p className="whitespace-pre-wrap break-words">{text}</p>;
  return (
    <details>
      <summary className="cursor-pointer break-words">{text.slice(0, max)}… <span className="font-semibold text-brand">더 보기</span></summary>
      <p className="mt-2 whitespace-pre-wrap break-words">{text}</p>
    </details>
  );
}
