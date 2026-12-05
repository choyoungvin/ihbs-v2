import { NextResponse, type NextRequest } from "next/server";
import { COOLDOWN_COOKIE, COOLDOWN_MS, isCoolingDown, markSubmitted } from "@/lib/security/cooldown";
import { verifyTurnstile } from "@/lib/security/turnstile";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { submissionSchema, toRow } from "@/lib/validation/submission";

const MAX_BODY = 16 * 1024;

function fail(status: number, error: string, fieldErrors?: Record<string, string>) {
  return NextResponse.json({ ok: false, error, fieldErrors }, { status });
}

/**
 * 사연·신청곡 접수: 서버에서 검증·스팸 방지를 거친 뒤 service_role 로 저장.
 * DB 는 anon 의 직접 INSERT 를 막는다(0011): 이 경로를 건너뛰고 REST 로 바로 넣는 스팸 차단.
 */
export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("application/json")) return fail(415, "잘못된 요청입니다.");
  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail(413, "내용이 너무 깁니다.");

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "잘못된 요청입니다.");
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0] ?? "form")] ??= i.message;
    return fail(400, "입력 내용을 확인해 주세요.", fieldErrors);
  }

  // honeypot: 봇에게는 성공처럼 응답하고 저장하지 않는다
  if (parsed.data.website) return NextResponse.json({ ok: true });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip");
  if (request.cookies.get(COOLDOWN_COOKIE) || isCoolingDown(ip)) {
    return fail(429, `조금 전에 보내셨어요. ${COOLDOWN_MS / 1000}초 뒤에 다시 보내 주세요.`);
  }

  if (!(await verifyTurnstile(parsed.data.turnstileToken ?? null, ip))) {
    return fail(400, "자동 입력 방지 확인에 실패했습니다. 다시 시도해 주세요.");
  }

  if (!isSupabaseConfigured()) return fail(503, "지금은 접수할 수 없어요. 서버 연결 준비 중입니다.");

  const db = createAdminSupabase();
  if (!db) return fail(503, "지금은 접수할 수 없어요. 서버 연결 준비 중입니다.");
  const target = toRow(parsed.data);
  const { error } =
    target.table === "song_requests"
      ? await db.from("song_requests").insert(target.row)
      : await db.from("stories").insert(target.row);
  if (error) {
    console.error("[requests] insert failed", error.code); // 개인정보 로그 금지
    return fail(500, "접수하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }

  markSubmitted(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOLDOWN_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: COOLDOWN_MS / 1000 });
  return res;
}
