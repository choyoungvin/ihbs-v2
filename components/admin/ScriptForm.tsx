"use client";

import { saveScript } from "@/app/admin/(dashboard)/scripts/actions";
import { Banner } from "@/components/common/Banner";
import { CheckboxField, SelectField, TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";
import type { Script } from "@/types/database";
import { FormError } from "./FormStatus";
import { ScriptFileUpload } from "./ScriptFileUpload";

export function ScriptForm({ script, broadcasts, canPublish = true }: { script?: Script | null; broadcasts: { id: string; label: string }[]; canPublish?: boolean }) {
  const [state, onSubmit, pending] = useNoResetAction(saveScript, undefined);
  const fe = state?.fieldErrors ?? {};
  const s = script;
  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
      {s && <input type="hidden" name="id" value={s.id} />}
      <div className="space-y-2 sm:col-span-2">
        <Banner tone="info">방송 종료 후 자동 공개됩니다. 개인정보와 가사를 확인한 뒤 공개 승인을 체크하세요.</Banner>
        <FormError state={state} />
      </div>
      <TextField label="대본 제목" name="title" defaultValue={s?.title} required maxLength={100} error={fe.title} />
      <SelectField label="연결할 방송" name="broadcast_id" defaultValue={s?.broadcast_id ?? ""} error={fe.broadcast_id} hint="방송에 연결하지 않은 대본은 학생에게 공개되지 않아요.">
        <option value="">연결 안 함 (비공개)</option>
        {broadcasts.map((b) => (
          <option key={b.id} value={b.id}>
            {b.label}
          </option>
        ))}
      </SelectField>
      <TextField label="방송 날짜" name="broadcast_date" type="date" defaultValue={s?.broadcast_date ?? ""} error={fe.broadcast_date} />
      <TextField label="코너명" name="corner_name" defaultValue={s?.corner_name ?? ""} optional maxLength={50} error={fe.corner_name} />
      <TextField label="작성자" name="writer" defaultValue={s?.writer ?? ""} optional maxLength={50} error={fe.writer} />
      {/* 텍스트 대본·비고 칸은 화면에서 뺐음: 예전 대본에 적힌 값은 그대로 유지 */}
      <input type="hidden" name="script_content" value={s?.script_content ?? ""} />
      <input type="hidden" name="notes" value={s?.notes ?? ""} />
      <div className="sm:col-span-2">
        <ScriptFileUpload initialPath={s?.file_path} initialName={s?.file_name} error={fe.file_path} />
      </div>
      <div className="sm:col-span-2">
        {canPublish ? (
          <CheckboxField name="is_public" defaultChecked={s?.is_public} label="공개 승인 (방송 종료 후 학생 화면에 자동 공개)" />
        ) : (
          <p className="rounded-control bg-background px-4 py-3 text-caption text-muted">
            공개 승인은 정국원부터 할 수 있어요. 지금: <b className="text-text">{s?.is_public ? "승인됨" : "승인 전"}</b>
          </p>
        )}
      </div>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingText="저장 중…">{s ? "수정 저장" : "대본 추가"}</SubmitButton>
      </div>
    </form>
  );
}
