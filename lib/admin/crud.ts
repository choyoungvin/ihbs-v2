import "server-only";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getActiveStaff, getActiveSuperAdmin } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export type ActionState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

type Ctx =
  | { ok: true; profile: Profile; supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabase>>> }
  | { ok: false; error: string };

export const PREVIEW_ERROR = "미리보기 모드(Supabase 미연결)에서는 저장·수정·삭제할 수 없어요.";
export const FORBIDDEN_ERROR = "권한이 없습니다. 다시 로그인해 주세요.";

/** 서버 액션마다 호출: 로그인 + active + role 을 매번 다시 검증 */
export async function adminContext(superOnly = false): Promise<Ctx> {
  if (!isSupabaseConfigured()) return { ok: false, error: PREVIEW_ERROR };
  const profile = superOnly ? await getActiveSuperAdmin() : await getActiveStaff();
  const supabase = await createServerSupabase();
  if (!profile || !supabase) return { ok: false, error: FORBIDDEN_ERROR };
  return { ok: true, profile, supabase };
}

/** DB 오류 → 사용자용 메시지 (내부 상세는 노출하지 않음) */
export function dbErrorMessage(error: { code?: string; message?: string } | null): string {
  const msg = error?.message ?? "";
  if (msg.includes("last_super_admin")) return "마지막 남은 최고관리자는 강등·비활성화·삭제할 수 없어요.";
  if (msg.includes("cannot_demote_self")) return "자기 자신의 권한은 낮추거나 비활성화할 수 없어요.";
  if (msg.includes("cannot_delete_self")) return "자기 자신의 계정은 삭제할 수 없어요.";
  if (error?.code === "23505") return "이미 등록된 값이에요.";
  if (error?.code === "23514" || error?.code === "22P02" || error?.code === "22007") return "입력 값이 허용 범위를 벗어났어요. 다시 확인해 주세요.";
  if (error?.code === "42501") return "권한이 없어 처리하지 못했어요.";
  return "처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

export type Table = "broadcasts" | "scripts" | "playlists" | "notices";

/** id 가 있으면 수정, 없으면 추가. 성공 시 목록으로 이동 */
export async function saveRow(table: Table, id: string | null, row: Record<string, unknown>, listPath: string): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { error: ctx.error };
  const { error } = id ? await ctx.supabase.from(table).update(row).eq("id", id) : await ctx.supabase.from(table).insert(row);
  if (error) {
    console.error(`[admin] save ${table} failed`, error.code);
    return { error: dbErrorMessage(error) };
  }
  revalidatePath(listPath);
  redirect(`${listPath}?msg=saved`);
}

export function flash(listPath: string, msg: string): never {
  revalidatePath(listPath);
  redirect(`${listPath}?msg=${msg}`);
}

/** 공통 삭제: 권한 재검증 → 삭제 → 목록으로 이동 */
export async function deleteById(table: Table | "stories" | "song_requests", f: FormData, listPath: string): Promise<never> {
  const id = f.get("id");
  const ctx = await adminContext();
  if (!ctx.ok) flash(listPath, ctx.error === PREVIEW_ERROR ? "preview" : "forbidden");
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) flash(listPath, "error");
  const { error } = await ctx.supabase.from(table).delete().eq("id", id);
  if (error) console.error(`[admin] delete ${table} failed`, error.code);
  flash(listPath, error ? "error" : "deleted");
}
