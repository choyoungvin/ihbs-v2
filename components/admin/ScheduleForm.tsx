"use client";

import { saveBroadcast } from "@/app/admin/(dashboard)/schedules/actions";
import { CheckboxField, TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";
import { weekdayLabel } from "@/lib/time/kst";
import type { Broadcast } from "@/types/database";
import { FormError } from "./FormStatus";

/**
 * 방송 추가·수정: 날짜 + 제목 중심 (한 번 하는 방송).
 * 예전에 만든 '매주 반복' 방송을 수정할 때만 반복 정보를 그대로 유지한다.
 */
export function ScheduleForm({ broadcast }: { broadcast?: Broadcast | null }) {
  const [state, onSubmit, pending] = useNoResetAction(saveBroadcast, undefined);
  const fe = state?.fieldErrors ?? {};
  const b = broadcast;
  const weekly = b?.schedule_type === "weekly";
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      {b && <input type="hidden" name="id" value={b.id} />}
      <input type="hidden" name="schedule_type" value={weekly ? "weekly" : "date"} />
      {weekly && <input type="hidden" name="day_of_week" value={b!.day_of_week ?? 1} />}
      <div className="sm:col-span-2">
        <FormError state={state} />
      </div>
      {weekly ? (
        <p className="rounded-control bg-background px-4 py-3 text-caption text-muted sm:col-span-2">
          예전에 만든 <b className="text-text">매주 {weekdayLabel(b!.day_of_week ?? 1)}요일</b> 반복 방송이에요. 요일은 그대로 두고 나머지만 고칠 수 있어요.
        </p>
      ) : (
        <TextField label="방송 날짜" name="broadcast_date" type="date" defaultValue={b?.broadcast_date ?? ""} required error={fe.broadcast_date} />
      )}
      <TextField label="방송 제목" name="title" defaultValue={b?.title} required maxLength={100} error={fe.title} />
      <div className="grid grid-cols-2 gap-3">
        <TextField label="시작 시간" name="broadcast_time" type="time" defaultValue={b?.broadcast_time.slice(0, 5) ?? "12:40"} required error={fe.broadcast_time} />
        <TextField label="종료 시간" name="end_time" type="time" defaultValue={b?.end_time.slice(0, 5) ?? "13:00"} required error={fe.end_time} />
      </div>
      <TextField label="진행자" name="host" defaultValue={b?.host ?? ""} optional maxLength={50} error={fe.host} />
      <TextField label="코너명" name="corner_name" defaultValue={b?.corner_name ?? ""} optional maxLength={50} error={fe.corner_name} />
      <div className="space-y-2 rounded-control bg-background p-4 sm:col-span-2">
        <CheckboxField name="is_cancelled" defaultChecked={b?.is_cancelled} label={weekly ? "모든 회차 휴방 (방송 일시 중단)" : "이 날 방송을 휴방으로 설정"} />
        {weekly && (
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
        <p className="text-caption text-muted">방송 상태(예정 → 방송 중 → 종료)는 시간에 맞춰 자동으로 바뀌어요.</p>
      </div>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingText="저장 중…">{b ? "수정 저장" : "방송 추가"}</SubmitButton>
      </div>
    </form>
  );
}
