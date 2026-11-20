"use server";

import { adminContext, dbErrorMessage, flash, type ActionState } from "@/lib/admin/crud";
import { formToObject, settingsSchema, zodFieldErrors } from "@/lib/validation/admin";

const DESCRIPTIONS: Record<string, string> = {
  station_name: "방송국 이름",
  station_description: "방송국 소개",
  welcome_message: "홈 화면 환영 문구",
  lunch_broadcast_time: "점심방송 기본 시간 (안내용)",
  instagram_url: "방송국 인스타그램 주소 (건의함 버튼 연결)",
  contact_email: "대표 이메일",
};

export async function saveSettings(_prev: ActionState, f: FormData): Promise<ActionState> {
  const parsed = settingsSchema.safeParse(formToObject(f, ["contact_email_public"]));
  if (!parsed.success) return { error: "입력 내용을 확인해 주세요.", fieldErrors: zodFieldErrors(parsed.error) };
  const ctx = await adminContext();
  if (!ctx.ok) return { error: ctx.error };
  const v = parsed.data;
  const rows = (Object.keys(DESCRIPTIONS) as (keyof typeof DESCRIPTIONS)[]).map((key) => ({
    key,
    value: (v[key as keyof typeof v] as string | null) ?? "",
    description: DESCRIPTIONS[key],
    is_public: key === "contact_email" ? v.contact_email_public : true,
  }));
  const { error } = await ctx.supabase.from("app_settings").upsert(rows, { onConflict: "key" });
  if (error) {
    console.error("[admin] settings failed", error.code);
    return { error: dbErrorMessage(error) };
  }
  flash("/admin/settings", "saved");
}
