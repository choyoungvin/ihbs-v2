"use server";

import { deleteById } from "@/lib/admin/crud";
import { updateSubmissionStatus } from "@/lib/admin/submissionActions";
import { STORY_STATUSES } from "@/lib/validation/admin";

export async function updateStoryStatus(f: FormData) {
  await updateSubmissionStatus("stories", STORY_STATUSES, f, "/admin/stories");
}

export async function deleteStory(f: FormData) {
  await deleteById("stories", f, "/admin/stories");
}
