import { NextResponse, type NextRequest } from "next/server";
import { NOTICE_FILE_BUCKET, noticeFileOpen } from "@/lib/notices/attachments";
import { withDownloadName } from "@/lib/scripts/fileTypes";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { getPublicNotice } from "@/lib/supabase/queries";

/** 공개 공지의 n번째 첨부만 60초 signed URL 로 보낸다. 이미지·PDF·텍스트는 브라우저에서 열고, 나머지는 원래 이름으로 내려받기 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/notices/[id]/files/[n]">) {
  const { id, n } = await ctx.params;
  const notice = await getPublicNotice(id);
  const file = notice?.attachments?.[Number(n)];
  const admin = createAdminSupabase();
  if (!file || !admin || !/^\d$/.test(n)) return NextResponse.json({ error: "파일을 찾을 수 없어요." }, { status: 404 });
  const { data, error } = await admin.storage.from(NOTICE_FILE_BUCKET).createSignedUrl(file.path, 60);
  if (error || !data) return NextResponse.json({ error: "파일을 열 수 없어요." }, { status: 404 });
  const url = noticeFileOpen(file.path) === "download" ? withDownloadName(data.signedUrl, file.name) : data.signedUrl;
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store" } });
}
