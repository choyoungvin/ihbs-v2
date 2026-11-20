import { LinkButton } from "@/components/common/Button";
import { EmptyState } from "@/components/common/States";

export default function ScriptNotFound() {
  return <EmptyState title="볼 수 없는 대본이에요" description="아직 공개되지 않았거나 삭제된 대본입니다." action={<LinkButton href="/scripts" variant="secondary">대본 목록으로</LinkButton>} />;
}
