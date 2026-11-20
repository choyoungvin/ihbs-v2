/**
 * 방송 상태 계산 (순수 함수). 상태는 DB에 저장하지 않고 시작/종료 시각과 현재 시각으로 계산한다.
 * 수동 값은 휴방(is_cancelled / cancelled_dates)뿐이며 계산 결과보다 우선한다.
 * 현재 시각은 항상 인자로 받는다 (서버 시각 기준, 테스트 용이).
 */
import type { Broadcast, Script } from "@/types/database";
import { addDays, dayOfWeekOf, getKstNow, kstToEpochMs, timeToMinutes } from "@/lib/time/kst";

export type BroadcastStatus = "scheduled" | "on_air" | "completed" | "cancelled";

export type Occurrence = {
  broadcast: Broadcast;
  /** 방송이 시작하는 KST 날짜 */
  date: string;
  startMs: number;
  endMs: number;
  crossesMidnight: boolean;
  cancelled: boolean;
};

export type ResolvedOccurrence = Occurrence & { status: BroadcastStatus };

export const STATUS_LABEL: Record<BroadcastStatus, string> = {
  scheduled: "예정",
  on_air: "방송 중",
  completed: "종료",
  cancelled: "휴방",
};

export function occursOn(b: Broadcast, date: string): boolean {
  return b.schedule_type === "weekly" ? b.day_of_week === dayOfWeekOf(date) : b.broadcast_date === date;
}

export function isCancelledOn(b: Broadcast, date: string): boolean {
  return b.is_cancelled || (b.cancelled_dates ?? []).includes(date);
}

/** 해당 날짜에 방송이 있으면 회차 정보, 없으면 null */
export function occurrenceOn(b: Broadcast, date: string): Occurrence | null {
  if (!occursOn(b, date)) return null;
  const start = timeToMinutes(b.broadcast_time);
  const end = timeToMinutes(b.end_time);
  const crossesMidnight = end <= start;
  return {
    broadcast: b,
    date,
    startMs: kstToEpochMs(date, start),
    endMs: kstToEpochMs(crossesMidnight ? addDays(date, 1) : date, end),
    crossesMidnight,
    cancelled: isCancelledOn(b, date),
  };
}

export function statusAt(o: Occurrence, nowMs: number): BroadcastStatus {
  if (o.cancelled) return "cancelled";
  if (nowMs < o.startMs) return "scheduled";
  if (nowMs < o.endMs) return "on_air";
  return "completed";
}

function resolve(o: Occurrence, nowMs: number): ResolvedOccurrence {
  return { ...o, status: statusAt(o, nowMs) };
}

function occurrencesOn(list: Broadcast[], date: string): Occurrence[] {
  return list.map((b) => occurrenceOn(b, date)).filter((o): o is Occurrence => o !== null);
}

/** 오늘(KST)의 방송 목록 + 상태. 어제 시작해 오늘로 넘어온 자정 넘김 방송도 포함. */
export function getTodayBroadcasts(list: Broadcast[], now: Date | number): ResolvedOccurrence[] {
  const { date, epochMs } = getKstNow(now);
  const carried = occurrencesOn(list, addDays(date, -1)).filter((o) => o.crossesMidnight);
  return [...carried, ...occurrencesOn(list, date)]
    .sort((a, b) => a.startMs - b.startMs)
    .map((o) => resolve(o, epochMs));
}

/** 지금 방송 중인 회차 (없으면 null) */
export function getOnAir(list: Broadcast[], now: Date | number): ResolvedOccurrence | null {
  return getTodayBroadcasts(list, now).find((o) => o.status === "on_air") ?? null;
}

/** 다음 방송 (휴방 제외, 최대 horizonDays 일 뒤까지) */
export function getNextBroadcast(
  list: Broadcast[],
  now: Date | number,
  horizonDays = 14,
): (ResolvedOccurrence & { msUntilStart: number }) | null {
  const { date, epochMs } = getKstNow(now);
  for (let i = 0; i <= horizonDays; i++) {
    const next = occurrencesOn(list, addDays(date, i))
      .filter((o) => !o.cancelled && o.startMs > epochMs)
      .sort((a, b) => a.startMs - b.startMs)[0];
    if (next) return { ...resolve(next, epochMs), msUntilStart: next.startMs - epochMs };
  }
  return null;
}

/** 다음 상태 변화 시각 (클라이언트 갱신 타이머용). 없으면 null */
export function getNextChangeAt(list: Broadcast[], now: Date | number): number | null {
  const { epochMs } = getKstNow(now);
  const candidates: number[] = [];
  for (const o of getTodayBroadcasts(list, now)) {
    if (o.status === "scheduled") candidates.push(o.startMs);
    if (o.status === "on_air") candidates.push(o.endMs);
  }
  const next = getNextBroadcast(list, now, 1);
  if (next) candidates.push(next.startMs);
  const future = candidates.filter((t) => t > epochMs);
  return future.length ? Math.min(...future) : null;
}

/** 주간 편성표: 요일(0~6)별 weekly 방송 */
export function groupWeekly(list: Broadcast[]): Map<number, Broadcast[]> {
  const map = new Map<number, Broadcast[]>();
  for (let d = 0; d < 7; d++) map.set(d, []);
  for (const b of list) {
    if (b.schedule_type === "weekly" && b.day_of_week !== null) map.get(b.day_of_week)!.push(b);
  }
  for (const arr of map.values()) arr.sort((a, b) => timeToMinutes(a.broadcast_time) - timeToMinutes(b.broadcast_time));
  return map;
}

/**
 * 대본 공개 규칙: (1) 공개 승인 (2) 연결된 방송이 그 날짜에 실제로 있고 휴방이 아님 (3) 방송 종료 시각 이후.
 * 방송에 연결되지 않은 대본은 절대 공개하지 않는다.
 */
export function isScriptVisible(
  script: Pick<Script, "is_public" | "broadcast_id" | "broadcast_date">,
  broadcast: Broadcast | null | undefined,
  now: Date | number,
): boolean {
  if (!script.is_public || !script.broadcast_id || !script.broadcast_date) return false;
  if (!broadcast || broadcast.id !== script.broadcast_id) return false;
  const occ = occurrenceOn(broadcast, script.broadcast_date);
  if (!occ) return false;
  return statusAt(occ, getKstNow(now).epochMs) === "completed";
}
