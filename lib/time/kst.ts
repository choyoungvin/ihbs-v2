/**
 * 한국 시간(Asia/Seoul) 계산은 이 파일의 함수만 사용한다.
 * 한국은 1988년 이후 일광절약시간이 없어 UTC+9 고정 오프셋으로 계산한다.
 * (서버/기기의 로컬 시간대에 의존하는 getDay()/getHours()/toISOString().split 금지)
 */
export const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

export type KstNow = { epochMs: number; date: string; dayOfWeek: number; minutes: number };

function shifted(now: Date | number) {
  return new Date((typeof now === "number" ? now : now.getTime()) + KST_OFFSET_MS);
}

const pad = (n: number) => String(n).padStart(2, "0");

export function getKstNow(now: Date | number = Date.now()): KstNow {
  const s = shifted(now);
  return {
    epochMs: s.getTime() - KST_OFFSET_MS,
    date: `${s.getUTCFullYear()}-${pad(s.getUTCMonth() + 1)}-${pad(s.getUTCDate())}`,
    dayOfWeek: s.getUTCDay(),
    minutes: s.getUTCHours() * 60 + s.getUTCMinutes(),
  };
}

/** YYYY-MM-DD (KST) */
export function getKstDateString(now: Date | number = Date.now()): string {
  return getKstNow(now).date;
}

/** 0=일 … 6=토 (KST) */
export function getKstDayOfWeek(now: Date | number = Date.now()): number {
  return getKstNow(now).dayOfWeek;
}

/** "HH:MM" 또는 "HH:MM:SS" → 자정 기준 분 */
export function timeToMinutes(time: string): number {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(time.trim());
  if (!m) throw new Error(`invalid time: ${time}`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) throw new Error(`invalid time: ${time}`);
  return h * 60 + min;
}

/** "12:40:00" → "12:40" */
export function formatTime(time: string): string {
  return time.slice(0, 5);
}

function dateToUtcMidnight(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** KST 날짜 + 분 → 실제 시각(epoch ms) */
export function kstToEpochMs(date: string, minutes: number): number {
  return dateToUtcMidnight(date) + minutes * 60_000 - KST_OFFSET_MS;
}

export function addDays(date: string, days: number): string {
  const t = new Date(dateToUtcMidnight(date) + days * DAY_MS);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export function dayOfWeekOf(date: string): number {
  return new Date(dateToUtcMidnight(date)).getUTCDay();
}

export function weekdayLabel(day: number): string {
  return WEEKDAYS[day] ?? "";
}

/** "2026-11-21" → "2026년 11월 21일 (토)" */
export function formatKstDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일 (${weekdayLabel(dayOfWeekOf(date))})`;
}

/** 이번 주 월~금 날짜 5개. 토·일이면 다음 주 월~금 (주말엔 방송하지 않음) */
export function weekdayDatesOf(date: string): string[] {
  const dow = dayOfWeekOf(date);
  const monday = dow === 0 ? addDays(date, 1) : dow === 6 ? addDays(date, 2) : addDays(date, 1 - dow);
  return [0, 1, 2, 3, 4].map((i) => addDays(monday, i));
}

const WEEKDAYS_EN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

/** "2026-11-23" → "MON · 2026.11.23" (홈 상단 영문 날짜) */
export function formatKstDateEn(date: string): string {
  const [y, m, d] = date.split("-");
  return `${WEEKDAYS_EN[dayOfWeekOf(date)]} · ${y}.${m}.${d}`;
}

/** 남은 시간 표시: "1시간 5분", "12분", "1분 미만" */
export function formatDuration(ms: number): string {
  const totalMin = Math.floor(ms / 60_000);
  if (totalMin < 1) return "1분 미만";
  const days = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  if (days > 0) return h > 0 ? `${days}일 ${h}시간` : `${days}일`;
  if (h > 0) return m > 0 ? `${h}시간 ${m}분` : `${h}시간`;
  return `${m}분`;
}

/** epoch ms → KST "HH:MM" */
export function formatKstClock(epochMs: number): string {
  const s = shifted(epochMs);
  return `${pad(s.getUTCHours())}:${pad(s.getUTCMinutes())}`;
}

/** ISO 시각 → "2026.11.23." (한국 시간, 게시판 작성일) */
export function formatKstDotDate(iso: string): string {
  return `${getKstDateString(new Date(iso)).replaceAll("-", ".")}.`;
}

/**
 * 홈 '다음 방송 · ○○' 라벨: 1시간 안이면 "35분 후"(soon), 아니면 오늘 / 내일 / 목요일(6일 안) / 12월 1일 (월)
 */
export function nextBroadcastWhen(date: string, today: string, msUntilStart: number): { text: string; soon: boolean } {
  if (date === today && msUntilStart <= 60 * 60_000) {
    const min = Math.ceil(msUntilStart / 60_000);
    return { text: min <= 1 ? "곧 시작" : `${min}분 후`, soon: true };
  }
  if (date === today) return { text: "오늘", soon: false };
  if (date === addDays(today, 1)) return { text: "내일", soon: false };
  const dow = weekdayLabel(dayOfWeekOf(date));
  if (date <= addDays(today, 6)) return { text: `${dow}요일`, soon: false };
  const [, m, d] = date.split("-").map(Number);
  return { text: `${m}월 ${d}일 (${dow})`, soon: false };
}
