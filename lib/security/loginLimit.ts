import "server-only";
import { createAdminSupabase } from "@/lib/supabase/admin";

/** 학번당 5번, IP 당 20번 연속 실패하면 15분 잠금 (성공하면 그 학번 기록은 지움) */
export const LOGIN_LIMITS = { id: 5, ip: 20 } as const;
export const LOCK_MINUTES = 15;

type Row = { key: string; failed_count: number; locked_until: string | null };

/** 실패 한 번을 더했을 때의 다음 상태 (잠금 시간이 지났으면 0부터 다시 센다) */
export function nextFailure(row: Pick<Row, "failed_count" | "locked_until"> | null, max: number, now: number) {
  const expired = row?.locked_until != null && Date.parse(row.locked_until) <= now;
  const count = (expired || !row ? 0 : row.failed_count) + 1;
  return count >= max
    ? { failed_count: 0, locked_until: new Date(now + LOCK_MINUTES * 60_000).toISOString() }
    : { failed_count: count, locked_until: null };
}

export const isLocked = (row: Pick<Row, "locked_until"> | null, now: number) =>
  row?.locked_until != null && Date.parse(row.locked_until) > now;

const keysFor = (studentId: string, ip: string | null) =>
  [{ key: `id:${studentId}`, max: LOGIN_LIMITS.id }, ...(ip ? [{ key: `ip:${ip.slice(0, 60)}`, max: LOGIN_LIMITS.ip }] : [])];

async function load(keys: string[]): Promise<Map<string, Row>> {
  const db = createAdminSupabase();
  if (!db) return new Map();
  const { data, error } = await db.from("login_attempts").select("key, failed_count, locked_until").in("key", keys);
  // 기록을 못 읽어도 로그인 자체는 막지 않는다 (Supabase 자체 속도 제한이 뒤에 남아 있음)
  if (error) console.error("[login-limit] load failed", error.code);
  return new Map(((data ?? []) as Row[]).map((r) => [r.key, r]));
}

/** 학번이나 IP 가 잠겨 있으면 true */
export async function isLoginLocked(studentId: string, ip: string | null, now = Date.now()): Promise<boolean> {
  const ks = keysFor(studentId, ip);
  const rows = await load(ks.map((k) => k.key));
  return ks.some((k) => isLocked(rows.get(k.key) ?? null, now));
}

export async function recordLoginFailure(studentId: string, ip: string | null, now = Date.now()) {
  const db = createAdminSupabase();
  if (!db) return;
  const ks = keysFor(studentId, ip);
  const rows = await load(ks.map((k) => k.key));
  const upserts = ks.map((k) => ({ key: k.key, ...nextFailure(rows.get(k.key) ?? null, k.max, now), updated_at: new Date(now).toISOString() }));
  const { error } = await db.from("login_attempts").upsert(upserts);
  if (error) console.error("[login-limit] record failed", error.code);
}

export async function clearLoginFailures(studentId: string) {
  const { error } = (await createAdminSupabase()?.from("login_attempts").delete().eq("key", `id:${studentId}`)) ?? {};
  if (error) console.error("[login-limit] clear failed", error.code);
}
