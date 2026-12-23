"use client";

import { saveBulkPlaylist } from "@/app/admin/(dashboard)/playlists/actions";
import { TextAreaField, TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";
import { MAX_BULK_SONGS } from "@/lib/playlist/bulk";
import type { PlaylistItem } from "@/types/database";
import { FormError } from "./FormStatus";

/** 하루 플레이리스트 등록 / 수정 (edit 가 있으면 그날 목록을 채워서 수정) */
export function PlaylistBulkForm({ today, edit }: { today: string; edit?: { date: string; items: PlaylistItem[] } }) {
  const [state, onSubmit, pending] = useNoResetAction(saveBulkPlaylist, undefined);
  const fe = state?.fieldErrors ?? {};
  const items = edit?.items ?? [];
  const songs = items.map((i) => `${i.song_title} - ${i.artist}${i.external_url ? ` | ${i.external_url}` : ""}`).join("\n");
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      {edit && <input type="hidden" name="original_date" value={edit.date} />}
      {items.map((item) => <input key={item.id} type="hidden" name="original_id" value={item.id} />)}
      <div className="sm:col-span-2">
        <FormError state={state} />
      </div>
      <TextField label="방송 날짜" name="broadcast_date" type="date" defaultValue={edit?.date ?? today} required error={fe.broadcast_date} />
      <TextField label="방송 제목" name="broadcast_title" defaultValue={items.find((i) => i.broadcast_title)?.broadcast_title ?? ""} optional maxLength={100} error={fe.broadcast_title} />
      {/* 담당자 칸은 화면에서 뺐음: 예전 값은 그대로 유지 */}
      <input type="hidden" name="host" value={items.find((i) => i.host)?.host ?? ""} />
      <div className="sm:col-span-2">
        <TextAreaField
          label="곡 목록"
          name="songs"
          required
          rows={7}
          defaultValue={songs}
          placeholder={"Hype Boy - NewJeans\n밤양갱 - 비비\nSupernova - aespa | https://youtu.be/..."}
          hint={`한 줄에 한 곡씩 "곡 제목 - 가수명" (최대 ${MAX_BULK_SONGS}곡). 적은 순서대로 표시돼요. 링크는 뒤에 " | 주소"로 붙이고, 없으면 유튜브 검색 링크가 자동으로 만들어져요.${edit ? " 줄을 지우면 그 곡이 빠지고, 순서를 바꾸면 그대로 반영돼요." : ""}`}
          error={fe.songs}
        />
      </div>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingText="저장 중…">
          {edit ? "수정 저장" : "플레이리스트 등록"}
        </SubmitButton>
      </div>
    </form>
  );
}
