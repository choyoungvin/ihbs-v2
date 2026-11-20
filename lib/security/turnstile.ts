import "server-only";

export function isTurnstileEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY);
}

/** Turnstile 이 꺼져 있으면 항상 통과. 켜져 있으면 Cloudflare 에 토큰 검증. */
export async function verifyTurnstile(token: FormDataEntryValue | null, ip?: string | null): Promise<boolean> {
  if (!isTurnstileEnabled()) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      cache: "no-store",
    });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}

/** honeypot 필드(website)가 채워져 있으면 봇으로 간주 */
export function isHoneypotFilled(form: FormData): boolean {
  const v = form.get("website");
  return typeof v === "string" && v.trim() !== "";
}
