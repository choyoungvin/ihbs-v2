import { LinkButton } from "@/components/common/Button";
import { EmptyState } from "@/components/common/States";

/** 없는 공지·대본 주소 등 (학생 화면 안) */
export default function PublicNotFound() {
  return (
    <div className="pt-6">
      <EmptyState title="페이지를 찾을 수 없어요" description="삭제됐거나 주소가 잘못됐어요." action={<LinkButton href="/" variant="secondary">홈으로</LinkButton>} />
    </div>
  );
}
