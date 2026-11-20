"use server";

import { deleteById } from "@/lib/admin/crud";
import { updateSubmissionStatus } from "@/lib/admin/submissionActions";
import { SONG_STATUSES } from "@/lib/validation/admin";

export async function updateSongStatus(f: FormData) {
  await updateSubmissionStatus("song_requests", SONG_STATUSES, f, "/admin/song-requests");
}

export async function deleteSong(f: FormData) {
  await deleteById("song_requests", f, "/admin/song-requests");
}
