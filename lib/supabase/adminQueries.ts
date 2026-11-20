import "server-only";
import { fallbackBroadcasts, fallbackNotices, fallbackPlaylists, fallbackSettings } from "@/data/fallback";
import type { AccountStatus, AppSetting, AuditLog, Broadcast, Notice, PlaylistItem, Profile, Script, SongRequest, Story } from "@/types/database";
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

export async function listBroadcasts(): Promise<Broadcast[]> {
  if (!isSupabaseConfigured()) return fallbackBroadcasts;
  return check(await (await db()).from("broadcasts").select("*").order("schedule_type", { ascending: false }).order("day_of_week").order("broadcast_date", { ascending: false }).order("broadcast_time"), "broadcasts");
}

export async function getBroadcast(id: string): Promise<Broadcast | null> {
  if (!isSupabaseConfigured()) return fallbackBroadcasts.find((b) => b.id === id) ?? null;
  const { data } = await (await db()).from("broadcasts").select("*").eq("id", id).maybeSingle<Broadcast>();
  return data;
}

export async function listScripts(): Promise<Script[]> {
  if (!isSupabaseConfigured()) return [];
  return check(await (await db()).from("scripts").select("*").order("broadcast_date", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(300), "scripts");
}

export async function getScript(id: string): Promise<Script | null> {
  if (!isSupabaseConfigured()) return null;
  const { data } = await (await db()).from("scripts").select("*").eq("id", id).maybeSingle<Script>();
  return data;
}

export async function listPlaylists(): Promise<PlaylistItem[]> {
  if (!isSupabaseConfigured()) return fallbackPlaylists;
  return check(await (await db()).from("playlists").select("*").order("broadcast_date", { ascending: false }).order("display_order").limit(500), "playlists");
}

export async function getPlaylistItem(id: string): Promise<PlaylistItem | null> {
  if (!isSupabaseConfigured()) return fallbackPlaylists.find((p) => p.id === id) ?? null;
  const { data } = await (await db()).from("playlists").select("*").eq("id", id).maybeSingle<PlaylistItem>();
  return data;
}

export async function listStories(status?: string): Promise<Story[]> {
  if (!isSupabaseConfigured()) return [];
  let q = (await db()).from("stories").select("*").order("created_at", { ascending: false }).limit(300);
  if (status) q = q.eq("status", status);
  return check(await q, "stories");
}

export async function listSongRequests(status?: string): Promise<SongRequest[]> {
  if (!isSupabaseConfigured()) return [];
  let q = (await db()).from("song_requests").select("*").order("created_at", { ascending: false }).limit(300);
  if (status) q = q.eq("status", status);
  return check(await q, "song_requests");
}

export async function listNotices(): Promise<Notice[]> {
  if (!isSupabaseConfigured()) return fallbackNotices;
  return check(await (await db()).from("notices").select("*").order("created_at", { ascending: false }).limit(200), "notices");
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

export async function listMembers(status: AccountStatus): Promise<Profile[]> {
  if (!isSupabaseConfigured()) return [];
  return check(await (await db()).from("profiles").select("*").eq("status", status).order("created_at", { ascending: false }), "profiles");
}

export async function listAuditLogs(limit = 30): Promise<(AuditLog & { actor: { name: string; student_id: string } | null })[]> {
  if (!isSupabaseConfigured()) return [];
  return check(
    await (await db()).from("admin_audit_logs").select("*, actor:profiles!admin_audit_logs_actor_id_fkey(name, student_id)").order("created_at", { ascending: false }).limit(limit),
    "audit",
  );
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
