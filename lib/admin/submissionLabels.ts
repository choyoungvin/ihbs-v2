import type { SongRequestStatus, StoryCategory, StoryStatus } from "@/types/database";

export const STORY_STATUS_LABEL: Record<StoryStatus, string> = { pending: "미확인", confirmed: "확인 완료" };
export const SONG_STATUS_LABEL: Record<SongRequestStatus, string> = { pending: "미확인", confirmed: "확인 완료" };
export const STORY_CATEGORY_LABEL: Record<StoryCategory, string> = { story: "사연", congratulation: "축하", concern: "고민", report: "제보", other: "기타" };
