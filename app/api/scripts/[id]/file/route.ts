import { NextResponse, type NextRequest } from "next/server";
import { createVisibleScriptFileUrl } from "@/lib/scripts/publicScripts";

/** 공개 조건을 통과한 대본만 짧은 유효기간 signed URL 로 보낸다. 아니면 404. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/scripts/[id]/file">) {
  const { id } = await ctx.params;
  const url = await createVisibleScriptFileUrl(id, request.nextUrl.searchParams.get("download") === "1");
  if (!url) return NextResponse.json({ error: "대본을 찾을 수 없어요." }, { status: 404 });
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store" } });
}
