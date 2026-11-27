import "server-only";
import mammoth from "mammoth";
import { hwpText, hwpxText, pdfText } from "./extractText";
import { withDownloadName } from "./fileTypes";
import { isScriptVisible } from "@/lib/broadcast/resolveStatus";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { sanitizeScriptHtml } from "./sanitize";
import { getKstDateString } from "@/lib/time/kst";
import type { Broadcast, Script } from "@/types/database";

/**
 * 학생용 대본 조회. service_role 은 "공개 조건을 통과한 대본 조회와 파일 signed URL 발급"에만 쓴다.
 * 조건(공개 승인 + 방송 연결 + 휴방 아님 + 방송 종료 후)은 resolveStatus.isScriptVisible 로 서버에서 판단한다.
 */

export type PublicScriptSummary = Pick<
  Script,
  "id" | "title" | "broadcast_date" | "corner_name" | "writer" | "file_type"
> & { broadcast_title: string };

export type PublicScriptDetail = PublicScriptSummary & { script_content: string | null; file_name: string | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SIGNED_URL_SECONDS = 300;
const BUCKET = "scripts";

export function isPublicScriptsAvailable(): boolean {
  return createAdminSupabase() !== null;
}

async function loadBroadcasts(ids: string[]): Promise<Map<string, Broadcast>> {
  const admin = createAdminSupabase();
  if (!admin || ids.length === 0) return new Map();
  const { data } = await admin.from("broadcasts").select("*").in("id", ids);
  return new Map(((data ?? []) as Broadcast[]).map((b) => [b.id, b]));
}

function toSummary(s: Script, b: Broadcast): PublicScriptSummary {
  return {
    id: s.id,
    title: s.title,
    broadcast_date: s.broadcast_date,
    corner_name: s.corner_name,
    writer: s.writer,
    file_type: s.file_type,
    broadcast_title: b.title,
  };
}

const SCRIPT_PAGE_SIZE = 10;

/** 학생 대본 목록 한 페이지 (최신 방송 날짜부터 10개씩) */
export async function listVisibleScriptsPage(page: number, now: Date = new Date()): Promise<{ rows: PublicScriptSummary[]; totalPages: number }> {
  const admin = createAdminSupabase();
  if (!admin) return { rows: [], totalPages: 1 };
  // 공개 여부는 방송 종료 시각까지 봐야 해서(isScriptVisible) 후보를 가볍게 다 가져와 걸러낸 뒤 자른다
  // shortcut: 최근 1000개(약 4년치)까지만 목록에 나옴, 넘으면 range 반복으로 바꾸기
  const { data, error } = await admin
    .from("scripts")
    .select("id, title, broadcast_date, corner_name, writer, file_type, is_public, broadcast_id")
    .eq("is_public", true)
    .not("broadcast_id", "is", null)
    .lte("broadcast_date", getKstDateString(now))
    .order("broadcast_date", { ascending: false })
    .limit(1000);
  if (error) throw new Error("data_load_failed:scripts");
  const scripts = (data ?? []) as Script[];
  const broadcasts = await loadBroadcasts([...new Set(scripts.map((s) => s.broadcast_id!))]);
  const visible = scripts.filter((s) => isScriptVisible(s, broadcasts.get(s.broadcast_id!), now));
  const from = (page - 1) * SCRIPT_PAGE_SIZE;
  return {
    rows: visible.slice(from, from + SCRIPT_PAGE_SIZE).map((s) => toSummary(s, broadcasts.get(s.broadcast_id!)!)),
    totalPages: Math.max(1, Math.ceil(visible.length / SCRIPT_PAGE_SIZE)),
  };
}

/** 공개 조건을 통과한 대본만 반환 (내부용: file_path 포함) */
async function getVisibleScriptRow(id: string, now: Date): Promise<{ script: Script; broadcast: Broadcast } | null> {
  if (!UUID.test(id)) return null;
  const admin = createAdminSupabase();
  if (!admin) return null;
  const { data } = await admin.from("scripts").select("*").eq("id", id).maybeSingle<Script>();
  if (!data?.broadcast_id) return null;
  const broadcast = (await loadBroadcasts([data.broadcast_id])).get(data.broadcast_id);
  if (!broadcast || !isScriptVisible(data, broadcast, now)) return null;
  return { script: data, broadcast };
}

export async function getVisibleScript(id: string, now: Date = new Date()): Promise<PublicScriptDetail | null> {
  const row = await getVisibleScriptRow(id, now);
  if (!row) return null;
  return {
    ...toSummary(row.script, row.broadcast),
    script_content: row.script.script_content,
    file_name: row.script.file_name,
  };
}

/** 짧은 유효기간 signed URL. 조건을 통과하지 못하면 null */
export async function createVisibleScriptFileUrl(id: string, download: boolean, now: Date = new Date()): Promise<string | null> {
  const row = await getVisibleScriptRow(id, now);
  if (!row?.script.file_path) return null;
  const admin = createAdminSupabase()!;
  const { data, error } = await admin.storage
    .from(BUCKET)
    .createSignedUrl(row.script.file_path, SIGNED_URL_SECONDS);
  if (error || !data) return null;
  return download ? withDownloadName(data.signedUrl, row.script.file_name) : data.signedUrl;
}

/** 웹 표시용 변환 상한 (너무 큰 파일로 서버가 느려지는 것 방지) */
const MAX_RENDER_BYTES = 20 * 1024 * 1024;

/** docx → sanitize 된 HTML, txt·pdf·hwp·hwpx → 본문 글자. 실패하면 null (다운로드로 대신) */
export async function renderVisibleScriptFile(
  id: string,
  now: Date = new Date(),
): Promise<{ kind: "html"; html: string } | { kind: "text"; text: string } | null> {
  const row = await getVisibleScriptRow(id, now);
  const s = row?.script;
  if (!s?.file_path || !s.file_type) return null;
  const admin = createAdminSupabase()!;
  const { data, error } = await admin.storage.from(BUCKET).download(s.file_path);
  if (error || !data || data.size > MAX_RENDER_BYTES) return null;
  try {
    if (s.file_type === "txt") return { kind: "text", text: await data.text() };
    if (s.file_type !== "docx") {
      const buf = Buffer.from(await data.arrayBuffer());
      const text = s.file_type === "pdf" ? await pdfText(buf) : s.file_type === "hwp" ? hwpText(buf) : await hwpxText(buf);
      return text ? { kind: "text", text } : null;
    }
    const { value } = await mammoth.convertToHtml({ buffer: Buffer.from(await data.arrayBuffer()) });
    return { kind: "html", html: sanitizeScriptHtml(value) };
  } catch {
    return null;
  }
}
