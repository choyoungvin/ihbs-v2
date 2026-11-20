import "server-only";
import { createClient } from "@supabase/supabase-js";
import { fallbackBroadcasts, fallbackNotices, fallbackPlaylists, fallbackSettings } from "@/data/fallback";
import type { Broadcast, Notice, PlaylistItem, PublicSettings } from "@/types/database";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";

/** 학생 화면용 공개 조회 (anon key, 세션 없음, RLS 적용). 미연결 시 fallback data. */
function publicClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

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
