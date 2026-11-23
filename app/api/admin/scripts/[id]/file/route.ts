import { NextResponse, type NextRequest } from "next/server";
import { getActiveStaff } from "@/lib/auth/session";
import { withDownloadName } from "@/lib/scripts/fileTypes";
import { createServerSupabase } from "@/lib/supabase/server";

/** 방송국원용 대본 파일 열람 (공개 여부와 무관). 권한 재검증 후 60초 signed URL. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/admin/scripts/[id]/file">) {
  const { id } = await ctx.params;
  const staff = await getActiveStaff();
  const supabase = await createServerSupabase();
  if (!staff || !supabase) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  const { data: script } = await supabase.from("scripts").select("file_path, file_name").eq("id", id).maybeSingle<{ file_path: string | null; file_name: string | null }>();
  if (!script?.file_path) return NextResponse.json({ error: "파일이 없어요." }, { status: 404 });
  // PDF 는 브라우저에서 바로 열고, 그 외(한글 등)는 원래 파일 이름으로 내려받게 한다 (안 하면 무작위 저장 이름으로 받아짐)
  const isPdf = script.file_path.endsWith(".pdf");
  const { data, error } = await supabase.storage.from("scripts").createSignedUrl(script.file_path, 60);
  if (error || !data) return NextResponse.json({ error: "파일을 열 수 없어요." }, { status: 500 });
  return NextResponse.redirect(isPdf ? data.signedUrl : withDownloadName(data.signedUrl, script.file_name), { status: 302, headers: { "Cache-Control": "no-store" } });
}
