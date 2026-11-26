import "server-only";
import { fallbackBroadcasts, fallbackNotices, fallbackPlaylists, fallbackSettings } from "@/data/fallback";
import type { Broadcast, Notice, PlaylistItem, PublicSettings } from "@/types/database";
import { isSupabaseConfigured } from "./env";
import { createPublicSupabase as publicClient } from "./public";

// 학생 화면용 공개 조회 (anon, RLS 적용). 미연결 시 fallback data.

export class DataLoadError extends Error {
  constructor(what: string) {
    super(`data_load_failed:${what}`);
  }
}

export async function getPublicSettings(): Promise<PublicSettings> {
  if (!isSupabaseConfigured()) return fallbackSettings;
  const { data, error } = await publicClient().from("app_settings").select("key, value").eq("is_public", true);
  if (error) {
    console.error("[queries] settings load failed", error.code);
    return {};
  }
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value ?? ""])) as PublicSettings;
}

export async function getBroadcasts(): Promise<Broadcast[]> {
  if (!isSupabaseConfigured()) return fallbackBroadcasts;
  const { data, error } = await publicClient().from("broadcasts").select("*").order("broadcast_time");
  if (error) throw new DataLoadError("broadcasts");
  return (data ?? []) as Broadcast[];
}

export async function getPlaylists(limit = 300): Promise<PlaylistItem[]> {
  if (!isSupabaseConfigured()) return fallbackPlaylists;
  const { data, error } = await publicClient()
    .from("playlists")
    .select("*")
    .order("broadcast_date", { ascending: false })
    .order("display_order")
    .limit(limit);
  if (error) throw new DataLoadError("playlists");
  return (data ?? []) as PlaylistItem[];
}

/** 홈 화면 공지: '홈 화면에 게시'(is_public) 한 것만. 공지 탭(아래 두 함수)은 전부 보인다 */
export async function getPublicNotices(limit = 20): Promise<Notice[]> {
  if (!isSupabaseConfigured()) return fallbackNotices;
  const { data, error } = await publicClient()
    .from("notices")
    .select("*")
    .eq("is_public", true)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new DataLoadError("notices");
  return (data ?? []) as Notice[];
}

const NOTICE_PAGE_SIZE = 10;
const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/** 공지 게시판 한 페이지 + 전체 개수 (번호 매기기용) */
export async function getPublicNoticePage(page: number): Promise<{ rows: Notice[]; total: number; totalPages: number }> {
  const pages = (total: number) => Math.max(1, Math.ceil(total / NOTICE_PAGE_SIZE));
  if (!isSupabaseConfigured()) return { rows: fallbackNotices, total: fallbackNotices.length, totalPages: 1 };
  const from = (page - 1) * NOTICE_PAGE_SIZE;
  const { data, error, count } = await publicClient()
    .from("notices")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + NOTICE_PAGE_SIZE - 1);
  // PGRST103: 없는 페이지 → 빈 목록
  if (error?.code === "PGRST103") return { rows: [], total: count ?? 0, totalPages: pages(count ?? 0) };
  if (error) throw new DataLoadError("notices");
  return { rows: (data ?? []) as Notice[], total: count ?? 0, totalPages: pages(count ?? 0) };
}

export async function getPublicNotice(id: string): Promise<Notice | null> {
  if (!isSupabaseConfigured()) return fallbackNotices.find((n) => n.id === id) ?? null;
  if (!isUuid(id)) return null;
  const { data, error } = await publicClient().from("notices").select("*").eq("id", id).maybeSingle<Notice>();
  if (error) throw new DataLoadError("notices");
  return data;
}

const PLAYLIST_DATES_PER_PAGE = 7;

/** 학생 플레이리스트 한 페이지: 오늘(KST)까지의 날짜를 최신순 7개씩 묶어 그 날짜의 곡만 읽는다 */
export async function getPlaylistPage(page: number, today: string): Promise<{ items: PlaylistItem[]; totalPages: number }> {
  const pages = (n: number) => Math.max(1, Math.ceil(n / PLAYLIST_DATES_PER_PAGE));
  if (!isSupabaseConfigured()) return { items: fallbackPlaylists, totalPages: 1 };
  const db = publicClient();
  const all: string[] = [];
  // 날짜 칸만 1000행씩 끝까지 (PostgREST 한 번 최대 1000행)
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("playlists").select("broadcast_date").lte("broadcast_date", today).order("broadcast_date", { ascending: false }).range(from, from + 999);
    if (error) throw new DataLoadError("playlists");
    for (const r of data ?? []) all.push(r.broadcast_date as string);
    if ((data ?? []).length < 1000) break;
  }
  const dates = [...new Set(all)];
  const pageDates = dates.slice((page - 1) * PLAYLIST_DATES_PER_PAGE, page * PLAYLIST_DATES_PER_PAGE);
  if (!pageDates.length) return { items: [], totalPages: pages(dates.length) };
  const { data, error } = await db.from("playlists").select("*").in("broadcast_date", pageDates).order("broadcast_date", { ascending: false }).order("display_order");
  if (error) throw new DataLoadError("playlists");
  return { items: (data ?? []) as PlaylistItem[], totalPages: pages(dates.length) };
}
