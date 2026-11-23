export type Role = "staff" | "super_admin";
export type AccountStatus = "pending" | "active" | "inactive" | "rejected";

export interface Profile {
  id: string;
  auth_user_id: string;
  student_id: string;
  name: string;
  role: Role;
  department: string | null;
  position: string | null;
  status: AccountStatus;
  show_profile: boolean;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ScheduleType = "weekly" | "date";

export interface Broadcast {
  id: string;
  title: string;
  schedule_type: ScheduleType;
  /** 0=일 … 6=토 (weekly 전용) */
  day_of_week: number | null;
  /** YYYY-MM-DD (date 전용) */
  broadcast_date: string | null;
  /** HH:MM 또는 HH:MM:SS */
  broadcast_time: string;
  end_time: string;
  host: string | null;
  corner_name: string | null;
  description: string | null;
  is_cancelled: boolean;
  cancelled_dates: string[];
  created_at: string;
  updated_at: string;
}

export type ScriptFileType = "pdf" | "docx" | "hwp" | "hwpx" | "txt";

export interface Script {
  id: string;
  title: string;
  broadcast_id: string | null;
  broadcast_date: string | null;
  corner_name: string | null;
  writer: string | null;
  script_content: string | null;
  file_path: string | null;
  file_name: string | null;
  file_type: ScriptFileType | null;
  is_public: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlaylistItem {
  id: string;
  broadcast_date: string;
  broadcast_title: string | null;
  song_title: string;
  artist: string;
  description: string | null;
  host: string | null;
  external_url: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export type StoryCategory = "story" | "congratulation" | "concern" | "report" | "other";
export type StoryStatus = "pending" | "confirmed";

export interface Story {
  id: string;
  nickname: string | null;
  is_anonymous: boolean;
  category: StoryCategory;
  content: string;
  contact_allowed: boolean;
  contact_info: string | null;
  privacy_agreed: boolean;
  status: StoryStatus;
  created_at: string;
  updated_at: string;
}

export type SongRequestStatus = "pending" | "confirmed";

export interface SongRequest {
  id: string;
  nickname: string | null;
  is_anonymous: boolean;
  song_title: string;
  artist: string;
  message: string | null;
  contact_allowed: boolean;
  contact_info: string | null;
  privacy_agreed: boolean;
  status: SongRequestStatus;
  created_at: string;
  updated_at: string;
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  category: string | null;
  author: string | null;
  is_public: boolean;
  /** 0007 마이그레이션 전에는 없을 수 있음 */
  attachments?: { path: string; name: string; size: number }[];
  created_at: string;
  updated_at: string;
}

export interface AppSetting {
  id: string;
  key: string;
  value: string | null;
  description: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  target_id: string | null;
  detail: Record<string, unknown> | null;
  created_at: string;
}

/** 앱이 읽는 설정 키 */
export type SettingKey =
  | "station_name"
  | "welcome_message"
  | "lunch_broadcast_time"
  | "instagram_url"
  | "contact_email";

export type PublicSettings = Partial<Record<SettingKey, string>>;
