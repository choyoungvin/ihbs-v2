"use client";

import { saveNotice } from "@/app/admin/(dashboard)/notices/actions";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/forms/Field";
import { NOTICE_CATEGORIES } from "@/lib/notices/categories";
import { getKstDateString } from "@/lib/time/kst";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";
import type { Notice } from "@/types/database";
import { FormError } from "./FormStatus";
import { NoticeAttachmentsUpload } from "./NoticeAttachmentsUpload";

export function NoticeForm({ notice }: { notice?: Notice | null }) {
  const [state, onSubmit, pending] = useNoResetAction(saveNotice, undefined);
  const fe = state?.fieldErrors ?? {};
  const n = notice;
  const today = getKstDateString();
  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
      {n && <input type="hidden" name="id" value={n.id} />}
      <div className="sm:col-span-2">
        <FormError state={state} />
      </div>
      <div className="sm:col-span-2">
        <TextField label="제목" name="title" defaultValue={n?.title} required maxLength={100} error={fe.title} />
      </div>
      <div>
        <TextField
          label="작성일"
          name="created_date"
          type="date"
          defaultValue={n ? getKstDateString(new Date(n.created_at)) : today}
          max={today}
          required
          hint="지난 공지를 옮겨 적을 때는 원래 날짜로 바꿔 주세요."
          error={fe.created_date}
        />
      </div>
      <div>
        <SelectField label="분류" name="category" defaultValue={n?.category ?? "안내"} optional error={fe.category}>
          <option value="">없음</option>
          {NOTICE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
          {/* 예전에 직접 적은 분류는 그대로 고를 수 있게 남겨 둔다 */}
          {n?.category && !(NOTICE_CATEGORIES as readonly string[]).includes(n.category) && <option value={n.category}>{n.category}</option>}
        </SelectField>
      </div>
      <div className="sm:col-span-2">
        <TextAreaField label="내용" name="content" defaultValue={n?.content} required maxLength={5000} rows={6} error={fe.content} />
      </div>
      <div className="sm:col-span-2">
        <NoticeAttachmentsUpload initial={n?.attachments ?? []} />
      </div>
      <div className="sm:col-span-2">
        <CheckboxField name="is_public" defaultChecked={n?.is_public ?? true} label="홈 화면에 게시 (체크하지 않으면 공지 탭에만 보여요)" />
      </div>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingText="저장 중…">{n ? "수정 저장" : "공지 추가"}</SubmitButton>
      </div>
    </form>
  );
}
