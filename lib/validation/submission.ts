import { z } from "zod";

export const SUBMISSION_TYPES = ["story", "song", "congratulation", "concern", "report"] as const;
export type SubmissionType = (typeof SUBMISSION_TYPES)[number];

export const SUBMISSION_TYPE_LABEL: Record<SubmissionType, string> = {
  story: "사연",
  song: "신청곡",
  congratulation: "축하",
  concern: "고민",
  report: "제보",
};

/** 앞뒤 공백 제거, 공백만 있으면 빈 값 */
const text = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label}은(는) ${max}자 이하로 입력해 주세요.`);

export const submissionSchema = z
  .object({
    type: z.enum(SUBMISSION_TYPES, { error: "유형을 선택해 주세요." }),
    nickname: text(30, "이름 또는 닉네임").default(""),
    isAnonymous: z.boolean().default(false),
    content: text(2000, "내용").default(""),
    songTitle: text(200, "곡 제목").default(""),
    artist: text(100, "가수명").default(""),
    contactAllowed: z.boolean().default(false),
    contactInfo: text(100, "연락처").default(""),
    privacyAgreed: z.literal(true, { error: "개인정보 수집·이용에 동의해 주세요." }),
    website: z.string().max(200).optional(),
    turnstileToken: z.string().max(2048).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.type === "song") {
      if (!v.songTitle) ctx.addIssue({ code: "custom", path: ["songTitle"], message: "곡 제목을 입력해 주세요." });
      if (!v.artist) ctx.addIssue({ code: "custom", path: ["artist"], message: "가수명을 입력해 주세요." });
      if (v.content.length > 1000) ctx.addIssue({ code: "custom", path: ["content"], message: "신청 메시지는 1000자 이하로 입력해 주세요." });
    } else if (!v.content) {
      ctx.addIssue({ code: "custom", path: ["content"], message: "내용을 입력해 주세요." });
    }
    if (!v.isAnonymous && !v.nickname) {
      ctx.addIssue({ code: "custom", path: ["nickname"], message: "이름 또는 닉네임을 입력하거나 익명을 선택해 주세요." });
    }
  });

export type SubmissionInput = z.infer<typeof submissionSchema>;

/** 검증된 입력 → DB 행 (status 는 넣지 않음: DB 기본값 pending) */
export function toRow(v: SubmissionInput) {
  const common = {
    nickname: v.isAnonymous ? null : v.nickname || null,
    is_anonymous: v.isAnonymous,
    contact_allowed: v.contactAllowed,
    contact_info: v.contactAllowed && v.contactInfo ? v.contactInfo : null,
    privacy_agreed: true as const,
  };
  if (v.type === "song") {
    return { table: "song_requests" as const, row: { ...common, song_title: v.songTitle, artist: v.artist, message: v.content || null } };
  }
  return { table: "stories" as const, row: { ...common, category: v.type, content: v.content } };
}

