import { z } from "zod";
import { safeExternalUrl, safeInstagramUrl } from "@/lib/security/safeExternalUrl";
import { getKstDateString } from "@/lib/time/kst";

/** FormData → 일반 객체. checkbox 이름은 boolean 으로 변환 */
export function formToObject(f: FormData, booleans: string[] = []): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of f.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) obj[k] = v;
  for (const b of booleans) obj[b] = f.get(b) === "on";
  return obj;
}

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of error.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}

const req = (max: number, label: string) =>
  z.string({ error: `${label}을(를) 입력해 주세요.` }).trim().min(1, `${label}을(를) 입력해 주세요.`).max(max, `${label}은(는) ${max}자 이하로 입력해 주세요.`);
const opt = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label}은(는) ${max}자 이하로 입력해 주세요.`)
    .optional()
    .transform((v) => v || null);

export function isValidDate(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}
const date = z.string().trim().refine(isValidDate, "날짜를 올바르게 입력해 주세요.");
const time = z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "시간을 올바르게 입력해 주세요.").transform((v) => v.slice(0, 5));
export const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "잘못된 요청입니다.");

export const broadcastSchema = z
  .object({
    title: req(100, "방송 제목"),
    schedule_type: z.enum(["weekly", "date"], { error: "편성 유형을 선택해 주세요." }),
    day_of_week: z.string().optional(),
    broadcast_date: z.string().optional(),
    broadcast_time: time,
    end_time: time,
    host: opt(50, "아나운서"),
    corner_name: opt(50, "코너명"),
    description: opt(1000, "설명"),
    is_cancelled: z.boolean(),
    cancelled_dates: z.string().max(2000).optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.schedule_type === "weekly" && !/^[0-6]$/.test(v.day_of_week ?? ""))
      ctx.addIssue({ code: "custom", path: ["day_of_week"], message: "요일을 선택해 주세요." });
    if (v.schedule_type === "date" && !isValidDate(v.broadcast_date ?? ""))
      ctx.addIssue({ code: "custom", path: ["broadcast_date"], message: "방송 날짜를 입력해 주세요." });
    if (v.broadcast_time === v.end_time)
      ctx.addIssue({ code: "custom", path: ["end_time"], message: "종료 시간은 시작 시간과 달라야 해요." });
    const bad = splitDates(v.cancelled_dates).find((d) => !isValidDate(d));
    if (bad) ctx.addIssue({ code: "custom", path: ["cancelled_dates"], message: `휴방일 형식이 잘못됐어요: ${bad.slice(0, 20)}` });
  })
  .transform((v) => ({
    title: v.title,
    schedule_type: v.schedule_type,
    day_of_week: v.schedule_type === "weekly" ? Number(v.day_of_week) : null,
    broadcast_date: v.schedule_type === "date" ? v.broadcast_date! : null,
    broadcast_time: v.broadcast_time,
    end_time: v.end_time,
    host: v.host,
    corner_name: v.corner_name,
    description: v.description,
    is_cancelled: v.is_cancelled,
    cancelled_dates: v.schedule_type === "weekly" ? [...new Set(splitDates(v.cancelled_dates))].sort() : [],
  }));

export function splitDates(s: string): string[] {
  return s
    .split(/[\s,]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

export const scriptSchema = z
  .object({
    title: req(100, "대본 제목"),
    broadcast_id: z.string().optional().transform((v) => v || null),
    broadcast_date: z.string().optional().transform((v) => v || null),
    corner_name: opt(50, "코너명"),
    writer: opt(50, "작성자"),
    script_content: z.string().max(50000, "텍스트 대본은 50,000자 이하로 입력해 주세요.").optional().transform((v) => (v?.trim() ? v : null)),
    file_path: z.string().optional().transform((v) => v || null),
    file_name: z.string().max(200).optional().transform((v) => v || null),
    is_public: z.boolean(),
    notes: opt(1000, "비고"),
  })
  .superRefine((v, ctx) => {
    if (v.broadcast_id && !uuid.safeParse(v.broadcast_id).success)
      ctx.addIssue({ code: "custom", path: ["broadcast_id"], message: "연결할 방송을 다시 선택해 주세요." });
    if (v.broadcast_date && !isValidDate(v.broadcast_date))
      ctx.addIssue({ code: "custom", path: ["broadcast_date"], message: "방송 날짜를 올바르게 입력해 주세요." });
    if (v.broadcast_id && !v.broadcast_date)
      ctx.addIssue({ code: "custom", path: ["broadcast_date"], message: "연결한 방송의 날짜를 입력해 주세요." });
    if (v.file_path && !/^[0-9a-f-]{36}\.(pdf|docx|hwp|hwpx|txt)$/.test(v.file_path))
      ctx.addIssue({ code: "custom", path: ["file_path"], message: "파일을 다시 올려 주세요." });
  })
  .transform((v) => ({ ...v, file_type: v.file_path ? (v.file_path.split(".").pop() as "pdf" | "docx" | "hwp" | "hwpx" | "txt") : null }));

export const playlistSchema = z
  .object({
    broadcast_date: date,
    broadcast_title: opt(100, "방송 제목"),
    song_title: req(200, "곡 제목"),
    artist: req(100, "가수명"),
    description: opt(500, "설명"),
    host: opt(50, "담당자"),
    external_url: z.string().trim().max(2048).optional().transform((v) => v || null),
    display_order: z.coerce.number({ error: "표시 순서는 숫자로 입력해 주세요." }).int("표시 순서는 정수로 입력해 주세요.").min(0).max(1000),
  })
  .superRefine((v, ctx) => {
    if (v.external_url && !safeExternalUrl(v.external_url))
      ctx.addIssue({ code: "custom", path: ["external_url"], message: "http:// 또는 https:// 로 시작하는 주소만 입력할 수 있어요." });
  });

export const noticeSchema = z.object({
  title: req(100, "제목"),
  content: req(5000, "내용"),
  category: opt(30, "분류"),
  author: opt(50, "작성자"),
  is_public: z.boolean(),
  // 지난 공지를 옮겨 적을 때 원래 날짜로 (미래 날짜는 목록 순서를 흐트러뜨려 막음)
  created_date: date.refine((d) => d <= getKstDateString(), "오늘 이후 날짜는 고를 수 없어요."),
});

export const settingsSchema = z
  .object({
    station_name: req(50, "방송국 이름"),
    welcome_message: opt(100, "환영 문구"),
    lunch_broadcast_time: opt(50, "점심방송 기본 시간"),
    instagram_url: z.string().trim().max(300).optional().transform((v) => v || null),
    contact_email: z
      .string()
      .trim()
      .max(100)
      .optional()
      .transform((v) => v || null)
      .refine((v) => !v || z.email().safeParse(v).success, "이메일 형식이 올바르지 않아요."),
    contact_email_public: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.instagram_url && !safeInstagramUrl(v.instagram_url))
      ctx.addIssue({ code: "custom", path: ["instagram_url"], message: "https://www.instagram.com/계정 형식의 주소만 입력할 수 있어요." });
  });

// 사연·신청곡 상태는 미확인 / 확인 완료 두 가지만 쓴다
export const STORY_STATUSES = ["pending", "confirmed"] as const;
export const SONG_STATUSES = ["pending", "confirmed"] as const;
