import type { Metadata } from "next";
import { NoticeCard } from "@/components/cards/NoticeCard";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/States";
import { getPublicNotices } from "@/lib/supabase/queries";

export const metadata: Metadata = { title: "공지 & 안내" };
export const dynamic = "force-dynamic";

export default async function NoticesPage() {
  const notices = await getPublicNotices(50);
  return (
    <div>
      <PageHeader eyebrow="Notice" title="공지 & 안내" description="제목을 누르면 내용이 펼쳐져요." />
      {notices.length ? (
        <div className="space-y-2">
          {notices.map((n) => (
            <NoticeCard key={n.id} notice={n} />
          ))}
        </div>
      ) : (
        <EmptyState title="등록된 공지가 없어요" />
      )}
    </div>
  );
}
