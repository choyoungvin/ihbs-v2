"use server";

import { deleteById, saveRow, type ActionState } from "@/lib/admin/crud";
import { broadcastSchema, formToObject, uuid, zodFieldErrors } from "@/lib/validation/admin";

const PATH = "/admin/schedules";

export async function saveBroadcast(_prev: ActionState, f: FormData): Promise<ActionState> {
  const id = f.get("id") ? uuid.safeParse(f.get("id")) : null;
  if (id && !id.success) return { error: "잘못된 요청입니다." };
  const obj = formToObject(f, ["is_cancelled"]);
  // 방송 이름 = 코너명 (제목 칸은 화면에서 뺐음)
  const corner = String(obj.corner_name ?? "").trim();
  if (!corner) return { error: "입력 내용을 확인해 주세요.", fieldErrors: { corner_name: "코너명을 입력해 주세요." } };
  obj.title = corner;
  const parsed = broadcastSchema.safeParse(obj);
  if (!parsed.success) return { error: "입력 내용을 확인해 주세요.", fieldErrors: zodFieldErrors(parsed.error) };
  return saveRow("broadcasts", id?.data ?? null, parsed.data, PATH);
}

export async function deleteBroadcast(f: FormData) {
  await deleteById("broadcasts", f, PATH);
}
