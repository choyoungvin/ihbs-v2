// 보안: 방송국원 로그인은 마지막으로 비밀번호를 입력한 때부터 7일까지만 유지한다
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** 마지막 로그인 시각이 없거나 7일이 지났으면 true */
export function isSessionExpired(lastSignInAt: string | null | undefined, now = Date.now()): boolean {
  const t = lastSignInAt ? Date.parse(lastSignInAt) : NaN;
  return Number.isNaN(t) || now - t > SESSION_MAX_AGE_MS;
}
