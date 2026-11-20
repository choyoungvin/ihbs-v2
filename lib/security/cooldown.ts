import "server-only";

// shortcut: 서버 인스턴스 메모리 기반이라 서버리스 인스턴스 간에는 공유되지 않음.
// 남용이 실제로 생기면 Upstash Redis 같은 공유 저장소 기반 rate limit 으로 교체.
const lastSubmit = new Map<string, number>();
export const COOLDOWN_MS = 30_000;
export const COOLDOWN_COOKIE = "ihbs_submit_cd";

export function isCoolingDown(key: string | null, now = Date.now()): boolean {
  if (!key) return false;
  const last = lastSubmit.get(key);
  return last !== undefined && now - last < COOLDOWN_MS;
}

export function markSubmitted(key: string | null, now = Date.now()) {
  if (!key) return;
  if (lastSubmit.size > 5000) lastSubmit.clear();
  lastSubmit.set(key, now);
}
