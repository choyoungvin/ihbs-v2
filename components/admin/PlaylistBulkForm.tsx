"use client";

import { saveBulkPlaylist } from "@/app/admin/(dashboard)/playlists/actions";
import { TextAreaField, TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";
import { MAX_BULK_SONGS } from "@/lib/playlist/bulk";
import { FormError } from "./FormStatus";

export function PlaylistBulkForm({ today }: { today: string }) {
  const [state, onSubmit, pending] = useNoResetAction(saveBulkPlaylist, undefined);
  const fe = state?.fieldErrors ?? {};
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2">
        <FormError state={state} />
      </div>
      <TextField label="방송 날짜" name="broadcast_date" type="date" defaultValue={today} required error={fe.broadcast_date} />
      <TextField label="방송 제목" name="broadcast_title" optional maxLength={100} error={fe.broadcast_title} />
      <TextField label="담당자" name="host" optional maxLength={50} error={fe.host} />
      <div className="sm:col-span-2">
        <TextAreaField
          label="곡 목록"
          name="songs"
          required
          rows={7}
          placeholder={"Hype Boy - NewJeans\n밤양갱 - 비비\nSupernova - aespa | https://youtu.be/..."}
          hint={`한 줄에 한 곡씩 "곡 제목 - 가수명" (최대 ${MAX_BULK_SONGS}곡). 적은 순서대로 표시돼요. 링크는 뒤에 " | 주소"로 붙이고, 없으면 유튜브 검색 링크가 자동으로 만들어져요.`}
          error={fe.songs}
        />
      </div>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingText="저장 중…">
          목록 한 번에 추가
        </SubmitButton>
      </div>
    </form>
  );
}
