"use client";

import { saveSettings } from "@/app/admin/(dashboard)/settings/actions";
import { CheckboxField, TextAreaField, TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";
import { FormError } from "./FormStatus";

export function SettingsForm({ values, contactPublic }: { values: Record<string, string>; contactPublic: boolean }) {
  const [state, onSubmit, pending] = useNoResetAction(saveSettings, undefined);
  const fe = state?.fieldErrors ?? {};
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2">
        <FormError state={state} />
      </div>
      <TextField label="방송국 이름" name="station_name" defaultValue={values.station_name} required maxLength={50} error={fe.station_name} />
      <TextField label="앱 환영 문구" name="welcome_message" defaultValue={values.welcome_message} optional maxLength={100} error={fe.welcome_message} />
      <div className="sm:col-span-2">
        <TextAreaField label="방송국 소개" name="station_description" defaultValue={values.station_description} optional maxLength={1000} rows={4} error={fe.station_description} />
      </div>
      <TextField label="점심방송 기본 시간" name="lunch_broadcast_time" defaultValue={values.lunch_broadcast_time} optional maxLength={50} placeholder="예: 12:40 ~ 13:00" hint="안내 문구용이에요. 실제 방송 시간은 '방송 스케줄'에서 정해요." error={fe.lunch_broadcast_time} />
      <TextField
        label="인스타그램 주소"
        name="instagram_url"
        type="url"
        inputMode="url"
        defaultValue={values.instagram_url}
        optional
        placeholder="https://www.instagram.com/계정"
        hint="건의함 탭과 홈 바로가기가 이 주소로 연결돼요. 비워 두면 '준비 중'으로 표시돼요."
        error={fe.instagram_url}
      />
      <TextField label="대표 이메일" name="contact_email" type="email" defaultValue={values.contact_email} optional maxLength={100} error={fe.contact_email} />
      <div className="flex items-end">
        <CheckboxField name="contact_email_public" defaultChecked={contactPublic} label="대표 이메일을 학생 화면에 공개" />
      </div>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingText="저장 중…">설정 저장</SubmitButton>
      </div>
    </form>
  );
}
