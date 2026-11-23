"use server";

import { deleteById, saveRow, type ActionState } from "@/lib/admin/crud";
import { parseAttachments } from "@/lib/notices/attachments";
import { formToObject, noticeSchema, uuid, zodFieldErrors } from "@/lib/validation/admin";

const PATH = "/admin/notices";

export async function saveNotice(_prev: ActionState, f: FormData): Promise<ActionState> {
  const id = f.get("id") ? uuid.safeParse(f.get("id")) : null;
  if (id && !id.success) return { error: "잘못된 요청입니다." };
  const parsed = noticeSchema.safeParse(formToObject(f, ["is_public"]));
  if (!parsed.success) return { error: "입력 내용을 확인해 주세요.", fieldErrors: zodFieldErrors(parsed.error) };
  const attachments = parseAttachments(f.get("attachments"));
  if (!attachments) return { error: "첨부파일 정보가 올바르지 않아요. 다시 올려 주세요." };
  // 첨부가 한 번도 없던 공지는 attachments 칸을 건드리지 않는다 (0007 마이그레이션 전에도 공지 저장이 되도록)
  const row = attachments.length || f.get("had_attachments") ? { ...parsed.data, attachments } : parsed.data;
  return saveRow("notices", id?.data ?? null, row, PATH);
}

export async function deleteNotice(f: FormData) {
  await deleteById("notices", f, PATH);
}
