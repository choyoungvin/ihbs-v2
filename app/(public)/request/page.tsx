import type { Metadata } from "next";
import { PageHeader } from "@/components/common/PageHeader";
import { RequestForm } from "@/components/forms/RequestForm";
import { SUBMISSION_TYPES, type SubmissionType } from "@/lib/validation/submission";

export const metadata: Metadata = { title: "사연·신청곡" };

export default async function RequestPage({ searchParams }: PageProps<"/request">) {
  const { type } = await searchParams;
  const initial = (SUBMISSION_TYPES as readonly string[]).includes(String(type)) ? (type as SubmissionType) : "story";
  return (
    <div>
      <PageHeader eyebrow="Request" title="사연·신청곡 보내기" description="점심방송에서 여러분의 이야기와 신청곡을 소개해요." />
      <RequestForm initialType={initial} />
    </div>
  );
}
