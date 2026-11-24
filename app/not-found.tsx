import { LinkButton } from "@/components/common/Button";
import { EmptyState } from "@/components/common/States";

/** 앱에 없는 주소 */
export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-md px-5 pt-[calc(var(--safe-top)+48px)]">
      <EmptyState title="페이지를 찾을 수 없어요" description="삭제됐거나 주소가 잘못됐어요." action={<LinkButton href="/" variant="secondary">홈으로</LinkButton>} />
    </main>
  );
}
