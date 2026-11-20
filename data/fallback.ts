/**
 * 개발용 임시 데이터 (Supabase 연결 정보가 없을 때만 사용).
 * 운영 데이터가 아니며, 운영 환경에서는 관리자 페이지에서 입력한 DB 데이터만 사용한다.
 */
import type { Broadcast, Notice, PlaylistItem, PublicSettings } from "@/types/database";

const T = "2026-01-01T00:00:00Z";

export const fallbackSettings: PublicSettings = {
  station_name: "IHBS 교육방송국",
  station_description: "인하공업전문대학 교육방송국 IHBS는 점심시간 교내 방송을 만드는 학생 방송국입니다.",
  welcome_message: "오늘도 IHBS와 함께해요!",
  lunch_broadcast_time: "12:40 ~ 13:00",
  instagram_url: "",
};

const weekday = (day: number, title: string): Broadcast => ({
  id: `fallback-weekly-${day}`,
  title,
  schedule_type: "weekly",
  day_of_week: day,
  broadcast_date: null,
  broadcast_time: "12:40",
  end_time: "13:00",
  host: "IHBS 아나운서",
  corner_name: "점심방송",
  description: "개발용 예시 방송입니다.",
  is_cancelled: false,
  cancelled_dates: [],
  created_at: T,
  updated_at: T,
});

export const fallbackBroadcasts: Broadcast[] = [
  weekday(1, "월요일 점심방송"),
  weekday(2, "화요일 점심방송"),
  weekday(3, "수요일 점심방송"),
  weekday(4, "목요일 점심방송"),
  weekday(5, "금요일 점심방송"),
];

export const fallbackPlaylists: PlaylistItem[] = [
  {
    id: "fallback-pl-1",
    broadcast_date: "2026-01-02",
    broadcast_title: "예시 점심방송",
    song_title: "예시 곡",
    artist: "예시 가수",
    description: "개발용 예시 데이터",
    host: "IHBS",
    external_url: null,
    display_order: 1,
    created_at: T,
    updated_at: T,
  },
];

export const fallbackNotices: Notice[] = [
  {
    id: "fallback-notice-1",
    title: "개발용 안내",
    content: "Supabase가 연결되지 않아 예시 데이터를 보여주고 있습니다.",
    category: "안내",
    author: "IHBS",
    is_public: true,
    created_at: T,
    updated_at: T,
  },
];
