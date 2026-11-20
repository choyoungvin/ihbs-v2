"use client";

import { savePlaylistItem } from "@/app/admin/(dashboard)/playlists/actions";
import { TextField } from "@/components/forms/Field";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { useNoResetAction } from "@/components/forms/useNoResetAction";
import type { PlaylistItem } from "@/types/database";
import { FormError } from "./FormStatus";

export function PlaylistForm({ item, today }: { item?: PlaylistItem | null; today: string }) {
  const [state, onSubmit, pending] = useNoResetAction(savePlaylistItem, undefined);
  const fe = state?.fieldErrors ?? {};
  const p = item;
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="sm:col-span-2">
        <FormError state={state} />
      </div>
      <TextField label="방송 날짜" name="broadcast_date" type="date" defaultValue={p?.broadcast_date ?? today} required error={fe.broadcast_date} />
      <TextField label="방송 제목" name="broadcast_title" defaultValue={p?.broadcast_title ?? ""} optional maxLength={100} error={fe.broadcast_title} />
      <TextField label="곡 제목" name="song_title" defaultValue={p?.song_title} required maxLength={200} error={fe.song_title} />
      <TextField label="가수명" name="artist" defaultValue={p?.artist} required maxLength={100} error={fe.artist} />
      <TextField label="설명" name="description" defaultValue={p?.description ?? ""} optional maxLength={500} error={fe.description} />
      <TextField label="담당자" name="host" defaultValue={p?.host ?? ""} optional maxLength={50} error={fe.host} />
      <TextField
        label="외부 링크"
        name="external_url"
        type="url"
        inputMode="url"
        defaultValue={p?.external_url ?? ""}
        optional
        placeholder="https://"
        hint="비워 두면 '가수명 + 곡 제목'으로 유튜브 검색 링크가 자동으로 만들어져요."
        error={fe.external_url}
      />
      <TextField label="표시 순서" name="display_order" type="number" min={0} max={1000} defaultValue={p?.display_order ?? 1} error={fe.display_order} />
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingText="저장 중…">{p ? "수정 저장" : "곡 추가"}</SubmitButton>
      </div>
    </form>
  );
}
