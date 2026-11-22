"use client";

import { useState } from "react";
import { saveBroadcast } from "@/app/admin/(dashboard)/schedules/actions";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";
import { weekdayLabel } from "@/lib/time/kst";
import type { Broadcast } from "@/types/database";
import { FormError } from "./FormStatus";

export function ScheduleForm({ broadcast }: { broadcast?: Broadcast | null }) {
  const [state, onSubmit, pending] = useNoResetAction(saveBroadcast, undefined);
  const [type, setType] = useState(broadcast?.schedule_type ?? "weekly");
  const fe = state?.fieldErrors ?? {};
  const b = broadcast;
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      {b && <input type="hidden" name="id" value={b.id} />}
      <div className="sm:col-span-2">
        <FormError state={state} />
      </div>
      <TextField label="방송 제목" name="title" defaultValue={b?.title} required maxLength={100} error={fe.title} />
      <SelectField label="편성 유형" name="schedule_type" value={type} onChange={(e) => setType(e.target.value as "weekly" | "date")} hint={type === "weekly" ? "매주 같은 요일·시간에 계속 편성돼요. 한 번만 하는 방송은 '특정 날짜 1회'를 고르세요." : undefined} error={fe.schedule_type}>
        <option value="weekly">매주 반복 (요일)</option>
        <option value="date">특정 날짜 1회</option>
      </SelectField>
      {type === "weekly" ? (
        <SelectField label="요일" name="day_of_week" defaultValue={b?.day_of_week ?? 1} error={fe.day_of_week}>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <option key={d} value={d}>
              {weekdayLabel(d)}요일
            </option>
          ))}
        </SelectField>
      ) : (
        <TextField label="방송 날짜" name="broadcast_date" type="date" defaultValue={b?.broadcast_date ?? ""} required error={fe.broadcast_date} />
      )}
      <div className="grid grid-cols-2 gap-3">
        <TextField label="시작 시간" name="broadcast_time" type="time" defaultValue={b?.broadcast_time.slice(0, 5) ?? "12:40"} required error={fe.broadcast_time} />
        <TextField label="종료 시간" name="end_time" type="time" defaultValue={b?.end_time.slice(0, 5) ?? "13:00"} required error={fe.end_time} />
      </div>
      <TextField label="진행자" name="host" defaultValue={b?.host ?? ""} optional maxLength={50} error={fe.host} />
      <TextField label="코너명" name="corner_name" defaultValue={b?.corner_name ?? ""} optional maxLength={50} error={fe.corner_name} />
      <div className="sm:col-span-2">
        <TextAreaField label="설명" name="description" defaultValue={b?.description ?? ""} optional maxLength={1000} error={fe.description} />
      </div>
      <div className="space-y-2 rounded-control bg-background p-4 sm:col-span-2">
        <p className="text-caption font-semibold">휴방 설정</p>
        <CheckboxField
          name="is_cancelled"
          defaultChecked={b?.is_cancelled}
          label={type === "date" ? "이 날짜 방송을 휴방으로 설정" : "모든 회차 휴방 (방송 일시 중단)"}
        />
        {type === "weekly" && (
          <TextField
            label="특정 날짜만 휴방"
            name="cancelled_dates"
            defaultValue={(b?.cancelled_dates ?? []).join(", ")}
            optional
            placeholder="예: 2026-12-25, 2027-01-01"
            hint="YYYY-MM-DD 형식, 여러 날짜는 쉼표로 구분"
            error={fe.cancelled_dates}
          />
        )}
        <p className="text-caption text-muted">방송 상태(예정/방송 중/종료)는 한국 시간 기준으로 자동 계산돼요. 휴방은 자동 계산보다 우선합니다.</p>
      </div>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingText="저장 중…">{b ? "수정 저장" : "방송 추가"}</SubmitButton>
      </div>
    </form>
  );
}
