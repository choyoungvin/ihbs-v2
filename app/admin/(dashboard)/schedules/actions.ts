"use server";

import { deleteById, saveRow, type ActionState } from "@/lib/admin/crud";
import { broadcastSchema, formToObject, uuid, zodFieldErrors } from "@/lib/validation/admin";

const PATH = "/admin/schedules";

export async function saveBroadcast(_prev: ActionState, f: FormData): Promise<ActionState> {
  const id = f.get("id") ? uuid.safeParse(f.get("id")) : null;
  if (id && !id.success) return { error: "잘못된 요청입니다." };
  const parsed = broadcastSchema.safeParse(formToObject(f, ["is_cancelled"]));
  if (!parsed.success) return { error: "입력 내용을 확인해 주세요.", fieldErrors: zodFieldErrors(parsed.error) };
  return saveRow("broadcasts", id?.data ?? null, parsed.data, PATH);
}

export async function deleteBroadcast(f: FormData) {
  await deleteById("broadcasts", f, PATH);
}
