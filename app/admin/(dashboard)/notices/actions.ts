"use server";

import { deleteById, saveRow, type ActionState } from "@/lib/admin/crud";
import { formToObject, noticeSchema, uuid, zodFieldErrors } from "@/lib/validation/admin";

const PATH = "/admin/notices";

export async function saveNotice(_prev: ActionState, f: FormData): Promise<ActionState> {
  const id = f.get("id") ? uuid.safeParse(f.get("id")) : null;
  if (id && !id.success) return { error: "잘못된 요청입니다." };
  const parsed = noticeSchema.safeParse(formToObject(f, ["is_public"]));
  if (!parsed.success) return { error: "입력 내용을 확인해 주세요.", fieldErrors: zodFieldErrors(parsed.error) };
  return saveRow("notices", id?.data ?? null, parsed.data, PATH);
}

export async function deleteNotice(f: FormData) {
  await deleteById("notices", f, PATH);
}
