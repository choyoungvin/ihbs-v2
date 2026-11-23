import "server-only";
import { fallbackBroadcasts, fallbackNotices, fallbackPlaylists, fallbackSettings } from "@/data/fallback";
import type { AppSetting, AuditLog, Broadcast, Notice, PlaylistItem, Profile, Script, SongRequest, Story } from "@/types/database";
import { countPages, pageOf, PAGE_SIZE, type Paged } from "@/lib/admin/pagination";
import { isSupabaseConfigured } from "./env";
import { createServerSupabase } from "./server";

/** 관리자 화면용 조회 (로그인 사용자 권한 = RLS 적용). 미연결 시 fallback data. */
async function db() {
  const s = await createServerSupabase();
  if (!s) throw new Error("not_configured");
  return s;
}

function check<T>(res: { data: T | null; error: { code?: string } | null }, what: string): T {
  if (res.error) throw new Error(`data_load_failed:${what}`);
  return (res.data ?? []) as T;
}

const range = (page: number, size = PAGE_SIZE) => [(page - 1) * size, page * size - 1] as const;

function checkPage<T>(res: { data: T[] | null; error: { code?: string } | null; count: number | null }, page: number, what: string): Paged<T> {
  // 마지막 페이지 뒤를 요청하면 PostgREST 가 PGRST103 을 돌려준다 → 빈 페이지
  if (res.error?.code === "PGRST103") return { rows: [], page, totalPages: countPages(res.count ?? 0) };
  return { rows: check(res, what), page, totalPages: countPages(res.count ?? 0) };
}

export async function listBroadcasts(): Promise<Broadcast[]> {
  if (!isSupabaseConfigured()) return fallbackBroadcasts;
  return check(await (await db()).from("broadcasts").select("*").order("schedule_type", { ascending: false }).order("day_of_week").order("broadcast_date", { ascending: false }).order("broadcast_time"), "broadcasts");
}

export async function getBroadcast(id: string): Promise<Broadcast | null> {
  if (!isSupabaseConfigured()) return fallbackBroadcasts.find((b) => b.id === id) ?? null;
  const { data } = await (await db()).from("broadcasts").select("*").eq("id", id).maybeSingle<Broadcast>();
  return data;
}

export async function listScripts(page: number): Promise<Paged<Script>> {
  if (!isSupabaseConfigured()) return pageOf([], page);
  const res = await (await db()).from("scripts").select("*", { count: "exact" }).order("broadcast_date", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).range(...range(page));
  return checkPage(res, page, "scripts");
}

export async function getScript(id: string): Promise<Script | null> {
  if (!isSupabaseConfigured()) return null;
  const { data } = await (await db()).from("scripts").select("*").eq("id", id).maybeSingle<Script>();
  return data;
}

export const PLAYLIST_DAYS_PER_PAGE = 5;
export type PlaylistDay = { date: string; items: PlaylistItem[] };

/** 플레이리스트를 날짜별로 묶어 최신 날짜부터 한 페이지에 5일씩 */
export async function listPlaylistDays(page: number): Promise<Paged<PlaylistDay>> {
  const size = PLAYLIST_DAYS_PER_PAGE;
  let dates: string[];
  let items: PlaylistItem[];
  if (!isSupabaseConfigured()) {
    dates = [...new Set(fallbackPlaylists.map((p) => p.broadcast_date))].sort().reverse();
    items = fallbackPlaylists;
  } else {
    const s = await db();
    const all: string[] = [];
    // PostgREST 는 한 번에 최대 1000행 → 날짜만 1000행씩 끝까지 읽는다
    for (let from = 0; ; from += 1000) {
      const rows = check(await s.from("playlists").select("broadcast_date").order("broadcast_date", { ascending: false }).range(from, from + 999), "playlist_dates") as { broadcast_date: string }[];
      for (const r of rows) all.push(r.broadcast_date);
      if (rows.length < 1000) break;
    }
    dates = [...new Set(all)];
    const pageDates = dates.slice((page - 1) * size, page * size);
    items = pageDates.length ? check(await s.from("playlists").select("*").in("broadcast_date", pageDates), "playlists") : [];
  }
  const pageDates = dates.slice((page - 1) * size, page * size);
  return {
    rows: pageDates.map((date) => ({ date, items: items.filter((i) => i.broadcast_date === date).sort((a, b) => a.display_order - b.display_order) })),
    page,
    totalPages: countPages(dates.length, size),
  };
}

/** 수정 화면용: 그날의 곡 전체 (순서대로) */
export async function getPlaylistDay(date: string): Promise<PlaylistItem[]> {
  if (!isSupabaseConfigured()) return fallbackPlaylists.filter((p) => p.broadcast_date === date).sort((a, b) => a.display_order - b.display_order);
  return check(await (await db()).from("playlists").select("*").eq("broadcast_date", date).order("display_order"), "playlist_day");
}

// 연락처(contact_info)는 DB 에서 직접 조회할 수 없다(0008). 나머지 칸만 읽고, 연락처는 submission_contacts() 로 따로 받는다 (수습국원은 가린 값)
const STORY_COLS = "id, nickname, is_anonymous, category, content, contact_allowed, privacy_agreed, status, created_at, updated_at";
const SONG_COLS = "id, nickname, is_anonymous, song_title, artist, message, contact_allowed, privacy_agreed, status, created_at, updated_at";

async function withContacts<T extends { id: string }>(kind: "stories" | "song_requests", paged: Paged<T>): Promise<Paged<T & { contact_info: string | null }>> {
  const ids = paged.rows.map((r) => r.id);
  const { data, error } = ids.length ? await (await db()).rpc("submission_contacts", { p_kind: kind, p_ids: ids }) : { data: [], error: null };
  if (error) console.error(`[admin] ${kind} contacts failed`, error.code);
  const map = new Map(((data ?? []) as { id: string; contact: string }[]).map((c) => [c.id, c.contact]));
  return { ...paged, rows: paged.rows.map((r) => ({ ...r, contact_info: map.get(r.id) ?? null })) };
}

export async function listStories(status: string | undefined, page: number): Promise<Paged<Story>> {
  if (!isSupabaseConfigured()) return pageOf([], page);
  let q = (await db()).from("stories").select(STORY_COLS, { count: "exact" }).order("created_at", { ascending: false }).range(...range(page));
  if (status) q = q.eq("status", status);
  return withContacts("stories", checkPage(await q, page, "stories") as Paged<Omit<Story, "contact_info">>);
}

export async function listSongRequests(status: string | undefined, page: number): Promise<Paged<SongRequest>> {
  if (!isSupabaseConfigured()) return pageOf([], page);
  let q = (await db()).from("song_requests").select(SONG_COLS, { count: "exact" }).order("created_at", { ascending: false }).range(...range(page));
  if (status) q = q.eq("status", status);
  return withContacts("song_requests", checkPage(await q, page, "song_requests") as Paged<Omit<SongRequest, "contact_info">>);
}

export async function listNotices(page: number): Promise<Paged<Notice>> {
  if (!isSupabaseConfigured()) return pageOf(fallbackNotices, page);
  return checkPage(await (await db()).from("notices").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(...range(page)), page, "notices");
}

export async function getNotice(id: string): Promise<Notice | null> {
  if (!isSupabaseConfigured()) return fallbackNotices.find((n) => n.id === id) ?? null;
  const { data } = await (await db()).from("notices").select("*").eq("id", id).maybeSingle<Notice>();
  return data;
}

export async function getAllSettings(): Promise<Pick<AppSetting, "key" | "value" | "is_public">[]> {
  if (!isSupabaseConfigured()) return Object.entries(fallbackSettings).map(([key, value]) => ({ key, value: value ?? "", is_public: true }));
  return check(await (await db()).from("app_settings").select("key, value, is_public"), "settings");
}

/** 방송국원 탭: 승인 대기 / 정국원 / 수습국원 (position 이 '수습국원'이면 수습, 비어 있거나 '정국원'이면 정국원) */
import { TRAINEE } from "@/lib/auth/permissions";
export { REGULAR, TRAINEE } from "@/lib/auth/permissions";

export type MemberTab = "pending" | "regular" | "trainee";

export async function listMembers(tab: MemberTab, page: number): Promise<Paged<Profile>> {
  if (!isSupabaseConfigured()) return pageOf([], page);
  let q = (await db()).from("profiles").select("*", { count: "exact" });
  if (tab === "pending") q = q.eq("status", "pending");
  else if (tab === "trainee") q = q.eq("status", "active").eq("position", TRAINEE);
  else q = q.eq("status", "active").or(`position.is.null,position.neq.${TRAINEE}`);
  return checkPage(await q.order("created_at", { ascending: false }).range(...range(page)), page, "profiles");
}

export const AUDIT_PAGE_SIZE = 10;

export async function listAuditLogs(page: number): Promise<Paged<AuditLog & { actor: { name: string; student_id: string } | null }>> {
  if (!isSupabaseConfigured()) return pageOf([], page);
  const res = await (await db())
    .from("admin_audit_logs")
    .select("*, actor:profiles!admin_audit_logs_actor_id_fkey(name, student_id)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * AUDIT_PAGE_SIZE, page * AUDIT_PAGE_SIZE - 1);
  if (res.error?.code === "PGRST103") return { rows: [], page, totalPages: countPages(res.count ?? 0, AUDIT_PAGE_SIZE) };
  return { rows: check(res, "audit"), page, totalPages: countPages(res.count ?? 0, AUDIT_PAGE_SIZE) };
}

async function count(table: string, filter?: [string, string]): Promise<number> {
  let q = (await db()).from(table).select("id", { count: "exact", head: true });
  if (filter) q = q.eq(filter[0], filter[1]);
  const { count: c } = await q;
  return c ?? 0;
}

export async function getDashboardCounts(isSuperAdmin: boolean, today: string) {
  if (!isSupabaseConfigured()) {
    return { broadcasts: fallbackBroadcasts.length, pendingStories: 0, pendingSongs: 0, scripts: 0, members: 0, pendingMembers: 0, todayPlaylist: false };
  }
  const s = await db();
  const [broadcasts, pendingStories, pendingSongs, scripts, members, pendingMembers, todayPlaylist] = await Promise.all([
    count("broadcasts"),
    count("stories", ["status", "pending"]),
    count("song_requests", ["status", "pending"]),
    count("scripts"),
    s.rpc("count_active_members").then((r) => (r.data as number | null) ?? 0),
    isSuperAdmin ? count("profiles", ["status", "pending"]) : Promise.resolve(0),
    count("playlists", ["broadcast_date", today]).then((n) => n > 0),
  ]);
  return { broadcasts, pendingStories, pendingSongs, scripts, members, pendingMembers, todayPlaylist };
}
