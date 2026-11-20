"use server";

import { adminContext, flash, PREVIEW_ERROR } from "@/lib/admin/crud";
import { uuid } from "@/lib/validation/admin";
import type { Profile } from "@/types/database";

const PATH = "/admin/members";

function errorCode(message = ""): string {
  if (message.includes("last_super_admin")) return "last_admin";
  if (message.includes("cannot_demote_self") || message.includes("cannot_delete_self")) return "self";
  return "error";
}

async function superCtx(f: FormData) {
  const ctx = await adminContext(true);
  if (!ctx.ok) flash(PATH, ctx.error === PREVIEW_ERROR ? "preview" : "forbidden");
  const id = uuid.safeParse(f.get("id"));
  if (!id.success) flash(PATH, "error");
  const { data: target } = await ctx.supabase.from("profiles").select("*").eq("id", id.data).maybeSingle<Profile>();
  if (!target) flash(PATH, "error");
  return { ...ctx, target };
}

/** 승인/거절/비활성화/재활성화 (super_admin 만, 트리거가 감사 로그와 보호 규칙을 다시 강제) */
export async function setMemberStatus(f: FormData) {
  const status = f.get("status");
  if (status !== "active" && status !== "inactive" && status !== "rejected") flash(PATH, "error");
  const { supabase, profile, target } = await superCtx(f);
  if (target.id === profile.id && status !== "active") flash(PATH, "self");
  const { error } = await supabase.from("profiles").update({ status }).eq("id", target.id);
  if (error) console.error("[admin] member status failed", error.code);
  flash(PATH, error ? errorCode(error.message) : "updated");
}

/** 권한 변경. super_admin 부여는 대상 학번을 다시 입력해야 한다 (별도 확인 절차) */
export async function setMemberRole(f: FormData) {
  const role = f.get("role");
  if (role !== "staff" && role !== "super_admin") flash(PATH, "error");
  const { supabase, profile, target } = await superCtx(f);
  if (target.status !== "active") flash(PATH, "error");
  if (role === "super_admin" && f.get("confirm") !== target.student_id) flash(PATH, "error");
  if (target.id === profile.id && role !== "super_admin") flash(PATH, "self");
  const { error } = await supabase.from("profiles").update({ role }).eq("id", target.id);
  if (error) console.error("[admin] member role failed", error.code);
  flash(PATH, error ? errorCode(error.message) : "updated");
}
